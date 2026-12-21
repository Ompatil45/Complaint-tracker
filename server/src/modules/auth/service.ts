import { prisma } from '../../lib/prisma.js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import { ApiError } from '../../lib/errors.js';
import { currentTime } from '../../lib/clock.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { createSessionToken, hashSessionToken, sessionDuration, userSelect } from '../../middleware/authenticate.js';
import type { LoginInput, RegisterInput } from './schemas.js';

export async function register(input: RegisterInput) {
  const { password, inviteCode, role = 'RESIDENT', roomNumber, ...fields } = input;
  if (role === 'CARETAKER') {
    const hash = (value: string) => createHash('sha256').update(value).digest();
    if (!env.CARETAKER_INVITE_CODE || !inviteCode || !timingSafeEqual(hash(inviteCode), hash(env.CARETAKER_INVITE_CODE))) {
      throw new ApiError(403, 'INVALID_INVITATION', 'The caretaker invitation code is invalid.');
    }
  }
  return prisma.user.create({
    data: { ...fields, role, roomNumber: role === 'RESIDENT' ? roomNumber : null, passwordHash: await hashPassword(password) },
    select: userSelect,
  });
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...userSelect, passwordHash: true },
  });

  if (!user || !await verifyPassword(user.passwordHash, input.password) || (input.role && user.role !== input.role)) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email, password or account role.');
  }

  const { passwordHash: _passwordHash, ...safeUser } = user;
  const token = createSessionToken();
  await prisma.session.create({
    data: { userId: user.id, tokenHash: hashSessionToken(token), expiresAt: new Date(currentTime().getTime() + sessionDuration) },
  });

  return { user: safeUser, token };
}

export async function logout(sessionId: string) {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}
