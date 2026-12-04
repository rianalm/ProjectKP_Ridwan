import { z } from 'zod';

export const OrderItemSchema = z.object({
  menuId: z.string().uuid(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

export const CreateOrderSchema = z.object({
  // For QR self-order: provide sessionToken; for POS: provide tableId or none (take-away)
  sessionToken: z.string().optional(),
  tableId: z.string().uuid().optional(),
  orderSource: z.enum(['qr_self_order', 'pos_manual']),
  orderType: z.enum(['dine_in', 'take_away']),
  customerName: z.string().optional(), // for take-away
  notes: z.string().optional(),
  items: z.array(OrderItemSchema).min(1, 'Order must have at least one item'),
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']),
});

export type CreateOrderDto = z.infer<typeof CreateOrderSchema>;
export type UpdateOrderStatusDto = z.infer<typeof UpdateOrderStatusSchema>;
