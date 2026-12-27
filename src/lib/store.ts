import { desc, eq, asc, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../db';
import {
  settings,
  categories,
  products,
  productImages,
  productVariants,
  inventory,
  promotions,
  orders,
  orderItems,
  customizations,
  customers,
  payments,
  auditLogs,
  mediaAssets,
  users,
  roles,
  sessions,
} from '../db/schema';
import { DEFAULT_SETTINGS, type StoreSettings } from './defaults';

export interface MediaAssetItem {
  id: number;
  title: string;
  folder: string;
  storageProvider: string;
  url: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  createdAt: string;
}

export interface AdminUserItem {
  id: number;
  name: string;
  email: string;
  roleId: number | null;
  roleName: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface RoleItem {
  id: number;
  name: string;
  description: string | null;
}

export interface TableSummaryItem {
  table: string;
  label: string;
  group: string;
  rows: number;
}

export interface ProductWithDetails {
  id: number;
  categoryId: number | null;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  imageUrl: string;
  occasions: string[];
  customizable: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
  materialsNotes: string;
  allowBackorder: boolean;
  variants: Array<{
    id: number;
    name: string;
    sku: string | null;
    priceModifier: number;
    colorHex: string | null;
    stock: number;
    isActive: boolean;
  }>;
  images: Array<{
    id: number;
    imageUrl: string;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface PromotionItem {
  id: number;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  usageLimit: number | null;
  usageCount: number;
  endsAt: string | null;
  isActive: boolean;
}

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isDatabaseConfigured()) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    const db = getDb();
    const rows = await db.select().from(settings);
    const merged: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      if (row.key in merged) {
        merged[row.key] = row.value;
      }
    }
    return merged as unknown as StoreSettings;
  } catch (err) {
    console.error('[store] getStoreSettings fallback:', err);
    return { ...DEFAULT_SETTINGS };
  }
}

export async function getMediaAssets(): Promise<MediaAssetItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: mediaAssets.id,
        title: mediaAssets.title,
        folder: mediaAssets.folder,
        storageProvider: mediaAssets.storageProvider,
        url: mediaAssets.url,
        mimeType: mediaAssets.mimeType,
        fileSize: mediaAssets.fileSize,
        width: mediaAssets.width,
        height: mediaAssets.height,
        altText: mediaAssets.altText,
        createdAt: mediaAssets.createdAt,
      })
      .from(mediaAssets)
      .orderBy(desc(mediaAssets.createdAt));

    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error('[store] getMediaAssets error:', err);
    return [];
  }
}

export async function getAdminUsersAndRoles(): Promise<{ users: AdminUserItem[]; roles: RoleItem[] }> {
  if (!isDatabaseConfigured()) return { users: [], roles: [] };
  try {
    const db = getDb();
    const [userRows, roleRows] = await Promise.all([
      db.select().from(users).orderBy(asc(users.id)),
      db.select().from(roles).orderBy(asc(roles.id)),
    ]);
    const roleMap = new Map(roleRows.map((r) => [r.id, r.name]));

    return {
      users: userRows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        roleId: u.roleId,
        roleName: (u.roleId ? roleMap.get(u.roleId) : null) || 'Administrador',
        isActive: u.isActive,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt.toISOString(),
      })),
      roles: roleRows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
      })),
    };
  } catch (err) {
    console.error('[store] getAdminUsersAndRoles error:', err);
    return { users: [], roles: [] };
  }
}

export async function getCategories(onlyActive = true): Promise<CategoryItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    const cats = onlyActive
      ? await db
          .select()
          .from(categories)
          .where(eq(categories.isActive, true))
          .orderBy(asc(categories.displayOrder), asc(categories.name))
      : await db
          .select()
          .from(categories)
          .orderBy(asc(categories.displayOrder), asc(categories.name));

    const prodRows = await db
      .select({ categoryId: products.categoryId, isActive: products.isActive })
      .from(products);

    const countMap = new Map<number, number>();
    for (const p of prodRows) {
      if (p.categoryId && (!onlyActive || p.isActive)) {
        countMap.set(p.categoryId, (countMap.get(p.categoryId) || 0) + 1);
      }
    }

    return cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      imageUrl: c.imageUrl || '/images/cat-combos.jpg',
      displayOrder: c.displayOrder,
      isActive: c.isActive,
      productCount: countMap.get(c.id) || 0,
    }));
  } catch (err) {
    console.error('[store] getCategories error:', err);
    return [];
  }
}

export async function getProducts(onlyActive = true): Promise<ProductWithDetails[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    const [prodRows, catRows, invRows, varRows, imgRows] = await Promise.all([
      onlyActive
        ? db
            .select()
            .from(products)
            .where(eq(products.isActive, true))
            .orderBy(desc(products.isFeatured), desc(products.isBestseller), desc(products.createdAt))
        : db.select().from(products).orderBy(desc(products.createdAt)),
      db.select().from(categories),
      db.select().from(inventory),
      db.select().from(productVariants),
      db.select().from(productImages).orderBy(asc(productImages.sortOrder)),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c]));
    const invMap = new Map(invRows.map((i) => [i.productId, i]));

    const varMap = new Map<number, typeof varRows>();
    for (const v of varRows) {
      const list = varMap.get(v.productId) || [];
      list.push(v);
      varMap.set(v.productId, list);
    }

    const imgMap = new Map<number, typeof imgRows>();
    for (const img of imgRows) {
      const list = imgMap.get(img.productId) || [];
      list.push(img);
      imgMap.set(img.productId, list);
    }

    return prodRows.map((p) => {
      const cat = p.categoryId ? catMap.get(p.categoryId) : undefined;
      const inv = invMap.get(p.id);
      const variants = (varMap.get(p.id) || []).map((v) => ({
        id: v.id,
        name: v.name,
        sku: v.sku,
        priceModifier: Number(v.priceModifier || 0),
        colorHex: v.colorHex,
        stock: v.stock,
        isActive: v.isActive,
      }));
      const imgs = (imgMap.get(p.id) || []).map((im) => ({
        id: im.id,
        imageUrl: im.imageUrl,
        altText: im.altText,
        sortOrder: im.sortOrder,
        isPrimary: im.isPrimary,
      }));

      return {
        id: p.id,
        categoryId: p.categoryId,
        categoryName: cat?.name || 'Detalles Especiales',
        categorySlug: cat?.slug || 'detalles',
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        shortDescription: p.shortDescription || '',
        description: p.description || '',
        price: Number(p.price),
        compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
        costPrice: p.costPrice ? Number(p.costPrice) : null,
        imageUrl: p.imageUrl,
        occasions: safeJsonParse<string[]>(p.occasionsJson, []),
        customizable: p.customizable,
        isFeatured: p.isFeatured,
        isBestseller: p.isBestseller,
        isActive: p.isActive,
        stockQuantity: inv?.stockQuantity ?? 10,
        lowStockThreshold: inv?.lowStockThreshold ?? 5,
        materialsNotes: inv?.materialsNotes || '',
        allowBackorder: inv?.allowBackorder ?? false,
        variants,
        images: imgs.length > 0 ? imgs : [{ id: 0, imageUrl: p.imageUrl, altText: p.name, sortOrder: 0, isPrimary: true }],
      };
    });
  } catch (err) {
    console.error('[store] getProducts error:', err);
    return [];
  }
}

export async function getProductBySlug(slug: string): Promise<ProductWithDetails | null> {
  const all = await getProducts(true);
  return all.find((p) => p.slug === slug) || null;
}

export async function getPromotions(onlyActive = true): Promise<PromotionItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    const rows = onlyActive
      ? await db
          .select()
          .from(promotions)
          .where(eq(promotions.isActive, true))
          .orderBy(desc(promotions.createdAt))
      : await db.select().from(promotions).orderBy(desc(promotions.createdAt));

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      title: r.title,
      description: r.description || '',
      discountType: r.discountType === 'fixed' ? 'fixed' : 'percentage',
      discountValue: Number(r.discountValue),
      minOrderAmount: Number(r.minOrderAmount || 0),
      usageLimit: r.usageLimit,
      usageCount: r.usageCount,
      endsAt: r.endsAt ? r.endsAt.toISOString() : null,
      isActive: r.isActive,
    }));
  } catch (err) {
    console.error('[store] getPromotions error:', err);
    return [];
  }
}

export async function getOrdersWithDetails() {
  if (!isDatabaseConfigured()) return [];
  const db = getDb();
  const [orderRows, itemRows, custRows] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(orderItems),
    db.select().from(customizations),
  ]);

  const custMap = new Map(custRows.map((c) => [c.id, c]));
  const itemsByOrder = new Map<number, Array<typeof itemRows[number] & { customization: typeof custRows[number] | null }>>();

  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) || [];
    list.push({
      ...item,
      customization: item.customizationId ? custMap.get(item.customizationId) || null : null,
    });
    itemsByOrder.set(item.orderId, list);
  }

  return orderRows.map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    discountAmount: Number(o.discountAmount),
    deliveryFee: Number(o.deliveryFee),
    total: Number(o.total),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: (itemsByOrder.get(o.id) || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      productImage: i.productImage,
      variantName: i.variantName,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      totalPrice: Number(i.totalPrice),
      customization: i.customization
        ? {
            recipientName: i.customization.recipientName,
            cardMessage: i.customization.cardMessage,
            ribbonColor: i.customization.ribbonColor,
            presentationType: i.customization.presentationType,
            deliveryDate: i.customization.deliveryDate,
            extraNotes: i.customization.extraNotes,
          }
        : null,
    })),
  }));
}

export async function getDatabaseTablesSummary(): Promise<TableSummaryItem[]> {
  if (!isDatabaseConfigured()) return [];
  const db = getDb();
  const defs = [
    { table: 'roles', label: 'Roles y Permisos', group: 'Seguridad', ref: roles },
    { table: 'users', label: 'Usuarios Administradores', group: 'Seguridad', ref: users },
    { table: 'sessions', label: 'Sesiones Activas', group: 'Seguridad', ref: sessions },
    { table: 'media_assets', label: 'Almacén de Imágenes', group: 'Contenido', ref: mediaAssets },
    { table: 'categories', label: 'Categorías', group: 'Catálogo', ref: categories },
    { table: 'products', label: 'Productos y Precios', group: 'Catálogo', ref: products },
    { table: 'product_images', label: 'Galerías de Producto', group: 'Catálogo', ref: productImages },
    { table: 'product_variants', label: 'Variaciones / Tamaños', group: 'Catálogo', ref: productVariants },
    { table: 'inventory', label: 'Inventario y Stock', group: 'Catálogo', ref: inventory },
    { table: 'customers', label: 'Clientes', group: 'Ventas', ref: customers },
    { table: 'orders', label: 'Pedidos', group: 'Ventas', ref: orders },
    { table: 'order_items', label: 'Detalles de Pedido', group: 'Ventas', ref: orderItems },
    { table: 'customizations', label: 'Personalizaciones', group: 'Ventas', ref: customizations },
    { table: 'payments', label: 'Pagos', group: 'Ventas', ref: payments },
    { table: 'promotions', label: 'Promociones y Cupones', group: 'Marketing', ref: promotions },
    { table: 'settings', label: 'Configuración CMS', group: 'Contenido', ref: settings },
    { table: 'audit_logs', label: 'Auditoría', group: 'Seguridad', ref: auditLogs },
  ] as const;

  const counts = await Promise.all(
    defs.map(async (d) => {
      try {
        const [r] = await db.select({ count: sql<number>`count(*)` }).from(d.ref);
        return { table: d.table, label: d.label, group: d.group, rows: Number(r?.count || 0) };
      } catch {
        return { table: d.table, label: d.label, group: d.group, rows: 0 };
      }
    })
  );
  return counts;
}

export async function getAdminDashboardData() {
  const db = getDb();
  const [
    allOrders,
    allProducts,
    allCategories,
    allCustomers,
    allPromos,
    recentAudit,
    allMedia,
    usersAndRoles,
    tablesSummary,
  ] = await Promise.all([
    getOrdersWithDetails(),
    getProducts(false),
    getCategories(false),
    db.select().from(customers).orderBy(desc(customers.totalSpent)),
    getPromotions(false),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(30),
    getMediaAssets(),
    getAdminUsersAndRoles(),
    getDatabaseTablesSummary(),
  ]);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const validOrders = allOrders.filter((o) => o.status !== 'cancelado');

  const salesToday = validOrders
    .filter((o) => new Date(o.createdAt) >= startOfDay)
    .reduce((sum, o) => sum + o.total, 0);

  const salesWeek = validOrders
    .filter((o) => new Date(o.createdAt) >= startOfWeek)
    .reduce((sum, o) => sum + o.total, 0);

  const salesMonth = validOrders
    .filter((o) => new Date(o.createdAt) >= startOfMonth)
    .reduce((sum, o) => sum + o.total, 0);

  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrdersCount = allOrders.filter(
    (o) => o.status === 'pendiente' || o.status === 'confirmado' || o.status === 'en_preparacion'
  ).length;

  const lowStockProducts = allProducts.filter((p) => p.stockQuantity <= p.lowStockThreshold);

  const salesByProduct = new Map<string, { name: string; image: string; units: number; revenue: number }>();
  for (const ord of validOrders) {
    for (const item of ord.items) {
      const existing = salesByProduct.get(item.productName) || {
        name: item.productName,
        image: item.productImage || '/images/cat-combos.jpg',
        units: 0,
        revenue: 0,
      };
      existing.units += item.quantity;
      existing.revenue += item.totalPrice;
      salesByProduct.set(item.productName, existing);
    }
  }
  const topProducts = Array.from(salesByProduct.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const salesSeries: Array<{ label: string; total: number; count: number }> = [];
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfDay.getTime() - i * 24 * 60 * 60 * 1000);
    const nextD = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    const dayOrders = validOrders.filter((o) => {
      const created = new Date(o.createdAt);
      return created >= d && created < nextD;
    });
    salesSeries.push({
      label: `${dayNames[d.getDay()]} ${d.getDate()}`,
      total: Number(dayOrders.reduce((s, o) => s + o.total, 0).toFixed(2)),
      count: dayOrders.length,
    });
  }

  return {
    metrics: {
      salesToday: Number(salesToday.toFixed(2)),
      salesWeek: Number(salesWeek.toFixed(2)),
      salesMonth: Number(salesMonth.toFixed(2)),
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalOrders: allOrders.length,
      pendingOrdersCount,
      totalProducts: allProducts.length,
      activeProducts: allProducts.filter((p) => p.isActive).length,
      lowStockCount: lowStockProducts.length,
      totalCustomers: allCustomers.length,
      activePromotions: allPromos.filter((p) => p.isActive).length,
      totalMedia: allMedia.length,
      totalUsers: usersAndRoles.users.length,
    },
    salesSeries,
    topProducts,
    lowStockProducts,
    orders: allOrders,
    products: allProducts,
    categories: allCategories,
    customers: allCustomers.map((c) => ({
      ...c,
      totalSpent: Number(c.totalSpent),
      createdAt: c.createdAt.toISOString(),
    })),
    promotions: allPromos,
    mediaAssets: allMedia,
    adminUsers: usersAndRoles.users,
    roles: usersAndRoles.roles,
    tablesSummary,
    auditLogs: recentAudit.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return { ok: false, configured: false, message: 'Variables de TiDB no configuradas' };
  }
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1 AS ok`);
    const [prodCount] = await db.select({ count: sql<number>`count(*)` }).from(products);
    const [mediaCount] = await db.select({ count: sql<number>`count(*)` }).from(mediaAssets);
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    return {
      ok: true,
      configured: true,
      tables: 17,
      productsCount: Number(prodCount?.count || 0),
      mediaCount: Number(mediaCount?.count || 0),
      usersCount: Number(userCount?.count || 0),
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      message: err instanceof Error ? err.message : 'Error de conexión TiDB',
    };
  }
}
