import { z } from "zod";
const amount = z.int().nonnegative();
const item = z.object({
  id: z.int().positive(),
  clientName: z.string(),
  quantity: z.int().positive(),
  unit: z.string(),
});
export const orderSchema = z
  .object({
    number: z.string(),
    currency: z.literal("RUB"),
    paymentStatus: z.enum(["unpaid", "paid"]),
    processedCount: amount,
    totalCount: amount,
    totalKopecks: amount,
    payer: z.object({
      name: z.string(),
      inn: z.string(),
      kpp: z.string(),
      address: z.string(),
      email: z.email(),
      note: z.string(),
    }),
    invoice: z.object({
      number: z.string(),
      filename: z.literal("invoice-demo.pdf"),
      note: z.string(),
    }),
    items: z.array(
      z.discriminatedUnion("status", [
        item.extend({
          status: z.literal("pending"),
          supplierName: z.null(),
          supplierSku: z.null(),
          unitPriceKopecks: z.null(),
          lineTotalKopecks: z.null(),
          shippingEta: z.null(),
        }),
        item.extend({
          status: z.literal("matched"),
          supplierName: z.string(),
          supplierSku: z.string(),
          unitPriceKopecks: amount,
          lineTotalKopecks: amount,
          shippingEta: z.string().nullable(),
        }),
      ]),
    ),
  })
  .refine(
    (o) =>
      o.items.length === o.totalCount &&
      o.items.filter((i) => i.status === "matched").length ===
        o.processedCount &&
      o.items.every(
        (i) =>
          i.status === "pending" ||
          i.quantity * i.unitPriceKopecks === i.lineTotalKopecks,
      ) &&
      o.items.reduce((s, i) => s + (i.lineTotalKopecks ?? 0), 0) ===
        o.totalKopecks,
    "Несогласованные суммы или количество",
  );
export type Order = z.infer<typeof orderSchema>;
export const accountSchema = z.object({
  order: orderSchema,
  history: z.array(
    z.object({
      number: z.string(),
      title: z.string(),
      ids: z.array(z.int().positive()).nonempty(),
      stage: z.union([z.literal(3), z.literal(4)]),
    }),
  ),
});
export type Account = z.infer<typeof accountSchema>;
