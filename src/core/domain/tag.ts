import { z } from 'zod';

export const TagSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  name: z.string().min(1).max(40),
  color: z.string().nullable(),
  createdAt: z.string(),
});

export type Tag = z.infer<typeof TagSchema>;
