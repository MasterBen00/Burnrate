import { z } from 'zod';
import { CATEGORY_NATURES } from '@/core/config/constants';

export const CategoryNatureSchema = z.enum(CATEGORY_NATURES);

export const CategorySchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  name: z.string().min(1).max(80),
  parentId: z.string().min(1).nullable(),
  nature: CategoryNatureSchema,
  icon: z.string().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
  sortOrder: z.number().int().min(0),
  archivedAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type Category = z.infer<typeof CategorySchema>;
export const CategoryExportSchema = CategorySchema.omit({ userId: true });

// Tree shape for hierarchical reads.
export type CategoryNode = Category & { children: CategoryNode[] };
