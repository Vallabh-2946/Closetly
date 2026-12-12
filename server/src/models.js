
import mongoose from 'mongoose';

const clothingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true, enum: ['Shirts','T-shirts','Trousers','Jeans','Jackets','Hoodies','Shoes','Accessories','Other'] },
  type: { type: String, trim: true, maxlength: 60 },
  colour: { type: String, trim: true, maxlength: 40 },
  brand: { type: String, trim: true, maxlength: 60 },
  size: { type: String, trim: true, maxlength: 20 },
  season: { type: String, enum: ['Spring','Summer','Autumn','Winter','All season'], default: 'All season' },
  image: { type: String, default: '' },
  imagePublicId: { type: String, default: '' },
  description: { type: String, trim: true, maxlength: 500 },
  isFavourite: { type: Boolean, default: false },

  // Wear tracking fields
  wearCount: { type: Number, default: 0, min: 0 },
  lastWorn: { type: Date, default: null }
}, { timestamps: true });

const outfitSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  clothingItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Clothing' }],
  occasion: { type: String, enum: ['Casual','College','Party','Formal','Travel'], default: 'Casual' },
  isFavourite: { type: Boolean, default: false }
}, { timestamps: true });

const planSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true },
  outfitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Outfit', required: true }
}, { timestamps: true });

planSchema.index({ userId: 1, date: 1 }, { unique: true });

export const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 }
}, { timestamps: true }));

export const Clothing = mongoose.model('Clothing', clothingSchema);
export const Outfit = mongoose.model('Outfit', outfitSchema);
export const OutfitPlan = mongoose.model('OutfitPlan', planSchema);
