import { z } from 'zod';

export const CreateMenuCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  displayOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const UpdateMenuCategorySchema = CreateMenuCategorySchema.partial();

export const CreateMenuSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().positive('Price must be positive'),
  isAvailable: z.boolean().default(true),
  stockCount: z.number().int().nullable().optional(),
});

export const UpdateMenuSchema = CreateMenuSchema.partial();

export type CreateMenuCategoryDto = z.infer<typeof CreateMenuCategorySchema>;
export type UpdateMenuCategoryDto = z.infer<typeof UpdateMenuCategorySchema>;
export type CreateMenuDto = z.infer<typeof CreateMenuSchema>;
export type UpdateMenuDto = z.infer<typeof UpdateMenuSchema>;
