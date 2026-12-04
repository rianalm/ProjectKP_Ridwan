import { z } from 'zod';

export const InitiatePaymentSchema = z.object({
  orderId: z.string().uuid(),
  paymentMethod: z.enum(['cash', 'qris', 'transfer', 'midtrans']),
});

export const CashConfirmSchema = z.object({
  orderId: z.string().uuid(),
  amountPaid: z.number().positive().optional(), // optional: for change calculation
});

export type InitiatePaymentDto = z.infer<typeof InitiatePaymentSchema>;
export type CashConfirmDto = z.infer<typeof CashConfirmSchema>;
