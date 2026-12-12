import { Router } from 'express';
import {
  signup,
  signin,
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/user.controllers.js';
import { requireAuth } from '../middlewares/auth.middlewares.js';

const userRouter = Router();

userRouter.post('/signup', signup);
userRouter.post('/signin', signin);
userRouter.get('/', getUsers);
userRouter.get('/:id', getUserById);
userRouter.post('/', createUser);
userRouter.patch('/:id', requireAuth, updateUser);
userRouter.delete('/:id', requireAuth, deleteUser);

export default userRouter;
