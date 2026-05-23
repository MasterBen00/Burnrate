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

export const CategoryBasicsInputSchema = z.object({
  name: CategorySchema.shape.name,
  parentId: CategorySchema.shape.parentId,
  nature: CategoryNatureSchema,
  icon: CategorySchema.shape.icon,
  color: CategorySchema.shape.color,
});
export type CategoryBasicsInput = z.infer<typeof CategoryBasicsInputSchema>;

export const UpdateCategoryInputSchema = z
  .object({
    id: CategorySchema.shape.id,
    name: CategoryBasicsInputSchema.shape.name.optional(),
    parentId: CategoryBasicsInputSchema.shape.parentId.optional(),
    nature: CategoryBasicsInputSchema.shape.nature.optional(),
    icon: z.string().min(1).max(40).nullable().optional(),
    color: CategoryBasicsInputSchema.shape.color.optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .refine((v) => Object.keys(v).length > 1, { message: 'no fields to update' });
export type UpdateCategoryInput = z.infer<typeof UpdateCategoryInputSchema>;

export { CategorySchema, CategoryNatureSchema };
export type { Category, CategoryNode };
