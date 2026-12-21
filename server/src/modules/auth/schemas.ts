import { z } from 'zod';

const name = z.string().trim().min(2).max(80);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(12).max(128);

export const registerSchema = z.strictObject({
  name,
  email,
  password,
  roomNumber: z.string().trim().min(1).max(20),
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
