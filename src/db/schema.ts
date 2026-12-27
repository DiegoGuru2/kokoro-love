import {
  mysqlTable,
  int,
  varchar,
  text,
  mediumtext,
  decimal,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';

// 1. Roles & Permissions
export const roles = mysqlTable('roles', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 64 }).notNull().unique(),
  description: varchar('description', { length: 255 }),
  permissionsJson: text('permissions_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Users (Admins & Staff)
export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 180 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  roleId: int('role_id').references(() => roles.id, { onDelete: 'set null' }),
  isActive: boolean('is_active').default(true).notNull(),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

// 3. Server Sessions
export const sessions = mysqlTable(
  'sessions',
  {
    id: int('id').autoincrement().primaryKey(),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    userId: int('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('sessions_user_idx').on(table.userId)]
);

// 4. Media Assets (Centralized Image Vault — supports TiDB binary/base64, local /images/, and Cloudinary URLs)
export const mediaAssets = mysqlTable(
  'media_assets',
  {
    id: int('id').autoincrement().primaryKey(),
    title: varchar('title', { length: 180 }).notNull(),
    folder: varchar('folder', { length: 64 }).default('productos').notNull(), // 'productos' | 'categorias' | 'banners' | 'marca'
    storageProvider: varchar('storage_provider', { length: 32 }).default('tidb').notNull(), // 'local' | 'tidb' | 'cloudinary' | 'external'
    url: varchar('url', { length: 600 }).notNull(), // '/images/...' or '/api/media/12' or 'https://res.cloudinary.com/...'
    mimeType: varchar('mime_type', { length: 80 }).default('image/jpeg').notNull(),
    fileSize: int('file_size').default(0).notNull(),
    width: int('width'),
    height: int('height'),
    dataBase64: mediumtext('data_base64'), // populated when storageProvider === 'tidb'
    altText: varchar('alt_text', { length: 220 }),
    uploadedByUserId: int('uploaded_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('media_assets_folder_idx').on(table.folder),
    index('media_assets_created_idx').on(table.createdAt),
  ]
);

// 5. Categories
export const categories = mysqlTable('categories', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  slug: varchar('slug', { length: 140 }).notNull().unique(),
  description: text('description'),
  imageUrl: varchar('image_url', { length: 600 }),
  displayOrder: int('display_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Products
export const products = mysqlTable(
  'products',
  {
    id: int('id').autoincrement().primaryKey(),
    categoryId: int('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    name: varchar('name', { length: 180 }).notNull(),
    slug: varchar('slug', { length: 200 }).notNull().unique(),
    sku: varchar('sku', { length: 64 }).notNull().unique(),
    shortDescription: varchar('short_description', { length: 320 }),
    description: text('description'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    compareAtPrice: decimal('compare_at_price', { precision: 10, scale: 2 }),
    costPrice: decimal('cost_price', { precision: 10, scale: 2 }),
    imageUrl: mediumtext('image_url').notNull(),
    occasionsJson: text('occasions_json'),
    customizable: boolean('customizable').default(true).notNull(),
    customizationOptionsJson: text('customization_options_json'),
    isFeatured: boolean('is_featured').default(false).notNull(),
    isBestseller: boolean('is_bestseller').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_active_idx').on(table.isActive),
  ]
);

// 7. Product Images (Multi-image gallery per product)
export const productImages = mysqlTable(
  'product_images',
  {
    id: int('id').autoincrement().primaryKey(),
    productId: int('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    imageUrl: mediumtext('image_url').notNull(),
    altText: varchar('alt_text', { length: 200 }),
    sortOrder: int('sort_order').default(0).notNull(),
    isPrimary: boolean('is_primary').default(false).notNull(),
  },
  (table) => [index('product_images_product_idx').on(table.productId)]
);

// 8. Product Variants
export const productVariants = mysqlTable(
  'product_variants',
  {
    id: int('id').autoincrement().primaryKey(),
    productId: int('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    sku: varchar('sku', { length: 64 }),
    priceModifier: decimal('price_modifier', { precision: 10, scale: 2 })
      .default('0.00')
      .notNull(),
    colorHex: varchar('color_hex', { length: 16 }),
    stock: int('stock').default(10).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
  },
  (table) => [index('product_variants_product_idx').on(table.productId)]
);

// 9. Inventory
export const inventory = mysqlTable(
  'inventory',
  {
    id: int('id').autoincrement().primaryKey(),
    productId: int('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    stockQuantity: int('stock_quantity').default(0).notNull(),
    lowStockThreshold: int('low_stock_threshold').default(5).notNull(),
    materialsNotes: varchar('materials_notes', { length: 320 }),
    allowBackorder: boolean('allow_backorder').default(false).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [uniqueIndex('inventory_product_uniq').on(table.productId)]
);

// 10. Customers
export const customers = mysqlTable(
  'customers',
  {
    id: int('id').autoincrement().primaryKey(),
    fullName: varchar('full_name', { length: 160 }).notNull(),
    email: varchar('email', { length: 180 }),
    phone: varchar('phone', { length: 40 }).notNull(),
    city: varchar('city', { length: 100 }).default('Guayaquil').notNull(),
    address: text('address'),
    notes: text('notes'),
    totalOrders: int('total_orders').default(0).notNull(),
    totalSpent: decimal('total_spent', { precision: 10, scale: 2 })
      .default('0.00')
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index('customers_phone_idx').on(table.phone)]
);

// 11. Orders
export const orders = mysqlTable(
  'orders',
  {
    id: int('id').autoincrement().primaryKey(),
    orderCode: varchar('order_code', { length: 40 }).notNull().unique(),
    customerId: int('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    customerName: varchar('customer_name', { length: 160 }).notNull(),
    customerPhone: varchar('customer_phone', { length: 40 }).notNull(),
    customerEmail: varchar('customer_email', { length: 180 }),
    deliveryAddress: text('delivery_address').notNull(),
    deliveryCity: varchar('delivery_city', { length: 100 })
      .default('Guayaquil')
      .notNull(),
    deliveryDate: varchar('delivery_date', { length: 40 }),
    deliveryTimeSlot: varchar('delivery_time_slot', { length: 64 }),
    occasion: varchar('occasion', { length: 80 }),
    status: varchar('status', { length: 32 }).default('pendiente').notNull(),
    paymentStatus: varchar('payment_status', { length: 32 })
      .default('pendiente')
      .notNull(),
    paymentMethod: varchar('payment_method', { length: 64 })
      .default('whatsapp_transferencia')
      .notNull(),
    subtotal: decimal('subtotal', { precision: 10, scale: 2 }).notNull(),
    discountAmount: decimal('discount_amount', { precision: 10, scale: 2 })
      .default('0.00')
      .notNull(),
    deliveryFee: decimal('delivery_fee', { precision: 10, scale: 2 })
      .default('0.00')
      .notNull(),
    total: decimal('total', { precision: 10, scale: 2 }).notNull(),
    promoCode: varchar('promo_code', { length: 48 }),
    notes: text('notes'),
    whatsappSent: boolean('whatsapp_sent').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_created_idx').on(table.createdAt),
  ]
);

// 12. Customizations
export const customizations = mysqlTable(
  'customizations',
  {
    id: int('id').autoincrement().primaryKey(),
    orderId: int('order_id').references(() => orders.id, {
      onDelete: 'cascade',
    }),
    productId: int('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    recipientName: varchar('recipient_name', { length: 160 }),
    cardMessage: text('card_message'),
    ribbonColor: varchar('ribbon_color', { length: 80 }),
    presentationType: varchar('presentation_type', { length: 120 }),
    deliveryDate: varchar('delivery_date', { length: 40 }),
    extraNotes: text('extra_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('customizations_order_idx').on(table.orderId)]
);

// 13. Order Items
export const orderItems = mysqlTable(
  'order_items',
  {
    id: int('id').autoincrement().primaryKey(),
    orderId: int('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: int('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    productName: varchar('product_name', { length: 180 }).notNull(),
    productImage: mediumtext('product_image'),
    variantName: varchar('variant_name', { length: 120 }),
    quantity: int('quantity').default(1).notNull(),
    unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(),
    totalPrice: decimal('total_price', { precision: 10, scale: 2 }).notNull(),
    customizationId: int('customization_id').references(
      () => customizations.id,
      { onDelete: 'set null' }
    ),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

// 14. Payments
export const payments = mysqlTable(
  'payments',
  {
    id: int('id').autoincrement().primaryKey(),
    orderId: int('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    method: varchar('method', { length: 64 }).notNull(),
    status: varchar('status', { length: 32 }).default('pendiente').notNull(),
    reference: varchar('reference', { length: 120 }),
    paidAt: timestamp('paid_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('payments_order_idx').on(table.orderId)]
);

// 15. Promotions
export const promotions = mysqlTable('promotions', {
  id: int('id').autoincrement().primaryKey(),
  code: varchar('code', { length: 48 }).notNull().unique(),
  title: varchar('title', { length: 160 }).notNull(),
  description: text('description'),
  discountType: varchar('discount_type', { length: 24 })
    .default('percentage')
    .notNull(), // 'percentage' | 'fixed'
  discountValue: decimal('discount_value', { precision: 10, scale: 2 }).notNull(),
  minOrderAmount: decimal('min_order_amount', { precision: 10, scale: 2 })
    .default('0.00')
    .notNull(),
  usageLimit: int('usage_limit'),
  usageCount: int('usage_count').default(0).notNull(),
  startsAt: timestamp('starts_at'),
  endsAt: timestamp('ends_at'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. CMS / Store Settings (Editable from Admin without touching code)
export const settings = mysqlTable('settings', {
  key: varchar('setting_key', { length: 100 }).primaryKey(),
  value: mediumtext('setting_value').notNull(),
  group: varchar('setting_group', { length: 64 }).default('general').notNull(),
  label: varchar('label', { length: 140 }).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

// 17. Audit Logs
export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: int('id').autoincrement().primaryKey(),
    userId: int('user_id').references(() => users.id, { onDelete: 'set null' }),
    userName: varchar('user_name', { length: 120 }),
    action: varchar('action', { length: 80 }).notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    detailsJson: text('details_json'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_logs_created_idx').on(table.createdAt)]
);
