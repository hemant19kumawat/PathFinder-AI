import { Router } from 'express';
import { updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.put('/', protect, updateProfile);

export default router;
