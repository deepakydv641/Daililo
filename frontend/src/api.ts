import type { DailyTarget, User } from './types';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export function signup(data: {
  name: string;
  email: string;
  password: string;
}): Promise<User> {
  return request<User>('/users/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function signin(data: {
  email: string;
  password: string;
}): Promise<User> {
  return request<User>('/users/signin', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getTargets(): Promise<DailyTarget[]> {
  return request<DailyTarget[]>('/targets');
}

export function createTarget(
  userId: string,
  data: { title: string; description?: string | null; date: string },
): Promise<DailyTarget> {
  return request<DailyTarget>('/targets', {
    method: 'POST',
    headers: { 'x-user-id': userId },
    body: JSON.stringify({ ...data, userId }),
  });
}

export function updateTarget(
  userId: string,
  id: string,
  data: {
    title?: string;
    description?: string | null;
    date?: string;
    isCompleted?: boolean;
    completedAt?: string | null;
  },
): Promise<DailyTarget> {
  return request<DailyTarget>(`/targets/${id}`, {
    method: 'PATCH',
    headers: { 'x-user-id': userId },
    body: JSON.stringify(data),
  });
}

export function deleteTarget(userId: string, id: string): Promise<void> {
  return request<void>(`/targets/${id}`, {
    method: 'DELETE',
    headers: { 'x-user-id': userId },
  });
}
