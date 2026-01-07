import { z } from "zod";

export const addressSchema = z
  .object({
    street: z.string().optional(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
  })
  .optional()
  .nullable();

export const consentsSchema = z
  .object({
    dataProcessing: z.boolean().default(false),
    photoPublishing: z.boolean().default(false),
    thirdPartySharing: z.boolean().default(false),
    marketingCommunication: z.boolean().default(false),
  })
  .optional()
  .nullable();

export const profileSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(255),
  phone: z.string().optional().nullable(),
  birth_date: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable(),
  personal_email: z
    .string()
    .email("Invalid email")
    .optional()
    .nullable()
    .or(z.literal("")),
  program: z.string().optional().nullable(),
  degree: z.string().optional().nullable(),
  year: z.string().optional().nullable(),
  address_permanent: addressSchema,
  address_correspondence: addressSchema,
  iban: z.string().optional().nullable(),
  bank_name: z.string().optional().nullable(),
  consents: consentsSchema,
});

export type ProfileFormData = z.infer<typeof profileSchema>;

export const registerSchema = z
  .object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    full_name: z.string().min(1, "Full name is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormData = z.infer<typeof loginSchema>;
