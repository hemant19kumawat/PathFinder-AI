import { Router } from 'express';
import {
  compareCareers,
  getCareerBySlug,
  getSavedCareers,
  listCareers,
  toggleSaveCareer,
} from '../controllers/careerController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', listCareers);
router.get('/compare', compareCareers);
router.get('/saved/me', protect, getSavedCareers);
router.post('/:id/save', protect, toggleSaveCareer);
router.get('/:slug', getCareerBySlug);

export default router;
