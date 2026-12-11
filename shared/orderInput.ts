import { z } from "zod";
import { FRAME_IDS, MATERIAL_IDS, SIZE_IDS, US_STATES } from "./pricing";
import type { FrameId, MaterialId, SizeId } from "./brand.config";

const trimmed = (max: number) => z.string().trim().max(max);

export const choiceSchema = z.object({
  size: z.string().refine(v => (SIZE_IDS as string[]).includes(v), "Choose a size") as unknown as z.ZodType<SizeId>,
  material: z.string().refine(v => (MATERIAL_IDS as string[]).includes(v), "Choose paper or metal") as unknown as z.ZodType<MaterialId>,
  frame: z.string().refine(v => (FRAME_IDS as string[]).includes(v), "Choose a frame") as unknown as z.ZodType<FrameId>,
});

export const customerSchema = z.object({
  name: trimmed(120).min(2, "Add your name"),
  email: trimmed(320).email("Add an email we can reply to"),
  phone: trimmed(32)
    .optional()
    .nullable()
    .refine(v => !v || v.replace(/\D/g, "").length >= 10, "Use a 10-digit phone number"),
  address1: trimmed(160).min(3, "Add a street address"),
  address2: trimmed(160).optional().nullable(),
  city: trimmed(80).min(2, "Add a city"),
  state: z.string().refine(v => (US_STATES as readonly string[]).includes(v), "Choose a state"),
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Use a 5-digit ZIP"),
  note: trimmed(1000).optional().nullable(),
});

export const createOrderSchema = z.object({
  printId: z.string().min(1).max(64),
  choice: choiceSchema,
  customer: customerSchema,
});

export const tokenSchema = z.object({ token: z.string().min(10).max(40) });

export type CustomerInput = z.infer<typeof customerSchema>;
