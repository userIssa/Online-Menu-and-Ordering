import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'genesis_eats_jwt_super_secret_key_12345';

export interface IAdminPayload {
  role: 'admin';
  username: string;
}

export function signToken(payload: IAdminPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): IAdminPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as IAdminPayload;
  } catch (error) {
    return null;
  }
}
