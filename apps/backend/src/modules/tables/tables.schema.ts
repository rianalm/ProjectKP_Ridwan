import { z } from 'zod';

export const CreateTableSchema = z.object({
  tableNumber: z.string().min(1, 'Table number required'),
  capacity: z.number().int().min(1).default(4),
});

export const UpdateTableSchema = CreateTableSchema.partial().extend({
  status: z.enum(['available', 'occupied', 'reserved']).optional(),
});

export type CreateTableDto = z.infer<typeof CreateTableSchema>;
export type UpdateTableDto = z.infer<typeof UpdateTableSchema>;
