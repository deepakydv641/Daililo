export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyTarget {
  id: string;
  title: string;
  description: string | null;
  date: string;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
  categoryId: string | null;
}
