import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(4, 'Contraseña requerida'),
});

export const categorySchema = z.object({
  name: z.string().min(2, 'Nombre requerido').max(120),
  slug: z.string().min(2).max(140).optional(),
  description: z.string().max(1000).optional().nullable(),
  imageUrl: z.string().max(500).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  name: z.string().min(2, 'Nombre requerido').max(180),
  slug: z.string().min(2).max(200).optional(),
  sku: z.string().min(2).max(64).optional(),
  shortDescription: z.string().max(320).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  price: z.coerce.number().positive('El precio debe ser mayor a 0'),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  imageUrl: z.string().min(1, 'Imagen requerida'),
  occasions: z.array(z.string()).default([]),
  customizable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isActive: z.boolean().default(true),
  stockQuantity: z.coerce.number().int().min(0).default(15),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  materialsNotes: z.string().max(320).optional().nullable(),
  variants: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        priceModifier: z.coerce.number().default(0),
        colorHex: z.string().max(16).optional().nullable(),
        stock: z.coerce.number().int().min(0).default(10),
      })
    )
    .optional(),
});

export const promotionSchema = z.object({
  code: z.string().min(2, 'Código requerido').max(48).transform((v) => v.trim().toUpperCase()),
  title: z.string().min(2, 'Título requerido').max(160),
  description: z.string().max(1000).optional().nullable(),
  discountType: z.enum(['percentage', 'fixed']).default('percentage'),
  discountValue: z.coerce.number().positive('El descuento debe ser mayor a 0'),
  minOrderAmount: z.coerce.number().min(0).default(0),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const orderItemInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99),
  variantName: z.string().max(120).optional().nullable(),
  unitPriceModifier: z.coerce.number().min(0).default(0),
  customization: z
    .object({
      recipientName: z.string().max(160).optional().nullable(),
      cardMessage: z.string().max(800).optional().nullable(),
      ribbonColor: z.string().max(80).optional().nullable(),
      presentationType: z.string().max(120).optional().nullable(),
      deliveryDate: z.string().max(40).optional().nullable(),
      extraNotes: z.string().max(500).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export const createOrderSchema = z.object({
  customerName: z.string().min(2, 'Ingresa tu nombre completo').max(160),
  customerPhone: z.string().min(7, 'Ingresa un teléfono o WhatsApp válido').max(40),
  customerEmail: z.string().email('Correo inválido').optional().or(z.literal('')).nullable(),
  deliveryAddress: z.string().min(5, 'Ingresa la dirección de entrega en Guayaquil').max(500),
  deliveryCity: z.string().min(2).max(100).default('Guayaquil'),
  deliveryDate: z.string().min(4, 'Selecciona la fecha de entrega').max(40),
  deliveryTimeSlot: z.string().max(64).default('Mañana (09:00 - 12:00)'),
  occasion: z.string().max(80).optional().nullable(),
  paymentMethod: z.string().max(64).default('whatsapp_transferencia'),
  promoCode: z.string().max(48).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  items: z.array(orderItemInputSchema).min(1, 'El carrito está vacío'),
});

export const updateOrderSchema = z.object({
  status: z.enum(['pendiente', 'confirmado', 'en_preparacion', 'en_camino', 'entregado', 'cancelado']).optional(),
  paymentStatus: z.enum(['pendiente', 'pagado', 'reembolsado']).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
