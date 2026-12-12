import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { db } from '../prisma/db.js';

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedBuffer = scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return timingSafeEqual(keyBuffer, derivedBuffer);
}

export async function signup(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || !email || !password) {
      res.status(400).json({ error: 'name, email, and password are required' });
      return;
    }

    const existingUser = await db.orm.public.User.where({ email }).first();
    if (existingUser) {
      res.status(409).json({ error: 'Email already in use' });
      return;
    }

    const user = await db.orm.public.User.create({
      name,
      email,
      password: hashPassword(password),
    });

    const { password: _password, ...safeUser } = user;
    res.status(201).json(safeUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to sign up' });
  }
}

export async function signin(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: 'email and password are required' });
      return;
    }

    const user = await db.orm.public.User.where({ email }).first();
    if (!user || !verifyPassword(password, user.password)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const { password: _password, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to sign in' });
  }
}

export async function getUsers(_req: Request, res: Response): Promise<void> {
  try {
    const users = await db.orm.public.User.all();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
}

export async function getUserById(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const user = await db.orm.public.User.where({ id }).first();
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
}

export async function createUser(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || !email || !password) {
      res.status(400).json({ error: 'name, email, and password are required' });
      return;
    }

    const newUser = await db.orm.public.User.create({
      name,
      email,
      password,
    });
    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    const updatedUser = await db.orm.public.User.where({ id }).update({
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(password !== undefined ? { password } : {}),
    });
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params['id'];
    if (!id || Array.isArray(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    await db.orm.public.User.where({ id }).delete();
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
}
