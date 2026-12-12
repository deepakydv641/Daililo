import type { Request, Response } from 'express';
import { db } from '../prisma/db.js';
import type { AuthenticatedRequest } from '../middlewares/auth.middlewares.js';

export async function getTargets(_req: Request, res: Response): Promise<void> {
  try {
    const targets = await db.orm.public.DailyTarget.all();
    res.json(targets);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch targets' });
  }
}

export async function getTargetById(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid target ID' });
      return;
    }

    const target = await db.orm.public.DailyTarget.where({ id }).first();
    if (!target) {
      res.status(404).json({ error: 'Target not found' });
      return;
    }

    res.json(target);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch target' });
  }
}

export async function createTarget(
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> {
  try {
    const { title, description, date, userId, categoryId } = req.body as {
      title?: string;
      description?: string | null;
      date?: string;
      userId?: string;
      categoryId?: string | null;
    };

    const resolvedUserId = userId ?? req.userId;
    if (!title || !date || !resolvedUserId) {
      res.status(400).json({ error: 'title, date, and userId are required' });
      return;
    }

    const newTarget = await db.orm.public.DailyTarget.create({
      title,
      date: new Date(date),
      userId: resolvedUserId,
      ...(description !== undefined ? { description } : {}),
      ...(categoryId !== undefined ? { categoryId } : {}),
    });
    res.status(201).json(newTarget);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create target' });
  }
}

export async function updateTarget(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid target ID' });
      return;
    }

    const { title, description, date, isCompleted, completedAt, categoryId } =
      req.body as {
        title?: string;
        description?: string | null;
        date?: string;
        isCompleted?: boolean;
        completedAt?: string | null;
        categoryId?: string | null;
      };

    const updatedTarget = await db.orm.public.DailyTarget.where({ id }).update({
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(date !== undefined ? { date: new Date(date) } : {}),
      ...(isCompleted !== undefined ? { isCompleted } : {}),
      ...(completedAt !== undefined
        ? { completedAt: completedAt === null ? null : new Date(completedAt) }
        : {}),
      ...(categoryId !== undefined ? { categoryId } : {}),
    });
    res.json(updatedTarget);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update target' });
  }
}

export async function deleteTarget(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid target ID' });
      return;
    }

    await db.orm.public.DailyTarget.where({ id }).delete();
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete target' });
  }
}
