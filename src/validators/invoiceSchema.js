import { z } from "zod";

const VendorSchema = z.object({
  name: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  tax_id: z.string().nullable().optional(),
});

const ClientSchema = z.object({
  name: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
});

const LineItemSchema = z.object({
  description: z.string(),
  quantity: z.number().nullable().optional(),
  unit_price: z.number().nullable().optional(),
  total: z.number().nullable().optional(),
});

export const invoiceSchema = z.object({
  invoice_number: z.string().nullable().optional(),
  invoice_date: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
  currency: z.string().nullable().optional(),
  vendor: VendorSchema.optional(),
  client: ClientSchema.optional(),
  line_items: z.array(LineItemSchema).default([]),
  subtotal: z.number().nullable().optional(),
  tax_rate: z.number().nullable().optional(),
  tax_amount: z.number().nullable().optional(),
  discount: z.number().nullable().optional(),
  total_amount: z.number().nullable().optional(),
  payment_method: z.string().nullable().optional(),
  bank_details: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

/**
 * Validate extracted invoice JSON.
 * @param {object} data
 * @returns {{ success: boolean, data?: object, errors?: string[] }}
 */
export function validate(data) {
  const result = invoiceSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.errors.map(
    (e) => `[${e.path.join(".")}] ${e.message}`
  );
  return { success: false, errors };
}
