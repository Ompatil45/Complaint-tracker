import { z } from 'zod';
import { Category, ComplaintStatus, Priority } from '@prisma/client';

export const createSchema = z.strictObject({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(3000),
  communitySummary: z.string().trim().min(1).max(240).optional(),
  category: z.enum(Category),
  location: z.string().trim().min(2).max(120),
});

const positiveInteger = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1));

export const listSchema = z.strictObject({
  page: positiveInteger.pipe(z.number().max(1000000)).default(1),
  pageSize: positiveInteger.pipe(z.number().max(50)).default(20),
  q: z.string().trim().max(100).optional(),
  category: z.enum(Category).optional(),
  status: z.enum(ComplaintStatus).optional(),
});

export const communityListSchema = listSchema.pick({ page: true, pageSize: true, status: true }).extend({
  overdue: z.literal('true').optional(),
});

export const idSchema = z.strictObject({ id: z.string().regex(/^[a-f0-9]{24}$/i) });

const expectedVersion = z.number().int().min(0).max(2147483646);

export const prioritySchema = z.strictObject({ priority: z.enum(Priority), expectedVersion });

export const statusSchema = z.strictObject({
  status: z.enum(ComplaintStatus),
  note: z.string().trim().max(2000).optional(),
  expectedVersion,
}).refine(input => input.status !== 'RESOLVED' || !!input.note, {
  path: ['note'], message: 'A resolution note is required.',
});

export type CreateInput = z.infer<typeof createSchema>;
export type ListInput = z.infer<typeof listSchema>;
export type CommunityListInput = z.infer<typeof communityListSchema>;
export type PriorityInput = z.infer<typeof prioritySchema>;
export type StatusInput = z.infer<typeof statusSchema>;
