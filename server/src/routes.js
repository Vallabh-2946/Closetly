import { Router } from 'express';
import {
  authController, clothingController, dashboardController, demoController,
  healthController, outfitController, planController
} from './controllers.js';
import { asyncRoute, requireAuth, uploadClothingImage } from './middleware.js';

const router = Router();

router.post('/auth/register', asyncRoute(authController.register));
router.post('/auth/login', asyncRoute(authController.login));
router.get('/auth/me', requireAuth, asyncRoute(authController.me));

router.get('/clothing', requireAuth, asyncRoute(clothingController.list));
router.post('/clothing', requireAuth, uploadClothingImage.single('image'), asyncRoute(clothingController.create));
router.patch('/clothing/:id', requireAuth, uploadClothingImage.single('image'), asyncRoute(clothingController.update));
router.delete('/clothing/:id', requireAuth, asyncRoute(clothingController.remove));
router.patch('/clothing/:id/favourite', requireAuth, asyncRoute(clothingController.toggleFavourite));

router.get('/outfits', requireAuth, asyncRoute(outfitController.list));
router.post('/outfits', requireAuth, asyncRoute(outfitController.create));
router.delete('/outfits/:id', requireAuth, asyncRoute(outfitController.remove));
router.patch('/outfits/:id/favourite', requireAuth, asyncRoute(outfitController.toggleFavourite));
router.post('/outfits/:id/wear', requireAuth, asyncRoute(outfitController.markWorn));

router.get('/plans', requireAuth, asyncRoute(planController.list));
router.put('/plans/:date', requireAuth, asyncRoute(planController.assign));
router.delete('/plans/:date', requireAuth, asyncRoute(planController.clear));

router.post('/demo/seed', requireAuth, asyncRoute(demoController.seed));
router.get('/dashboard', requireAuth, asyncRoute(dashboardController.get));
router.get('/health', healthController);
router.use((_req, res) => res.status(404).json({ message: 'API route not found.' }));

export default router;
