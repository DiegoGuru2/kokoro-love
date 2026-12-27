import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { getDb, getPool } from './index';
import {
  roles,
  users,
  mediaAssets,
  categories,
  products,
  productImages,
  productVariants,
  inventory,
  promotions,
  settings,
  customers,
  orders,
  orderItems,
  customizations,
  payments,
  auditLogs,
} from './schema';
import { DEFAULT_SETTINGS, SETTING_DEFINITIONS } from '../lib/defaults';
import { hashPassword } from '../lib/auth';

async function seed() {
  const db = getDb();
  console.log('🌸 Iniciando carga y organización completa de Kokoro Love en TiDB Cloud...');

  // 1. Roles
  const roleSeeds = [
    {
      name: 'Super Admin',
      description: 'Control total del catálogo, precios, imágenes, usuarios, pedidos y configuración del sitio.',
      permissionsJson: JSON.stringify(['all']),
    },
    {
      name: 'Gestor de Pedidos',
      description: 'Gestión de pedidos, inventario y atención al cliente.',
      permissionsJson: JSON.stringify(['orders', 'inventory', 'customers']),
    },
    {
      name: 'Editor de Catálogo',
      description: 'Administración de productos, precios, categorías y almacén de imágenes.',
      permissionsJson: JSON.stringify(['products', 'categories', 'media']),
    },
  ];

  for (const r of roleSeeds) {
    const exists = await db.select().from(roles).where(eq(roles.name, r.name)).limit(1);
    if (exists.length === 0) {
      await db.insert(roles).values(r);
    }
  }
  const [adminRole] = await db.select().from(roles).where(eq(roles.name, 'Super Admin')).limit(1);

  // 2. Owner Super Admin User (dismardxy@gmail.com) + secondary default admin
  const ownerEmail = (process.env.OWNER_ADMIN_EMAIL || 'dismardxy@gmail.com').trim().toLowerCase();
  const ownerPassword = process.env.OWNER_ADMIN_PASSWORD || 'KokoroLove#2026!';

  let [ownerUser] = await db.select().from(users).where(eq(users.email, ownerEmail)).limit(1);
  if (!ownerUser) {
    await db.insert(users).values({
      name: 'Diego — Dueño Kokoro Love',
      email: ownerEmail,
      passwordHash: hashPassword(ownerPassword),
      roleId: adminRole?.id ?? null,
      isActive: true,
    });
    [ownerUser] = await db.select().from(users).where(eq(users.email, ownerEmail)).limit(1);
    console.log(`✅ Usuario propietario Super Admin creado: ${ownerEmail}`);
  } else {
    await db
      .update(users)
      .set({
        passwordHash: hashPassword(ownerPassword),
        roleId: adminRole?.id ?? ownerUser.roleId,
        isActive: true,
      })
      .where(eq(users.id, ownerUser.id));
    console.log(`✅ Usuario propietario Super Admin actualizado: ${ownerEmail}`);
  }

  const adminUserId = ownerUser.id;

  // Also ensure backup studio admin exists
  const backupEmail = (process.env.ADMIN_EMAIL || 'admin@kokorolove.ec').trim().toLowerCase();
  const backupPassword = process.env.ADMIN_PASSWORD || 'KokoroAdmin2026!';
  const existingBackup = await db.select().from(users).where(eq(users.email, backupEmail)).limit(1);
  if (existingBackup.length === 0) {
    await db.insert(users).values({
      name: 'Administrador Kokoro Love',
      email: backupEmail,
      passwordHash: hashPassword(backupPassword),
      roleId: adminRole?.id ?? null,
      isActive: true,
    });
  }

  // 3. Seed Media Assets Vault (organized by folder!)
  const seedMedia = [
    {
      title: 'Logo Oficial KOKORO Love',
      folder: 'marca',
      url: '/images/logo-kokoro-love.png',
      mimeType: 'image/png',
      altText: 'Logo oficial de KOKORO Love - Gifts, Flowers, Chocolates',
    },
    {
      title: 'Banner Principal Editorial Kokoro',
      folder: 'banners',
      url: '/images/hero-banner.jpg',
      mimeType: 'image/jpeg',
      altText: 'Banner principal con rosas borgoña, blush y chocolates belgas',
    },
    {
      title: 'Ramo Imperial 18 Rosas Borgoña y Sakura',
      folder: 'productos',
      url: '/images/cat-flores.jpg',
      mimeType: 'image/jpeg',
      altText: 'Ramo de rosas ecuatorianas borgoña y rosa sakura',
    },
    {
      title: 'Caja de Madera Grabada Corazón',
      folder: 'productos',
      url: '/images/cat-madera.jpg',
      mimeType: 'image/jpeg',
      altText: 'Caja artesanal de madera nogal y abedul grabada con corazón',
    },
    {
      title: 'Cofre de Chocolates Belgas y Pétalos',
      folder: 'productos',
      url: '/images/cat-chocolates.jpg',
      mimeType: 'image/jpeg',
      altText: 'Bombones de chocolate belga oscuro, ruby y blanco con pétalos',
    },
    {
      title: 'Combo Boutique Amor en Flor',
      folder: 'productos',
      url: '/images/cat-combos.jpg',
      mimeType: 'image/jpeg',
      altText: 'Caja doble de rosas, bombones belgas y vela aromática',
    },
    {
      title: 'Rosa Eterna en Cúpula de Cristal LED',
      folder: 'productos',
      url: '/images/prod-rosa-eterna.jpg',
      mimeType: 'image/jpeg',
      altText: 'Rosa preservada borgoña en cúpula de vidrio con luces LED',
    },
    {
      title: 'Desayuno Sorpresa Amanecer Kokoro',
      folder: 'productos',
      url: '/images/prod-desayuno-sorpresa.jpg',
      mimeType: 'image/jpeg',
      altText: 'Bandeja de desayuno sorpresa con croissants, fresas y rosas',
    },
    {
      title: 'Caja Corazón de Terciopelo Rosas y Trufas',
      folder: 'productos',
      url: '/images/prod-caja-corazon.jpg',
      mimeType: 'image/jpeg',
      altText: 'Caja de terciopelo en forma de corazón con rosas y trufas',
    },
    {
      title: 'Caja Celebración y Macarons Franceses',
      folder: 'productos',
      url: '/images/prod-graduacion.jpg',
      mimeType: 'image/jpeg',
      altText: 'Arreglo floral pastel con caja de macarons franceses',
    },
    {
      title: 'Portarretrato de Madera y Florero Sakura',
      folder: 'productos',
      url: '/images/prod-placa-madera.jpg',
      mimeType: 'image/jpeg',
      altText: 'Portarretrato de madera con florero de vidrio y flores secas',
    },
  ];

  for (const m of seedMedia) {
    const existing = await db.select().from(mediaAssets).where(eq(mediaAssets.url, m.url)).limit(1);
    if (existing.length === 0) {
      await db.insert(mediaAssets).values({
        title: m.title,
        folder: m.folder,
        storageProvider: 'local',
        url: m.url,
        mimeType: m.mimeType,
        fileSize: 0,
        altText: m.altText,
        uploadedByUserId: adminUserId,
      });
    }
  }
  console.log('✅ Almacén de Imágenes (media_assets) sincronizado.');

  // 4. CMS Settings
  for (const def of SETTING_DEFINITIONS) {
    const existing = await db.select().from(settings).where(eq(settings.key, def.key)).limit(1);
    if (existing.length === 0) {
      await db.insert(settings).values({
        key: def.key,
        value: DEFAULT_SETTINGS[def.key],
        group: def.group,
        label: def.label,
      });
    }
  }
  console.log('✅ Configuración comercial y paleta de colores sincronizadas.');

  // 5. Categories
  const seedCategories = [
    {
      name: 'Arreglos Florales',
      slug: 'arreglos-florales',
      description: 'Rosas ecuatorianas de exportación, ramos editoriales y rosas eternas en cúpula.',
      imageUrl: '/images/cat-flores.jpg',
      displayOrder: 1,
    },
    {
      name: 'Detalles en Madera',
      slug: 'detalles-en-madera',
      description: 'Cajas de recuerdos, portarretratos y placas grabadas con láser para guardar emociones.',
      imageUrl: '/images/cat-madera.jpg',
      displayOrder: 2,
    },
    {
      name: 'Chocolates Artesanales',
      slug: 'chocolates-artesanales',
      description: 'Trufas belgas, chocolate ruby con pétalos de rosa y cofres personalizables.',
      imageUrl: '/images/cat-chocolates.jpg',
      displayOrder: 3,
    },
    {
      name: 'Combos Especiales',
      slug: 'combos-especiales',
      description: 'Combinaciones boutique de flores, chocolates, velas aromáticas y tarjetas dedicadas.',
      imageUrl: '/images/cat-combos.jpg',
      displayOrder: 4,
    },
    {
      name: 'Desayunos y Celebraciones',
      slug: 'desayunos-y-celebraciones',
      description: 'Bandejas sorpresa matutinas, macarons franceses y cajas de graduación o aniversario.',
      imageUrl: '/images/prod-desayuno-sorpresa.jpg',
      displayOrder: 5,
    },
  ];

  const categoryIdBySlug = new Map<string, number>();
  for (const cat of seedCategories) {
    let [found] = await db.select().from(categories).where(eq(categories.slug, cat.slug)).limit(1);
    if (!found) {
      await db.insert(categories).values({ ...cat, isActive: true });
      [found] = await db.select().from(categories).where(eq(categories.slug, cat.slug)).limit(1);
    }
    categoryIdBySlug.set(cat.slug, found.id);
  }
  console.log('✅ Categorías verificadas.');

  // 6. Products (with costPrice for profit margin tracking!)
  const seedProducts = [
    {
      categorySlug: 'arreglos-florales',
      name: 'Ramo Imperial Kokoro (18 Rosas)',
      slug: 'ramo-imperial-kokoro-18-rosas',
      sku: 'KKR-FLR-001',
      shortDescription: '18 rosas ecuatorianas borgoña y rosa sakura envueltas en papel lino marfil con lazo satinado.',
      description:
        'Nuestro ramo insignia combina rosas ecuatorianas seleccionadas en tonos vino borgoña y rosa pastel sakura, acompañadas de eucalipto aromático fresco y envoltura editorial en papel lino crema. Incluye tarjeta personalizada escrita a mano y nutriente floral.',
      price: '48.00',
      compareAtPrice: '56.00',
      costPrice: '21.00',
      imageUrl: '/images/cat-flores.jpg',
      occasions: ['Aniversarios', 'San Valentín', 'Cumpleaños', 'Cumplemeses'],
      isFeatured: true,
      isBestseller: true,
      stock: 18,
      lowStock: 5,
      materials: 'Rosas frescas de exportación, eucalipto, papel lino marfil, cinta satinada.',
      variants: [
        { name: 'Clásico (18 rosas)', priceModifier: '0.00', colorHex: '#6E162B', stock: 12 },
        { name: 'Gran Ramo (24 rosas)', priceModifier: '16.00', colorHex: '#C23B5A', stock: 8 },
        { name: 'Edición Deluxe (36 rosas)', priceModifier: '34.00', colorHex: '#F2A7B5', stock: 5 },
      ],
    },
    {
      categorySlug: 'arreglos-florales',
      name: 'Rosa Eterna en Cúpula de Cristal LED',
      slug: 'rosa-eterna-cupula-cristal-led',
      sku: 'KKR-FLR-002',
      shortDescription: 'Rosa natural preservada tono vino profundo bajo cúpula de cristal con base de nogal y luz cálida.',
      description:
        'Una rosa ecuatoriana natural preservada para durar años sin perder su textura aterciopelada. Protegida bajo una cúpula de cristal soplado sobre base de madera de nogal con micro-luces LED cálidas y pétalos decorativos.',
      price: '39.00',
      compareAtPrice: '46.00',
      costPrice: '17.50',
      imageUrl: '/images/prod-rosa-eterna.jpg',
      occasions: ['Aniversarios', 'San Valentín', 'Cumplemeses', 'Día de la Madre'],
      isFeatured: true,
      isBestseller: true,
      stock: 14,
      lowStock: 4,
      materials: 'Rosa preservada premium, cúpula de vidrio, base nogal, cadena micro-LED con baterías.',
      variants: [
        { name: 'Rosa Borgoña Clásica', priceModifier: '0.00', colorHex: '#6E162B', stock: 9 },
        { name: 'Rosa Sakura Pastel', priceModifier: '2.00', colorHex: '#F2A7B5', stock: 5 },
      ],
    },
    {
      categorySlug: 'detalles-en-madera',
      name: 'Caja de Madera Grabada «Latido»',
      slug: 'caja-madera-grabada-latido',
      sku: 'KKR-MAD-001',
      shortDescription: 'Cofre artesanal de nogal y abedul con grabado láser personalizado, flores secas y tarjeta dedicatoria.',
      description:
        'Elaborada en madera natural de nogal con tapa de abedul claro grabada con precisión láser con el nombre, fecha o símbolo especial que elijas. Forrada interiormente con papel seda rosa sakura y detalles florales preservados.',
      price: '42.00',
      compareAtPrice: null,
      costPrice: '18.00',
      imageUrl: '/images/cat-madera.jpg',
      occasions: ['Aniversarios', 'Cumpleaños', 'Graduaciones', 'Agradecimiento'],
      isFeatured: true,
      isBestseller: false,
      stock: 11,
      lowStock: 4,
      materials: 'Madera de nogal y abedul sellada, grabado láser, papel seda blush, flores secas.',
      variants: [
        { name: 'Solo Cofre Grabado', priceModifier: '0.00', colorHex: '#8C624A', stock: 11 },
        { name: 'Cofre + 6 Trufas Belgas', priceModifier: '12.00', colorHex: '#6E162B', stock: 8 },
      ],
    },
    {
      categorySlug: 'detalles-en-madera',
      name: 'Portarretrato Madera & Florero Sakura',
      slug: 'portarretrato-madera-florero-sakura',
      sku: 'KKR-MAD-002',
      shortDescription: 'Marco minimalista de madera con grabado delicado y tubo de vidrio con flores preservadas.',
      description:
        'Un detalle cálido y moderno para el escritorio o mesa de noche. Incluye impresión fotográfica de alta definición, base grabada con un corazón minimalista y florero de cristal con bouquet seco en tonos rosa y marfil.',
      price: '32.00',
      compareAtPrice: null,
      costPrice: '13.50',
      imageUrl: '/images/prod-placa-madera.jpg',
      occasions: ['Cumplemeses', 'Aniversarios', 'Día de la Madre', 'Graduaciones'],
      isFeatured: false,
      isBestseller: false,
      stock: 4,
      lowStock: 5,
      materials: 'Madera de roble claro, vial de vidrio, flores secas preservadas, impresión fotográfica.',
      variants: [
        { name: 'Formato Vertical 13x18 cm', priceModifier: '0.00', colorHex: '#BA7A61', stock: 4 },
        { name: 'Formato Grande 15x20 cm', priceModifier: '7.00', colorHex: '#8C624A', stock: 4 },
      ],
    },
    {
      categorySlug: 'chocolates-artesanales',
      name: 'Cofre de Chocolates Belgas & Pétalos',
      slug: 'cofre-chocolates-belgas-petalos',
      sku: 'KKR-CHO-001',
      shortDescription: '12 bombones artesanales de chocolate belga oscuro, ruby y blanco con pétalos comestibles y hoja oro rosado.',
      description:
        'Selección gourmet de 12 trufas y bombones rellenos de ganache de maracuyá ecuatoriano, frutos rojos, praliné de avellana y crema de vainilla. Presentados en caja rígida blush y borgoña con lazo satinado.',
      price: '34.00',
      compareAtPrice: '39.00',
      costPrice: '14.00',
      imageUrl: '/images/cat-chocolates.jpg',
      occasions: ['San Valentín', 'Cumpleaños', 'Cumplemeses', 'Solo porque sí'],
      isFeatured: true,
      isBestseller: true,
      stock: 22,
      lowStock: 6,
      materials: 'Chocolate belga 70%, chocolate ruby, ganache artesanal, pétalos comestibles, caja rígida.',
      variants: [
        { name: 'Cofre de 12 unidades', priceModifier: '0.00', colorHex: '#6E162B', stock: 16 },
        { name: 'Cofre Imperial de 24 unidades', priceModifier: '24.00', colorHex: '#C23B5A', stock: 6 },
      ],
    },
    {
      categorySlug: 'combos-especiales',
      name: 'Combo Boutique «Amor en Flor»',
      slug: 'combo-boutique-amor-en-flor',
      sku: 'KKR-CMB-001',
      shortDescription: 'Caja doble de lujo con rosas frescas borgoña y blush, bombones belgas y vela aromática oro rosado.',
      description:
        'Nuestra experiencia insignia para ocasiones inolvidables. Reúne 12 rosas ecuatorianas en espuma floral hidratada, 10 bombones artesanales de cacao fino y chocolate ruby, una vela de soja con aroma a peonía y vainilla, y tu dedicatoria personalizada.',
      price: '78.00',
      compareAtPrice: '89.00',
      costPrice: '36.00',
      imageUrl: '/images/cat-combos.jpg',
      occasions: ['Aniversarios', 'San Valentín', 'Cumpleaños', 'Día de la Madre'],
      isFeatured: true,
      isBestseller: true,
      stock: 9,
      lowStock: 4,
      materials: 'Caja rígida bicompartimental, 12 rosas frescas, 10 bombones, vela aromática 200g.',
      variants: [
        { name: 'Aroma Peonía & Vainilla', priceModifier: '0.00', colorHex: '#C23B5A', stock: 6 },
        { name: 'Aroma Sakura & Sándalo', priceModifier: '0.00', colorHex: '#F2A7B5', stock: 3 },
      ],
    },
    {
      categorySlug: 'combos-especiales',
      name: 'Caja Corazón de Terciopelo Rosas & Trufas',
      slug: 'caja-corazon-terciopelo-rosas-trufas',
      sku: 'KKR-CMB-002',
      shortDescription: 'Caja de terciopelo rosa blush en forma de corazón dividida entre rosas frescas y trufas doradas.',
      description:
        'Un regalo que conquista desde la primera mirada. Mitad rosas ecuatorianas rojas y pastel perfectamente dispuestas, mitad trufas artesanales de chocolate oscuro con destellos de polvo oro rosado comestible.',
      price: '64.00',
      compareAtPrice: '72.00',
      costPrice: '28.50',
      imageUrl: '/images/prod-caja-corazon.jpg',
      occasions: ['San Valentín', 'Aniversarios', 'Cumplemeses', 'Cumpleaños'],
      isFeatured: true,
      isBestseller: true,
      stock: 12,
      lowStock: 4,
      materials: 'Caja corazón forrada en terciopelo blush, rosas frescas, 16 trufas artesanales.',
      variants: [
        { name: 'Tamaño Mediano (26 cm)', priceModifier: '0.00', colorHex: '#F2A7B5', stock: 8 },
        { name: 'Tamaño Gran Corazón (34 cm)', priceModifier: '22.00', colorHex: '#6E162B', stock: 4 },
      ],
    },
    {
      categorySlug: 'desayunos-y-celebraciones',
      name: 'Desayuno Sorpresa Amanecer Kokoro',
      slug: 'desayuno-sorpresa-amanecer-kokoro',
      sku: 'KKR-DES-001',
      shortDescription: 'Bandeja de madera con croissants recién horneados, fresas con chocolate, mini ramo de rosas y taza cerámica.',
      description:
        'Comienza su día especial con un despertar inolvidable en Guayaquil. Incluye bandeja reutilizable de madera clara, 2 croissants artesanales, 6 fresas bañadas en chocolate oscuro y ruby, mini arreglo de rosas blush, taza cerámica mate con café y miel pura.',
      price: '54.00',
      compareAtPrice: null,
      costPrice: '24.00',
      imageUrl: '/images/prod-desayuno-sorpresa.jpg',
      occasions: ['Cumpleaños', 'Aniversarios', 'Día de la Madre', 'Cumplemeses'],
      isFeatured: true,
      isBestseller: false,
      stock: 7,
      lowStock: 3,
      materials: 'Bandeja madera, repostería del día, fresas frescas, rosas blush, taza cerámica.',
      variants: [
        { name: 'Con Café Ecuatoriano de Altura', priceModifier: '0.00', colorHex: '#6E162B', stock: 5 },
        { name: 'Con Té Floral Sakura + Jugo Natural', priceModifier: '3.00', colorHex: '#F2A7B5', stock: 2 },
      ],
    },
    {
      categorySlug: 'desayunos-y-celebraciones',
      name: 'Caja Celebración & Macarons Franceses',
      slug: 'caja-celebracion-macarons-franceses',
      sku: 'KKR-CEL-001',
      shortDescription: 'Arreglo floral blanco y blush en macetero cerámico acompañado de 10 macarons artesanales y caja sorpresa.',
      description:
        'Pensada para graduaciones, ascensos y cumpleaños elegantes. Combina un bouquet compacto en tonos crema y rosa pastel, estuche de 10 macarons franceses y caja rígida personalizada con lazo borgoña.',
      price: '58.00',
      compareAtPrice: '65.00',
      costPrice: '26.00',
      imageUrl: '/images/prod-graduacion.jpg',
      occasions: ['Graduaciones', 'Cumpleaños', 'Agradecimiento', 'Día de la Madre'],
      isFeatured: false,
      isBestseller: false,
      stock: 3,
      lowStock: 5,
      materials: 'Macetero cerámico blush, flores mixtas frescas, 10 macarons artesanales, caja rígida.',
      variants: [
        { name: 'Edición Clásica (10 macarons)', priceModifier: '0.00', colorHex: '#C23B5A', stock: 3 },
        { name: 'Edición Brindis (+ Mini Espumante Rosé)', priceModifier: '18.00', colorHex: '#BA7A61', stock: 3 },
      ],
    },
  ];

  const productIdBySlug = new Map<string, number>();
  for (const prod of seedProducts) {
    let [found] = await db.select().from(products).where(eq(products.slug, prod.slug)).limit(1);
    if (!found) {
      const catId = categoryIdBySlug.get(prod.categorySlug) ?? null;
      await db.insert(products).values({
        categoryId: catId,
        name: prod.name,
        slug: prod.slug,
        sku: prod.sku,
        shortDescription: prod.shortDescription,
        description: prod.description,
        price: prod.price,
        compareAtPrice: prod.compareAtPrice,
        costPrice: prod.costPrice,
        imageUrl: prod.imageUrl,
        occasionsJson: JSON.stringify(prod.occasions),
        customizable: true,
        isFeatured: prod.isFeatured,
        isBestseller: prod.isBestseller,
        isActive: true,
      });
      [found] = await db.select().from(products).where(eq(products.slug, prod.slug)).limit(1);

      await db.insert(productImages).values({
        productId: found.id,
        imageUrl: prod.imageUrl,
        altText: prod.name,
        sortOrder: 0,
        isPrimary: true,
      });

      await db.insert(inventory).values({
        productId: found.id,
        stockQuantity: prod.stock,
        lowStockThreshold: prod.lowStock,
        materialsNotes: prod.materials,
        allowBackorder: false,
      });

      for (const v of prod.variants) {
        await db.insert(productVariants).values({
          productId: found.id,
          name: v.name,
          priceModifier: v.priceModifier,
          colorHex: v.colorHex,
          stock: v.stock,
          isActive: true,
        });
      }
    } else if (!found.costPrice) {
      await db.update(products).set({ costPrice: prod.costPrice }).where(eq(products.id, found.id));
    }
    productIdBySlug.set(prod.slug, found.id);
  }
  console.log('✅ Productos, precios, costos internos, variantes e inventario verificados.');

  // 7. Promotions
  const seedPromos = [
    {
      code: 'KOKORO10',
      title: '10% OFF Bienvenida Kokoro',
      description: 'Descuento especial en tu primer regalo personalizado desde $25.',
      discountType: 'percentage',
      discountValue: '10.00',
      minOrderAmount: '25.00',
      usageLimit: 200,
      usageCount: 14,
      isActive: true,
    },
    {
      code: 'AMORENFLOR',
      title: '$8 OFF en Combos y Arreglos',
      description: 'Ahorra $8 dólares en pedidos iguales o mayores a $60 en Guayaquil.',
      discountType: 'fixed',
      discountValue: '8.00',
      minOrderAmount: '60.00',
      usageLimit: 100,
      usageCount: 7,
      isActive: true,
    },
    {
      code: 'ANIVERSARIO15',
      title: '15% Especial Aniversarios',
      description: 'Celebra esa fecha única con 15% de descuento desde $50.',
      discountType: 'percentage',
      discountValue: '15.00',
      minOrderAmount: '50.00',
      usageLimit: 80,
      usageCount: 4,
      isActive: true,
    },
  ];

  for (const promo of seedPromos) {
    const existing = await db.select().from(promotions).where(eq(promotions.code, promo.code)).limit(1);
    if (existing.length === 0) {
      await db.insert(promotions).values(promo);
    }
  }

  // 8. Sample Orders only if empty
  const existingOrders = await db.select().from(orders).limit(1);
  if (existingOrders.length === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const sampleOrders = [
      {
        code: 'KKR-2026-1001',
        name: 'Camila Mendoza',
        phone: '+593 98 412 3390',
        email: 'camila.mendoza@example.com',
        city: 'Samborondón',
        address: 'Urb. Ciudad Celeste, Etapa La Brisa Mz 14 V 8',
        deliveryDate: '2026-12-27',
        timeSlot: 'Mañana (09:00 - 12:00)',
        occasion: 'Aniversarios',
        status: 'entregado',
        paymentStatus: 'pagado',
        productSlug: 'combo-boutique-amor-en-flor',
        productName: 'Combo Boutique «Amor en Flor»',
        productImage: '/images/cat-combos.jpg',
        price: 78,
        recipient: 'Sebastián Paredes',
        message: 'Gracias por estos 3 años llenos de luz. Te amo con todo mi corazón.',
        ribbon: 'Vino Borgoña',
        createdOffsetDays: 4,
      },
    ];
    for (const s of sampleOrders) {
      const createdAt = new Date(now - s.createdOffsetDays * dayMs);
      await db.insert(customers).values({
        fullName: s.name,
        email: s.email,
        phone: s.phone,
        city: s.city,
        address: s.address,
        totalOrders: 1,
        totalSpent: s.price.toFixed(2),
      });
      const [cust] = await db.select().from(customers).where(eq(customers.phone, s.phone)).limit(1);
      await db.insert(orders).values({
        orderCode: s.code,
        customerId: cust?.id ?? null,
        customerName: s.name,
        customerPhone: s.phone,
        customerEmail: s.email,
        deliveryAddress: s.address,
        deliveryCity: s.city,
        deliveryDate: s.deliveryDate,
        deliveryTimeSlot: s.timeSlot,
        occasion: s.occasion,
        status: s.status,
        paymentStatus: s.paymentStatus,
        paymentMethod: 'whatsapp_transferencia',
        subtotal: s.price.toFixed(2),
        discountAmount: '0.00',
        deliveryFee: '0.00',
        total: s.price.toFixed(2),
        whatsappSent: true,
        createdAt,
      });
      const [ord] = await db.select().from(orders).where(eq(orders.orderCode, s.code)).limit(1);
      const prodId = productIdBySlug.get(s.productSlug) ?? null;
      await db.insert(customizations).values({
        orderId: ord.id,
        productId: prodId,
        recipientName: s.recipient,
        cardMessage: s.message,
        ribbonColor: s.ribbon,
        presentationType: 'Caja rígida de lujo con lazo satinado',
        deliveryDate: s.deliveryDate,
      });
      const [customRow] = await db.select().from(customizations).where(eq(customizations.orderId, ord.id)).limit(1);
      await db.insert(orderItems).values({
        orderId: ord.id,
        productId: prodId,
        productName: s.productName,
        productImage: s.productImage,
        variantName: 'Edición Boutique',
        quantity: 1,
        unitPrice: s.price.toFixed(2),
        totalPrice: s.price.toFixed(2),
        customizationId: customRow?.id ?? null,
      });
      await db.insert(payments).values({
        orderId: ord.id,
        amount: s.price.toFixed(2),
        method: 'whatsapp_transferencia',
        status: s.paymentStatus,
        reference: `REF-${s.code}`,
        paidAt: createdAt,
      });
    }
  }

  await db.insert(auditLogs).values({
    userId: adminUserId,
    userName: ownerUser.name,
    action: 'SYNC_DATABASE_AND_MEDIA_VAULT',
    entityType: 'system',
    entityId: 'kokoro_love',
    detailsJson: JSON.stringify({
      ownerEmail,
      tables: 17,
      message: 'Usuario propietario, costos internos y almacén de imágenes sincronizados.',
    }),
  });

  console.log('💖 Seed y organización de Kokoro Love completados con éxito.');
}

seed()
  .catch((err) => {
    console.error('❌ Error ejecutando seed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // ignore
    }
  });
