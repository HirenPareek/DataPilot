import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from './prisma.js';

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES || '7d';

export function signAccessToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, orgId: user.orgId, role: user.role },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES }
  );
}

export function signRefreshToken(user, rememberMe = false) {
  const expiresIn = rememberMe ? REFRESH_EXPIRES : '24h';
  return jwt.sign({ userId: user.id, jti: uuidv4() }, REFRESH_SECRET, { expiresIn });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

export async function storeRefreshToken(userId, token, rememberMe = false, expiresAtOverride = null) {
  const expiresAt =
    expiresAtOverride ||
    new Date(Date.now() + (rememberMe ? 7 * 24 : 24) * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { token, userId, expiresAt },
  });

  return expiresAt;
}

export async function revokeRefreshToken(token) {
  await prisma.refreshToken.deleteMany({ where: { token } });
}

export async function revokeAllUserRefreshTokens(userId) {
  await prisma.refreshToken.deleteMany({ where: { userId } });
}

export function generateSecureToken() {
  return uuidv4();
}

export function getRefreshCookieOptions(rememberMe = false, expiresAt = null) {
  const maxAge = expiresAt
    ? Math.max(0, expiresAt.getTime() - Date.now())
    : rememberMe
    ? 7 * 24 * 60 * 60 * 1000
    : 24 * 60 * 60 * 1000;
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/',
  };
}

export function getAccessCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/',
  };
}

export function clearAuthCookies(res) {
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
  res.clearCookie('accessToken', base);
  res.clearCookie('refreshToken', base);
}
