import { z } from 'zod';
import { CategorySchema, CategoryNatureSchema, type Category, type CategoryNode } from '@/core/domain/category';

/**
 * Inputs/outputs for the categories feature. Zod is the source of truth.
 */

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const CreateCategoryInputSchema = z.object({
  name: z.string().min(1).max(80),
  parentId: z.string().min(1).nullable().optional(),
  nature: CategoryNatureSchema,
  icon: z.string().min(1).max(40).nullable().optional(),
  color: z.string().regex(HEX_COLOR, 'Expected #RRGGBB').nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});
export type CreateCategoryInput = z.infer<typeof CreateCategoryInputSchema>;

export const UpdateCategoryInputSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).max(80).optional(),
    parentId: z.string().min(1).nullable().optional(),
    nature: CategoryNatureSchema.optional(),
    icon: z.string().min(1).max(40).nullable().optional(),
    color: z.string().regex(HEX_COLOR).nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .refine((v) => Object.keys(v).length > 1, { message: 'no fields to update' });
export type UpdateCategoryInput = z.infer<typeof UpdateCategoryInputSchema>;

export { CategorySchema, CategoryNatureSchema };
export type { Category, CategoryNode };
