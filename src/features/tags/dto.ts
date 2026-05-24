import { z } from 'zod';
import { TagSchema } from '@/core/domain/tag';

export const CreateTagInputSchema = z.object({
  name: TagSchema.shape.name,
  color: TagSchema.shape.color,
});
export type CreateTagInput = z.infer<typeof CreateTagInputSchema>;

export const UpdateTagInputSchema = z.object({
  id: TagSchema.shape.id,
  name: TagSchema.shape.name.optional(),
  color: TagSchema.shape.color.optional(),
});
export type UpdateTagInput = z.infer<typeof UpdateTagInputSchema>;

export const SetTransactionTagsInputSchema = z.object({
  transactionId: z.string().min(1),
  tagIds: z.array(z.string().min(1)),
});
export type SetTransactionTagsInput = z.infer<typeof SetTransactionTagsInputSchema>;
