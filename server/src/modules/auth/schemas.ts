import { z } from 'zod';

const name = z.string().trim().min(2).max(80);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(12).max(128);
const role = z.enum(['RESIDENT', 'CARETAKER']);

export const registerSchema = z.strictObject({
  name,
  email,
  password,
  role: role.optional(),
  roomNumber: z.string().trim().min(1).max(20).optional(),
  inviteCode: z.string().min(1).max(128).optional(),
}).superRefine((input, ctx) => {
  if (input.role === 'CARETAKER') {
    if (!input.inviteCode) ctx.addIssue({ code: 'custom', path: ['inviteCode'], message: 'Enter the caretaker invitation code.' });
  } else {
    if (!input.roomNumber) ctx.addIssue({ code: 'custom', path: ['roomNumber'], message: 'Room number is required.' });
    if (input.inviteCode !== undefined) ctx.addIssue({ code: 'custom', path: ['inviteCode'], message: 'Invitation codes are for caretakers.' });
  }
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
  role: role.optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
