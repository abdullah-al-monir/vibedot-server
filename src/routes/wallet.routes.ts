import { Router } from 'express';
import { getBalance, transfer, purchase, getTransactions } from '../controllers/wallet.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect); // All wallet routes require auth

router.get('/balance', getBalance);
router.post('/transfer', transfer);
router.post('/purchase', purchase);
router.get('/transactions', getTransactions);

export default router;