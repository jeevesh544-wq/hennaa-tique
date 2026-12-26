import { z } from "zod";
import { VARIANT_UNITS } from "./format";

const trimmed = (max: number) => z.string().trim().max(max);

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email").max(160);
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password needs at least one letter")
  .regex(/[0-9]/, "Password needs at least one number");
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s-]{7,18}$/, "Enter a valid mobile number");

export const registerSchema = z.object({
  name: trimmed(80).min(2, "Enter your name"),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal("")),
  password: passwordSchema,
});

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
export const adminLoginSchema = z.object({ identifier: trimmed(160).min(1), password: z.string().min(1).max(128) });
export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

export const addressSchema = z.object({
  label: trimmed(30).optional().default("Home"),
  fullName: trimmed(80).min(2, "Enter the full name"),
  phone: phoneSchema,
  line1: trimmed(160).min(3, "Enter the delivery address"),
  line2: trimmed(160).optional().or(z.literal("")),
  city: trimmed(80).min(2, "Enter the city"),
  state: trimmed(80).min(2, "Enter the state"),
  country: trimmed(80).min(2, "Enter the country"),
  postalCode: trimmed(12).regex(/^[A-Za-z0-9\s-]{3,12}$/, "Enter a valid postal code"),
  isDefault: z.boolean().optional(),
});

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(40),
  variantId: z.string().min(1).max(40).nullable().optional(),
  customizationId: z.string().min(1).max(40).nullable().optional(),
  quantity: z.number().int().min(1).max(20),
});
export const cartSchema = z.array(cartLineSchema).max(50);

export const PAYMENT_CHOICES = ["upi", "gpay", "phonepe", "credit_card", "debit_card", "netbanking", "cod"] as const;
export type PaymentChoice = (typeof PAYMENT_CHOICES)[number];

export const checkoutSchema = z.object({
  items: cartSchema.min(1, "Your cart is empty"),
  couponCode: trimmed(40).optional().or(z.literal("")),
  paymentChoice: z.enum(PAYMENT_CHOICES),
  email: emailSchema,
  address: addressSchema,
  saveAddress: z.boolean().optional(),
  notes: trimmed(500).optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1).max(40),
  rating: z.number().int().min(1).max(5),
  title: trimmed(120).optional(),
  comment: trimmed(2000).min(10, "Please write at least 10 characters"),
});

export const contactSchema = z.object({
  name: trimmed(80).min(2),
  email: emailSchema,
  phone: z.string().trim().max(20).optional(),
  subject: trimmed(140).min(2),
  message: trimmed(4000).min(10, "Please write a little more"),
});

export const variantInputSchema = z
  .object({
  id: z.string().optional(),
  name: trimmed(80).min(1),
  size: trimmed(40).optional().nullable(),
  quantity: z.number().positive("Quantity must be more than 0").max(100_000).optional().nullable(),
  unit: z.enum(VARIANT_UNITS).optional().nullable(),
  color: trimmed(40).optional().nullable(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable().or(z.literal("")),
  sku: trimmed(60).optional().nullable(),
  price: z.number().int().min(0).optional().nullable(),
  salePrice: z.number().int().min(0).optional().nullable(),
  stock: z.number().int().min(0).max(1_000_000),
  isActive: z.boolean().default(true),
  })
  .refine((v) => (v.quantity == null) === (v.unit == null), { message: "Give both a quantity and a unit (ml, L, g or kg), or neither", path: ["unit"] });

export const productInputSchema = z
  .object({
    name: trimmed(140).min(2),
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Slug can only use a-z, 0-9 and dashes").max(140).optional().or(z.literal("")),
    sku: trimmed(60).optional().nullable(),
    shortDescription: trimmed(300).optional().nullable(),
    description: trimmed(10000).min(10),
    price: z.number().int().min(100, "Price must be at least ₹1"),
    salePrice: z.number().int().min(0).optional().nullable(),
    stock: z.number().int().min(0).max(1_000_000),
    categoryId: z.string().min(1, "Choose a category"),
    tags: z.array(trimmed(40)).max(20).default([]),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isActive: z.boolean().default(true),
    weightGrams: z.number().int().min(0).optional().nullable(),
    images: z.array(z.object({ url: z.string().min(1).max(500), alt: trimmed(200).optional().nullable() })).max(12),
    variants: z.array(variantInputSchema).max(50),
    customNailsEnabled: z.boolean().default(false),
    customNailsInstructions: trimmed(3000).optional().nullable(),
  })
  .refine((p) => p.salePrice == null || p.salePrice < p.price, { message: "Discounted price must be lower than the price", path: ["salePrice"] })
  .refine((p) => !p.customNailsEnabled || (p.customNailsInstructions ?? "").trim().length >= 10, {
    message: "Add customized nail instructions (at least 10 characters) so shoppers know what photos to send",
    path: ["customNailsInstructions"],
  });

/** A shopper's customized-nails design: up to 5 reference photos (upload tokens) and an optional note. */
export const nailCustomizationSchema = z.object({
  productId: z.string().min(1).max(40),
  images: z
    .array(z.string().regex(/^[lc]-[0-9a-f]{12}-[0-9a-f]{24}\.(jpg|png|webp)$/, "Invalid photo reference"))
    .min(1, "Please add at least one reference photo")
    .max(5, "You can add up to 5 photos"),
  note: trimmed(500).optional().nullable(),
});
