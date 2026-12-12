import 'dotenv/config';
import express from 'express';
import userRouter from './routes/user.routes.js';
import targetRouter from './routes/target.routes.js';

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-id');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use('/users', userRouter);
app.use('/targets', targetRouter);

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
