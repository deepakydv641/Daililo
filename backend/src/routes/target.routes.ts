import { Router } from 'express';
import {
  getTargets,
  getTargetById,
  createTarget,
  updateTarget,
  deleteTarget,
} from '../controllers/target.controllers.js';
import { requireAuth } from '../middlewares/auth.middlewares.js';

const targetRouter = Router();

targetRouter.get('/', getTargets);
targetRouter.get('/:id', getTargetById);
targetRouter.post('/', requireAuth, createTarget);
targetRouter.patch('/:id', requireAuth, updateTarget);
targetRouter.delete('/:id', requireAuth, deleteTarget);

export default targetRouter;
