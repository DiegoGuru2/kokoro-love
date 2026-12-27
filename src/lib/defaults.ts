export interface StoreSettings {
  brand_name: string;
  brand_subtitle: string;
  brand_motto: string;
  brand_dicho: string;
  brand_story: string;
  logo_url: string;
  // Palette extracted from Logo KOKORO Love
  color_bg: string;
  color_surface: string;
  color_blush: string;
  color_primary: string;
  color_wine: string;
  color_rosegold: string;
  color_ink: string;
  // Hero & Promo
  promo_bar_active: string;
  promo_bar_text: string;
  hero_badge: string;
  hero_title: string;
  hero_highlight: string;
  hero_subtitle: string;
  hero_image: string;
  hero_cta_primary: string;
  hero_cta_secondary: string;
  // Contact & Commerce
  whatsapp_number: string;
  whatsapp_greeting: string;
  contact_email: string;
  contact_phone: string;
  city: string;
  address: string;
  business_hours: string;
  instagram_url: string;
  tiktok_url: string;
  delivery_fee_standard: string;
  free_delivery_threshold: string;
  // Optional Cloudinary CDN for Media Vault
  cloudinary_cloud_name: string;
  cloudinary_upload_preset: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  brand_name: 'KOKORO Love',
  brand_subtitle: 'Gifts • Flowers • Chocolates',
  brand_motto: 'Regala lo que sientes',
  brand_dicho: 'Cuando el detalle nace del corazón, el momento florece para siempre.',
  brand_story:
    'Kokoro (心) significa corazón en japonés. En Kokoro Love creamos arreglos florales con rosas ecuatorianas de exportación, cajas de madera grabadas a medida y chocolates artesanales diseñados en Guayaquil para transformar cada emoción en un recuerdo eterno.',
  logo_url: '/images/logo-kokoro-love.png',
  // Exact brand palette from Logo KOKORO_ Amor en Flor.png
  color_bg: '#FFFBF9',
  color_surface: '#FAF2F0',
  color_blush: '#F6CFD6',
  color_primary: '#C23B5A',
  color_wine: '#6E162B',
  color_rosegold: '#BA7A61',
  color_ink: '#3C1520',
  // Hero & Promo
  promo_bar_active: 'true',
  promo_bar_text:
    'Envíos el mismo día en Guayaquil y Samborondón · Usa el código KOKORO10 para 10% OFF en tu primer detalle',
  hero_badge: 'Boutique de Detalles Personalizados · Guayaquil',
  hero_title: 'Regala lo que sientes,',
  hero_highlight: 'creado desde el corazón.',
  hero_subtitle:
    'Cuando el detalle nace del corazón, el momento florece para siempre. Rosas frescas, madera grabada y chocolates artesanales hechos a tu medida.',
  hero_image: '/images/hero-banner.jpg',
  hero_cta_primary: 'Explorar Catálogo',
  hero_cta_secondary: 'Personalizar mi Regalo',
  // Contact & Commerce
  whatsapp_number: '#',
  whatsapp_greeting: '¡Hola Kokoro Love! Me gustaría confirmar mi pedido personalizado:',
  contact_email: 'hola@kokorolove.ec',
  contact_phone: '#',
  city: 'Guayaquil, Ecuador',
  address: 'Guayaquil · Entregas a domicilio en Urdesa, Samborondón, Ceibos, Kennedy y Norte/Sur',
  business_hours: 'Lunes a Sábado: 08:30 – 20:00 · Domingos: 09:00 – 15:00',
  instagram_url: 'https://instagram.com/kokorolove.ec',
  tiktok_url: 'https://tiktok.com/@kokorolove.ec',
  delivery_fee_standard: '4.50',
  free_delivery_threshold: '65.00',
  cloudinary_cloud_name: '',
  cloudinary_upload_preset: '',
};

export const SETTING_DEFINITIONS: Array<{
  key: keyof StoreSettings;
  group: 'marca' | 'colores' | 'hero' | 'contacto';
  label: string;
}> = [
  { key: 'brand_name', group: 'marca', label: 'Nombre de la marca' },
  { key: 'brand_subtitle', group: 'marca', label: 'Subtítulo comercial' },
  { key: 'brand_motto', group: 'marca', label: 'Eslogan principal' },
  { key: 'brand_dicho', group: 'marca', label: 'Dicho / Frase insignia' },
  { key: 'brand_story', group: 'marca', label: 'Historia de la marca' },
  { key: 'logo_url', group: 'marca', label: 'URL del logotipo' },

  { key: 'color_bg', group: 'colores', label: 'Color fondo marfil' },
  { key: 'color_surface', group: 'colores', label: 'Color superficie crema rosada' },
  { key: 'color_blush', group: 'colores', label: 'Color rosa sakura' },
  { key: 'color_primary', group: 'colores', label: 'Color rosa frambuesa (Love)' },
  { key: 'color_wine', group: 'colores', label: 'Color vino borgoña (KOKORO)' },
  { key: 'color_rosegold', group: 'colores', label: 'Color oro rosado' },
  { key: 'color_ink', group: 'colores', label: 'Color texto principal' },

  { key: 'promo_bar_active', group: 'hero', label: 'Mostrar barra de anuncio' },
  { key: 'promo_bar_text', group: 'hero', label: 'Texto de barra superior' },
  { key: 'hero_badge', group: 'hero', label: 'Etiqueta superior del Hero' },
  { key: 'hero_title', group: 'hero', label: 'Título del Hero' },
  { key: 'hero_highlight', group: 'hero', label: 'Texto destacado del Hero' },
  { key: 'hero_subtitle', group: 'hero', label: 'Subtítulo del Hero' },
  { key: 'hero_image', group: 'hero', label: 'Imagen del banner principal' },
  { key: 'hero_cta_primary', group: 'hero', label: 'Botón principal del Hero' },
  { key: 'hero_cta_secondary', group: 'hero', label: 'Botón secundario del Hero' },

  { key: 'whatsapp_number', group: 'contacto', label: 'Número de WhatsApp (con código 593)' },
  { key: 'whatsapp_greeting', group: 'contacto', label: 'Saludo de pedido por WhatsApp' },
  { key: 'contact_email', group: 'contacto', label: 'Correo de contacto' },
  { key: 'contact_phone', group: 'contacto', label: 'Teléfono visible' },
  { key: 'city', group: 'contacto', label: 'Ciudad y país' },
  { key: 'address', group: 'contacto', label: 'Zonas de cobertura / dirección' },
  { key: 'business_hours', group: 'contacto', label: 'Horarios de atención' },
  { key: 'instagram_url', group: 'contacto', label: 'Enlace de Instagram' },
  { key: 'tiktok_url', group: 'contacto', label: 'Enlace de TikTok' },
  { key: 'delivery_fee_standard', group: 'contacto', label: 'Costo estándar de envío (USD)' },
  { key: 'free_delivery_threshold', group: 'contacto', label: 'Envío gratis desde (USD)' },
  { key: 'cloudinary_cloud_name', group: 'contacto', label: 'Cloudinary Cloud Name (opcional)' },
  { key: 'cloudinary_upload_preset', group: 'contacto', label: 'Cloudinary Upload Preset (opcional)' },
];

export const MEDIA_FOLDERS = [
  { value: 'productos', label: 'Productos' },
  { value: 'categorias', label: 'Categorías' },
  { value: 'banners', label: 'Banners y Portada' },
  { value: 'marca', label: 'Marca y Logotipos' },
] as const;

export function buildWhatsappHref(rawNumber: string | null | undefined, text?: string): string {
  const value = (rawNumber || '').trim();
  if (!value || value === '#') return '#';
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return '#';
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}

export const RIBBON_COLORS = [
  { name: 'Vino Borgoña', hex: '#6E162B' },
  { name: 'Rosa Frambuesa', hex: '#C23B5A' },
  { name: 'Rosa Sakura', hex: '#F2A7B5' },
  { name: 'Oro Rosado', hex: '#BA7A61' },
  { name: 'Crema Marfil', hex: '#F4EAE0' },
  { name: 'Negro Elegante', hex: '#26181C' },
];

export const PRESENTATION_TYPES = [
  'Caja rígida de lujo con lazo satinado',
  'Envoltura editorial en papel lino marfil',
  'Caja de terciopelo blush edición boutique',
  'Caja de madera grabada artesanal',
];

export const OCCASIONS = [
  'Cumpleaños',
  'Aniversarios',
  'Cumplemeses',
  'San Valentín',
  'Graduaciones',
  'Día de la Madre',
  'Agradecimiento',
  'Solo porque sí',
];

export const ORDER_STATUSES = [
  { value: 'pendiente', label: 'Pendiente', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { value: 'confirmado', label: 'Confirmado', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  { value: 'en_preparacion', label: 'En preparación', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { value: 'en_camino', label: 'En camino', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { value: 'entregado', label: 'Entregado', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'cancelado', label: 'Cancelado', color: 'bg-rose-100 text-rose-800 border-rose-200' },
];

export const PAYMENT_STATUSES = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
  { value: 'reembolsado', label: 'Reembolsado' },
];

export const MEDIA_LIBRARY = [
  { label: 'Banner Principal Editorial', url: '/images/hero-banner.jpg' },
  { label: 'Ramo Rosas Borgoña & Sakura', url: '/images/cat-flores.jpg' },
  { label: 'Caja Madera Corazón Grabado', url: '/images/cat-madera.jpg' },
  { label: 'Chocolates Belgas Artesanales', url: '/images/cat-chocolates.jpg' },
  { label: 'Combo Rosas + Chocolates + Vela', url: '/images/cat-combos.jpg' },
  { label: 'Rosa Eterna en Cúpula de Cristal', url: '/images/prod-rosa-eterna.jpg' },
  { label: 'Desayuno Sorpresa Kokoro', url: '/images/prod-desayuno-sorpresa.jpg' },
  { label: 'Caja Corazón de Terciopelo', url: '/images/prod-caja-corazon.jpg' },
  { label: 'Caja Celebración & Graduación', url: '/images/prod-graduacion.jpg' },
  { label: 'Portarretrato Madera + Flores Secas', url: '/images/prod-placa-madera.jpg' },
  { label: 'Logo Oficial Kokoro Love', url: '/images/logo-kokoro-love.png' },
];
