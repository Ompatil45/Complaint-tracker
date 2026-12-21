import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { currentTime } from '../../lib/clock.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { createSessionToken, hashSessionToken, sessionDuration, userSelect } from '../../middleware/authenticate.js';
import type { LoginInput, RegisterInput } from './schemas.js';

export async function register(input: RegisterInput) {
  const { password, ...fields } = input;
  return prisma.user.create({
    data: { ...fields, role: 'RESIDENT', passwordHash: await hashPassword(password) },
    select: userSelect,
  });
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...userSelect, passwordHash: true },
  });

  if (!user || !await verifyPassword(user.passwordHash, input.password)) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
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
