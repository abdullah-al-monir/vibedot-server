import { Router } from 'express';
import { getRooms, createRoom, getRoomHistory, getRoomById } from '../controllers/room.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

router.get('/', getRooms);
router.post('/', createRoom);
router.get('/:id', getRoomById);
router.get('/:roomId/history', getRoomHistory);

export default router;