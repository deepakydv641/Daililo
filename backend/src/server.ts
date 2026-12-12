import 'dotenv/config';
import express from 'express';
import { db } from './prisma/db.js';

const app = express();
app.use(express.json());

// GET: fetch all users (excluding passwords)
app.get('/users', async (_req, res) => {
  try {
    const users = await db.orm.public.User.select('id', 'email', 'name').all();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST: create a user
app.post('/users', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Note: Hash `password` (e.g., with bcrypt) before saving in production
    const newUser = await db.orm.public.User.create({
      email,
      password,
      name,
    });

    // Omit password from the response
    const { password: _password, ...safeUser } = newUser;
    res.status(201).json(safeUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
