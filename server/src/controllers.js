
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Clothing, Outfit, OutfitPlan, User } from './models.js';
import { deleteStoredImage, storeImage } from './image-storage.js';
import { isValidDateKey, normalizeEmail, pickClothingUpdates } from './validation.js';

export const authController = {
  async register(req, res) {
    const { name, password } = req.body;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const email = normalizeEmail(req.body.email);

    if (!cleanName || cleanName.length > 60 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Enter your name (up to 60 characters), a valid email, and a password with at least 8 characters.' });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name: cleanName,
      email,
      password: await bcrypt.hash(password, 12)
    });

    res.status(201).json({
      token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
      user: { id: user.id, name: user.name, email: user.email }
    });
  },

  async login(req, res) {
    const user = await User.findOne({ email: normalizeEmail(req.body.email) });

    if (!user || !await bcrypt.compare(req.body.password || '', user.password)) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    res.json({
      token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
      user: { id: user.id, name: user.name, email: user.email }
    });
  },

  async me(req, res) {
    const user = await User.findById(req.userId).select('name email');

    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    res.json({ id: user.id, ...user.toObject() });
  }
};

export const clothingController = {
  async list(req, res) {
    const query = { userId: req.userId };

    if (req.query.category) query.category = req.query.category;

    if (req.query.colour) {
      query.colour = new RegExp(`^${String(req.query.colour).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (req.query.season) query.season = req.query.season;

    if (req.query.search) {
      const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = ['name', 'brand', 'colour', 'category', 'type'].map(field => ({
        [field]: { $regex: search, $options: 'i' }
      }));
    }

    res.json(await Clothing.find(query).sort({ createdAt: -1 }));
  },

  async create(req, res) {
    const storedImage = await storeImage(req.file, req.userId);
    let item;
    try {
      item = await Clothing.create({ ...req.body, userId: req.userId, ...storedImage });
    } catch (error) {
      if (storedImage.imagePublicId) await deleteStoredImage(storedImage.imagePublicId).catch(() => {});
      throw error;
    }

    res.status(201).json(item);
  },

  async update(req, res) {
    const updates = pickClothingUpdates(req.body);
    const oldItem = req.file ? await Clothing.findOne({ _id: req.params.id, userId: req.userId }) : null;
    if (req.file && !oldItem) return res.status(404).json({ message: 'Clothing item not found.' });
    const storedImage = req.file ? await storeImage(req.file, req.userId) : null;
    if (storedImage) Object.assign(updates, storedImage);

    let item;
    try {
      item = await Clothing.findOneAndUpdate(
        { _id: req.params.id, userId: req.userId },
        updates,
        { new: true, runValidators: true }
      );
    } catch (error) {
      if (storedImage?.imagePublicId) await deleteStoredImage(storedImage.imagePublicId).catch(() => {});
      throw error;
    }

    if (!item) {
      if (storedImage?.imagePublicId) await deleteStoredImage(storedImage.imagePublicId).catch(() => {});
      return res.status(404).json({ message: 'Clothing item not found.' });
    }

    if (oldItem?.imagePublicId && oldItem.imagePublicId !== item.imagePublicId) {
      await deleteStoredImage(oldItem.imagePublicId).catch(error => console.error('Cloudinary cleanup failed after image replacement.'));
    }

    res.json(item);
  },

  async remove(req, res) {
    const item = await Clothing.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({ message: 'Clothing item not found.' });
    }

    if (item.imagePublicId) await deleteStoredImage(item.imagePublicId).catch(() => {});

    await Outfit.updateMany(
      { userId: req.userId },
      { $pull: { clothingItems: item._id } }
    );

    res.json({ success: true });
  },

  async toggleFavourite(req, res) {
    const item = await Clothing.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!item) {
      return res.status(404).json({ message: 'Clothing item not found.' });
    }

    item.isFavourite = !item.isFavourite;
    await item.save();

    res.json(item);
  }
};

export const outfitController = {
  async list(req, res) {
    res.json(
      await Outfit.find({ userId: req.userId })
        .populate({ path: 'clothingItems', match: { userId: req.userId } })
        .sort({ createdAt: -1 })
    );
  },

  async create(req, res) {
    const ids = req.body.clothingItems || [];

    const count = await Clothing.countDocuments({
      _id: { $in: ids },
      userId: req.userId
    });

    if (count !== new Set(ids.map(String)).size || count < 1) {
      return res.status(400).json({
        message: 'Choose at least one item from your wardrobe.'
      });
    }

    const outfit = await (
      await Outfit.create({ ...req.body, userId: req.userId })
    ).populate('clothingItems');

    res.status(201).json(outfit);
  },

  async remove(req, res) {
    const outfit = await Outfit.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!outfit) {
      return res.status(404).json({ message: 'Outfit not found.' });
    }

    await OutfitPlan.deleteMany({
      userId: req.userId,
      outfitId: outfit._id
    });

    res.json({ success: true });
  },

  async toggleFavourite(req, res) {
    const outfit = await Outfit.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!outfit) {
      return res.status(404).json({ message: 'Outfit not found.' });
    }

    outfit.isFavourite = !outfit.isFavourite;
    await outfit.save();

    res.json(outfit);
  },

  // Mark an outfit as worn and update its clothing items
  async markWorn(req, res) {
    const outfit = await Outfit.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!outfit) {
      return res.status(404).json({ message: 'Outfit not found.' });
    }

    const wornAt = new Date();

    const result = await Clothing.updateMany(
      {
        _id: { $in: outfit.clothingItems },
        userId: req.userId
      },
      {
        $inc: { wearCount: 1 },
        $set: { lastWorn: wornAt }
      }
    );

    res.json({
      success: true,
      message: 'Outfit marked as worn.',
      outfitName: outfit.name,
      itemsUpdated: result.modifiedCount,
      wornAt
    });
  }
};

export const planController = {
  async list(req, res) {
    const { from, to } = req.query;

    if ((from && !isValidDateKey(from)) || (to && !isValidDateKey(to)) || (from && to && from > to)) {
      return res.status(400).json({
        message: 'Use a valid date range in YYYY-MM-DD format.'
      });
    }

    const filter = { userId: req.userId };

    if (from && to) {
      filter.date = { $gte: from, $lte: to };
    }

    res.json(
      await OutfitPlan.find(filter)
        .populate({
          path: 'outfitId',
          match: { userId: req.userId },
          populate: {
            path: 'clothingItems',
            match: { userId: req.userId }
          }
        })
        .sort({ date: 1 })
    );
  },

  async assign(req, res) {
    if (!isValidDateKey(req.params.date)) {
      return res.status(400).json({
        message: 'Use a valid date in YYYY-MM-DD format.'
      });
    }

    const { outfitId } = req.body;

    if (!await Outfit.exists({ _id: outfitId, userId: req.userId })) {
      return res.status(404).json({
        message: 'Choose one of your saved outfits.'
      });
    }

    const plan = await OutfitPlan.findOneAndUpdate(
      { userId: req.userId, date: req.params.date },
      { userId: req.userId, date: req.params.date, outfitId },
      { new: true, upsert: true, runValidators: true }
    ).populate('outfitId');

    res.json(plan);
  },

  async clear(req, res) {
    if (!isValidDateKey(req.params.date)) {
      return res.status(400).json({
        message: 'Use a valid date in YYYY-MM-DD format.'
      });
    }

    await OutfitPlan.deleteOne({
      userId: req.userId,
      date: req.params.date
    });

    res.json({ success: true });
  }
};

export const dashboardController = {
  async get(req, res) {
    const [items, outfits, recent] = await Promise.all([
      Clothing.find({ userId: req.userId }),
      Outfit.find({ userId: req.userId }).populate('clothingItems'),
      Clothing.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(4)
    ]);

    const categories = {};

    for (const item of items) {
      categories[item.category] = (categories[item.category] || 0) + 1;
    }

    const favourites = outfits.filter(outfit => outfit.isFavourite).slice(0, 3);

    res.json({
      clothingCount: items.length,
      outfitCount: outfits.length,
      categories,
      recent,
      favouriteOutfits: favourites,
      inspiration: favourites
    });
  }
};

export const demoController = {
  async seed(req, res) {
    if (
      await Clothing.exists({ userId: req.userId }) ||
      await Outfit.exists({ userId: req.userId })
    ) {
      return res.status(409).json({
        message: 'Sample data can only be added to an empty wardrobe.'
      });
    }

    const samplePieces = [
      { name: 'The everyday tee', category: 'T-shirts', type: 'Cotton crew neck', colour: 'Ivory', brand: 'Studio Basics', size: 'M', season: 'All season', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80', description: 'A soft, easy layer for slower mornings.' },
      { name: 'Oxford button-down', category: 'Shirts', type: 'Oxford', colour: 'Sky blue', brand: 'North & Field', size: 'M', season: 'All season', image: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80', description: 'A polished shirt that works open or buttoned up.' },
      { name: 'Weekend denim', category: 'Jeans', type: 'Straight leg', colour: 'Blue', brand: 'Common Ground', size: '32', season: 'All season', image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=700&q=80', description: 'Broken-in blue denim with a relaxed fit.' },
      { name: 'Easy black trouser', category: 'Trousers', type: 'Pleated straight leg', colour: 'Black', brand: 'Form & Function', size: '32', season: 'All season', image: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80', description: 'A clean silhouette for days that call for a little polish.' },
      { name: 'The soft-structure jacket', category: 'Jackets', type: 'Utility jacket', colour: 'Olive', brand: 'North & Field', size: 'M', season: 'Autumn', image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80', description: 'An easy top layer in a goes-with-everything shade.' },
      { name: 'Sunday knit', category: 'Hoodies', type: 'Cotton hoodie', colour: 'Heather grey', brand: 'Studio Basics', size: 'M', season: 'Winter', image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80', description: 'A comfortable favourite for cool afternoons.' },
      { name: 'Clean white sneakers', category: 'Shoes', type: 'Low-top', colour: 'White', brand: 'Common Ground', size: '42', season: 'All season', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80', description: 'An everyday pair for just about anywhere.' },
      { name: 'Everyday leather belt', category: 'Accessories', type: 'Leather belt', colour: 'Brown', brand: 'Form & Function', size: '32', season: 'All season', description: 'A small finishing touch in warm brown leather.' }
    ];

    const pieces = await Clothing.insertMany(
      samplePieces.map(piece => ({ ...piece, userId: req.userId }))
    );

    const byName = Object.fromEntries(
      pieces.map(piece => [piece.name, piece._id])
    );

    await Outfit.insertMany([
      {
        userId: req.userId,
        name: 'Coffee, then wherever',
        occasion: 'Casual',
        isFavourite: true,
        clothingItems: [
          byName['The everyday tee'],
          byName['Weekend denim'],
          byName['Clean white sneakers']
        ]
      },
      {
        userId: req.userId,
        name: 'A little more polished',
        occasion: 'College',
        isFavourite: false,
        clothingItems: [
          byName['Oxford button-down'],
          byName['Easy black trouser'],
          byName['Clean white sneakers']
        ]
      },
      {
        userId: req.userId,
        name: 'The in-between layer',
        occasion: 'Travel',
        isFavourite: true,
        clothingItems: [
          byName['Sunday knit'],
          byName['Weekend denim'],
          byName['The soft-structure jacket']
        ]
      }
    ]);

    res.status(201).json({
      clothingCount: pieces.length,
      outfitCount: 3
    });
  }
};

export const healthController = (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  const cloudinaryNames = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const cloudinaryConfigured = cloudinaryNames.every(name => Boolean(process.env[name]));
  const cloudinaryPartial = cloudinaryNames.some(name => Boolean(process.env[name]));
  const missingConfiguration = [
    ...(!process.env.JWT_SECRET ? ['JWT_SECRET'] : []),
    ...((process.env.VERCEL || cloudinaryPartial) && !cloudinaryConfigured ? cloudinaryNames.filter(name => !process.env[name]) : [])
  ];
  const healthy = connected && missingConfiguration.length === 0;
  const message = !connected
    ? 'MongoDB is not connected. Start MongoDB or check MONGODB_URI in server/.env.'
    : missingConfiguration.length
      ? `Production configuration is missing: ${missingConfiguration.join(', ')}.`
      : undefined;

  res.status(healthy ? 200 : 503).json({
    ok: healthy,
    app: 'ok',
    database: connected ? 'connected' : 'disconnected',
    imageStorage: cloudinaryConfigured ? 'cloudinary' : (process.env.VERCEL || cloudinaryPartial) ? 'misconfigured' : 'mongodb',
    ...(missingConfiguration.length ? { missingConfiguration } : {}),
    ...(message ? { message } : {})
  });
};
