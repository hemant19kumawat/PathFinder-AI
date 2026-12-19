import { Router } from 'express';
import {
  chatWithCounselor,
  deleteSession,
  getCounselorStatus,
  getSessionById,
  listSessions,
  reindexKnowledge,
} from '../controllers/counselorController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/status', getCounselorStatus);
router.post('/reindex', reindexKnowledge);
router.post('/chat', optionalAuth, chatWithCounselor);
router.get('/sessions', optionalAuth, listSessions);
router.get('/sessions/:id', optionalAuth, getSessionById);
router.delete('/sessions/:id', optionalAuth, deleteSession);

export default router;
