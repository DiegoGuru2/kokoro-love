import { useMemo, useState } from 'react';
import {
  Sparkles,
  Heart,
  Calendar,
  Gift,
  ShoppingBag,
  MessageCircle,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { ProductWithDetails } from '../lib/store';
import { buildWhatsappHref, PRESENTATION_TYPES, RIBBON_COLORS } from '../lib/defaults';
import { addToCart } from '../lib/cartStore';

interface Props {
  product: ProductWithDetails;
  whatsappNumber: string;
  brandMotto: string;
}

export default function ProductCustomizer({ product, whatsappNumber, brandMotto }: Props) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageUrl, setActiveImageUrl] = useState(product.imageUrl);
  const [quantity, setQuantity] = useState(1);

  // Customization fields
  const [recipientName, setRecipientName] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const [ribbonColor, setRibbonColor] = useState(RIBBON_COLORS[0].name);
  const [presentationType, setPresentationType] = useState(PRESENTATION_TYPES[0]);
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [extraNotes, setExtraNotes] = useState('');
  const [addedToast, setAddedToast] = useState(false);

  const selectedVariant = product.variants[selectedVariantIdx] || null;
  const priceModifier = selectedVariant?.priceModifier || 0;
  const unitPrice = Number((product.price + priceModifier).toFixed(2));
  const totalPrice = Number((unitPrice * quantity).toFixed(2));
  const outOfStock = product.stockQuantity <= 0 && !product.allowBackorder;

  const selectedRibbonHex = useMemo(
    () => RIBBON_COLORS.find((c) => c.name === ribbonColor)?.hex || '#6E162B',
    [ribbonColor]
  );

  function handleAddToCart() {
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice,
      unitPriceModifier: priceModifier,
      variantName: selectedVariant?.name,
      quantity,
      customization: {
        recipientName: recipientName.trim() || undefined,
        cardMessage: cardMessage.trim() || undefined,
        ribbonColor,
        presentationType,
        deliveryDate,
        extraNotes: extraNotes.trim() || undefined,
      },
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2200);
  }

  function buildDirectWhatsappUrl() {
    const text = [
      '¡Hola Kokoro Love! Quiero personalizar este detalle:',
      '',
      `*Producto:* ${product.name}`,
      selectedVariant ? `*Presentación/Tamaño:* ${selectedVariant.name}` : '',
      `*Cantidad:* ${quantity} — Total: $${totalPrice.toFixed(2)}`,
      recipientName ? `*Para:* ${recipientName}` : '',
      `*Color de lazo:* ${ribbonColor}`,
      `*Empaque:* ${presentationType}`,
      deliveryDate ? `*Fecha deseada:* ${deliveryDate}` : '',
      cardMessage ? `*Mensaje en tarjeta:* "${cardMessage}"` : '',
      extraNotes ? `*Indicaciones:* ${extraNotes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    return buildWhatsappHref(whatsappNumber, text);
  }

  const directWaHref = buildDirectWhatsappUrl();
  const isDirectWaActive = directWaHref !== '#';

  return (
    <div className="grid gap-8 lg:gap-10 lg:grid-cols-12 items-start">
      {/* Left: Photo + Live Greeting Card Preview */}
      <div className="lg:col-span-6 min-w-0 space-y-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-kokoro-soft bg-white shadow-kokoro">
          <img
            src={activeImageUrl || product.imageUrl}
            alt={product.name}
            className="aspect-square w-full object-cover"
          />
          <div className="absolute left-5 top-5 flex gap-2">
            {product.isBestseller && (
              <span className="rounded-full bg-kokoro-wine/90 px-3.5 py-1 text-xs font-semibold text-white shadow">
                ★ Más vendido
              </span>
            )}
            <span className="rounded-full bg-white/90 px-3.5 py-1 text-xs font-semibold text-kokoro-wine shadow">
              {product.categoryName}
            </span>
          </div>
        </div>

        {product.images.length > 1 && (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {product.images.map((im) => (
              <button
                key={im.id || im.imageUrl}
                type="button"
                onClick={() => setActiveImageUrl(im.imageUrl)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition cursor-pointer ${
                  (activeImageUrl || product.imageUrl) === im.imageUrl
                    ? 'border-kokoro-primary ring-2 ring-kokoro-primary/25'
                    : 'border-kokoro-soft opacity-75 hover:opacity-100'
                }`}
              >
                <img src={im.imageUrl} alt={im.altText || product.name} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Live Luxury Dedicatory Card Preview */}
        {product.customizable && (
          <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-kokoro-rosegold">
                <Sparkles className="h-3.5 w-3.5" />
                Vista previa de tu tarjeta dedicatoria
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white"
                style={{ backgroundColor: selectedRibbonHex }}
              >
                Lazo {ribbonColor}
              </span>
            </div>

            <div
              className="relative overflow-hidden rounded-2xl border p-6 text-center"
              style={{
                background: 'linear-gradient(135deg, #FFFBF9 0%, #FAF0EE 100%)',
                borderColor: selectedRibbonHex,
              }}
            >
              <div
                className="mx-auto mb-3 h-1 w-16 rounded-full"
                style={{ backgroundColor: selectedRibbonHex }}
              />
              <p className="text-[11px] uppercase tracking-[0.25em] text-kokoro-rosegold">
                Para {recipientName.trim() || 'esa persona especial'}
              </p>
              <p className="mt-3 font-display text-xl italic text-kokoro-wine leading-relaxed min-h-[3.5rem]">
                “{cardMessage.trim() || 'Cada pétalo guarda un motivo por el que eres especial para mí.'}”
              </p>
              <p className="mt-4 font-script text-2xl text-kokoro-primary">{brandMotto} ♡</p>
            </div>
          </div>
        )}

        {/* Trust bullets */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2.5 rounded-2xl border border-kokoro-soft bg-white p-3.5">
            <Truck className="h-5 w-5 text-kokoro-primary shrink-0" />
            <div>
              <p className="font-semibold text-kokoro-wine">Envío seguro en Guayaquil</p>
              <p className="text-kokoro-ink/65">Foto previa antes de salir</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-kokoro-soft bg-white p-3.5">
            <ShieldCheck className="h-5 w-5 text-kokoro-primary shrink-0" />
            <div>
              <p className="font-semibold text-kokoro-wine">Elaborado al momento</p>
              <p className="text-kokoro-ink/65">Rosas frescas y cacao fino</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Product Info & Interactive Customizer */}
      <div className="lg:col-span-6 min-w-0 space-y-6 rounded-3xl sm:rounded-[2rem] border border-kokoro-soft bg-white p-5 sm:p-8 shadow-kokoro">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-kokoro-ink/60">
            <span className="font-semibold uppercase tracking-widest text-kokoro-rosegold">
              SKU: {product.sku}
            </span>
            <span>·</span>
            {outOfStock ? (
              <span className="font-semibold text-rose-600">Temporalmente agotado</span>
            ) : (
              <span className="font-semibold text-emerald-700">
                Disponible ({product.stockQuantity} en stock)
              </span>
            )}
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-kokoro-wine leading-tight">
            {product.name}
          </h1>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-display text-4xl font-bold text-kokoro-wine">
              ${unitPrice.toFixed(2)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-base text-kokoro-ink/45 line-through">
                ${(product.compareAtPrice + priceModifier).toFixed(2)}
              </span>
            )}
            <span className="text-xs font-medium text-kokoro-ink/60">USD · Incluye tarjeta</span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-kokoro-ink/80">{product.description}</p>

          {product.occasions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {product.occasions.map((occ) => (
                <span
                  key={occ}
                  className="rounded-full bg-kokoro-surface px-3 py-1 text-xs font-medium text-kokoro-wine"
                >
                  {occ}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rose-gold-divider" />

        {/* Variants */}
        {product.variants.length > 0 && (
          <div className="space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-kokoro-wine">
              1. Elige tamaño o presentación
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {product.variants.map((v, idx) => {
                const active = idx === selectedVariantIdx;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`flex items-center justify-between rounded-2xl border p-3 text-left text-xs transition cursor-pointer ${
                      active
                        ? 'border-kokoro-primary bg-kokoro-surface ring-1 ring-kokoro-primary'
                        : 'border-kokoro-soft bg-white hover:bg-kokoro-bg'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {v.colorHex && (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      <span className="font-semibold text-kokoro-wine">{v.name}</span>
                    </div>
                    <span className="font-bold text-kokoro-primary">
                      {v.priceModifier > 0 ? `+$${v.priceModifier.toFixed(2)}` : 'Incluido'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Gift Customizer Form */}
        {product.customizable && (
          <div className="space-y-4 rounded-2xl bg-kokoro-surface/65 p-5 border border-kokoro-soft">
            <div className="flex items-center gap-2 text-kokoro-wine">
              <Gift className="h-4 w-4 text-kokoro-primary" />
              <h2 className="font-display text-xl font-bold">Personaliza tu detalle</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-1">
                  Nombre de quien recibe *
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ej: Valentina, Mamá, Mi Amor..."
                  maxLength={120}
                  className="w-full rounded-xl border border-kokoro-soft bg-white px-3.5 py-2.5 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-kokoro-primary" />
                    Fecha de entrega deseada
                  </span>
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full rounded-xl border border-kokoro-soft bg-white px-3.5 py-2.5 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">
                Mensaje personalizado para la tarjeta / grabado
              </label>
              <textarea
                rows={3}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="Escribe lo que sientes... Nosotros lo plasmamos con caligrafía elegante."
                maxLength={500}
                className="w-full rounded-xl border border-kokoro-soft bg-white px-3.5 py-2.5 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
              />
            </div>

            {/* Color Swatches */}
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-2">
                Paleta de color / Lazo satinado: <span className="text-kokoro-primary">{ribbonColor}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {RIBBON_COLORS.map((color) => {
                  const active = ribbonColor === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setRibbonColor(color.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'border-kokoro-wine bg-white font-semibold text-kokoro-wine shadow-sm'
                          : 'border-kokoro-soft bg-white/70 text-kokoro-ink/75 hover:bg-white'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: color.hex }}
                      />
                      {color.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">
                Tipo de presentación
              </label>
              <select
                value={presentationType}
                onChange={(e) => setPresentationType(e.target.value)}
                className="w-full rounded-xl border border-kokoro-soft bg-white px-3.5 py-2.5 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
              >
                {PRESENTATION_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">
                Notas adicionales (opcional)
              </label>
              <input
                type="text"
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                placeholder="Ej: Sin nueces, agregar foto por WhatsApp, tono pastel..."
                maxLength={240}
                className="w-full rounded-xl border border-kokoro-soft bg-white px-3.5 py-2.5 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Quantity + CTA */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="inline-flex items-center justify-center rounded-full border border-kokoro-soft bg-kokoro-bg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-kokoro-wine hover:bg-kokoro-surface rounded-l-full cursor-pointer"
                aria-label="Disminuir cantidad"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-kokoro-wine">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="p-3 text-kokoro-wine hover:bg-kokoro-surface rounded-r-full cursor-pointer"
                aria-label="Aumentar cantidad"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="btn-kokoro-primary flex-1 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {addedToast ? (
                <>
                  <Check className="h-4 w-4" />
                  ¡Agregado a tu bolsa!
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  Agregar al Carrito · ${totalPrice.toFixed(2)}
                </>
              )}
            </button>
          </div>

          <a
            href={directWaHref}
            target={isDirectWaActive ? '_blank' : undefined}
            rel={isDirectWaActive ? 'noopener noreferrer' : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-50 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <MessageCircle className="h-4 w-4" />
            Pedir esta personalización directo por WhatsApp
          </a>

          {product.materialsNotes && (
            <p className="flex items-start gap-2 rounded-xl bg-kokoro-bg p-3 text-xs text-kokoro-ink/70 border border-kokoro-soft">
              <Heart className="h-4 w-4 text-kokoro-rosegold shrink-0 mt-0.5" />
              <span>
                <strong className="text-kokoro-wine">Materiales e ingredientes:</strong> {product.materialsNotes}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
