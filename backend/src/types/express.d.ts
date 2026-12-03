export interface JwtUserPayload {
  user_id: number;
  role: 'admin' | 'member';
  nim: string | null;
  full_name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}
