import type { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

/**
 * Verifies that a valid `x-user-id` header or Bearer token is present.
 */
export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const userIdHeader = req.header('x-user-id');
  const authHeader = req.header('authorization');

  if (userIdHeader) {
    const trimmed = userIdHeader.trim();
    if (!trimmed) {
      res.status(401).json({ error: 'Invalid x-user-id header' });
      return;
    }
    req.userId = trimmed;
    next();
    return;
  }

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: 'Empty bearer token' });
      return;
    }
    next();
    return;
  }

  res.status(401).json({ error: 'Authentication required' });
}
