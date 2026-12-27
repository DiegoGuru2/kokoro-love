import { useEffect, useState } from 'react';
import {
  Trash2,
  Plus,
  Minus,
  Tag,
  CheckCircle2,
  MessageCircle,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  type CartItem,
  clearCart,
  getCartSubtotal,
  readCart,
  removeFromCart,
  subscribeCart,
  updateCartQuantity,
} from '../lib/cartStore';
import { OCCASIONS } from '../lib/defaults';
import type { PromotionItem } from '../lib/store';

interface Props {
  deliveryFeeStandard: number;
  freeDeliveryThreshold: number;
  activePromotions: PromotionItem[];
}

interface OrderSuccess {
  orderCode: string;
  total: number;
  whatsappUrl: string;
}

export default function CheckoutCart({
  deliveryFeeStandard,
  freeDeliveryThreshold,
  activePromotions,
}: Props) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    title: string;
    discountAmount: number;
  } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Buyer form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryCity, setDeliveryCity] = useState('Guayaquil');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const t = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return t.toISOString().split('T')[0];
  });
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState('Mañana (09:00 - 12:00)');
  const [occasion, setOccasion] = useState('Cumpleaños');
  const [paymentMethod, setPaymentMethod] = useState('whatsapp_transferencia');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState<OrderSuccess | null>(null);

  useEffect(() => {
    setItems(readCart());
    setHydrated(true);
    return subscribeCart(setItems);
  }, []);

  const subtotal = getCartSubtotal(items);
  const discount = appliedPromo ? Math.min(subtotal, appliedPromo.discountAmount) : 0;
  const deliveryFee = items.length === 0 ? 0 : subtotal - discount >= freeDeliveryThreshold ? 0 : deliveryFeeStandard;
  const total = Number(Math.max(0, subtotal - discount + deliveryFee).toFixed(2));

  async function validatePromo(codeOverride?: string) {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoError('');
    setValidatingPromo(true);
    try {
      const res = await fetch('/api/promotions/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.error || 'Cupón no válido.');
      } else {
        setPromoInput(data.code);
        setAppliedPromo({
          code: data.code,
          title: data.title,
          discountAmount: Number(data.discountAmount),
        });
      }
    } catch {
      setPromoError('No se pudo validar el cupón en este momento.');
    } finally {
      setValidatingPromo(false);
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitError('');
    setSubmitting(true);

    try {
      const payload = {
        customerName,
        customerPhone,
        customerEmail: customerEmail.trim() || null,
        deliveryCity,
        deliveryAddress,
        deliveryDate,
        deliveryTimeSlot,
        occasion,
        paymentMethod,
        promoCode: appliedPromo?.code || null,
        notes: notes.trim() || null,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          variantName: i.variantName || null,
          unitPriceModifier: i.unitPriceModifier || 0,
          customization: i.customization || null,
        })),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setSubmitError(data.error || 'No se pudo procesar tu pedido.');
        return;
      }

      setOrderSuccess({
        orderCode: data.orderCode,
        total: data.total,
        whatsappUrl: data.whatsappUrl,
      });
      clearCart();
    } catch {
      setSubmitError('Error de conexión al registrar tu pedido. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  if (orderSuccess) {
    return (
      <div className="mx-auto max-w-2xl rounded-[2rem] border border-kokoro-soft bg-white p-8 sm:p-10 text-center shadow-kokoro">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-kokoro-rosegold">
          Pedido registrado en Kokoro Love
        </p>
        <h2 className="mt-2 font-display text-4xl font-bold text-kokoro-wine">
          ¡Gracias por regalar desde el corazón!
        </h2>
        <p className="mt-3 text-sm text-kokoro-ink/75">
          Tu pedido <strong className="text-kokoro-wine">{orderSuccess.orderCode}</strong> por{' '}
          <strong className="text-kokoro-wine">${orderSuccess.total.toFixed(2)} USD</strong> quedó guardado en nuestro
          sistema. Ahora envíanos la confirmación por WhatsApp para coordinar el pago y la foto previa de tu arreglo.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={orderSuccess.whatsappUrl}
            target={orderSuccess.whatsappUrl !== '#' ? '_blank' : undefined}
            rel={orderSuccess.whatsappUrl !== '#' ? 'noopener noreferrer' : undefined}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#1ebe5d]"
          >
            <MessageCircle className="h-5 w-5" />
            Enviar Pedido por WhatsApp ahora
          </a>
          <a
            href="/catalogo"
            className="btn-kokoro-outline inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
          >
            Seguir explorando
          </a>
        </div>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="rounded-3xl border border-kokoro-soft bg-white p-12 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-kokoro-primary" />
        <p className="mt-2 text-sm text-kokoro-ink/70">Cargando tu bolsa de regalos...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-[2rem] border border-kokoro-soft bg-white p-12 text-center shadow-kokoro-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-kokoro-surface text-kokoro-primary">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="font-display text-3xl font-bold text-kokoro-wine">Tu carrito está vacío</h2>
        <p className="mt-2 text-sm text-kokoro-ink/70">
          Descubre nuestros arreglos florales, cajas grabadas en madera y chocolates artesanales en Guayaquil.
        </p>
        <a
          href="/catalogo"
          className="btn-kokoro-primary mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold"
        >
          Explorar Catálogo
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      {/* Left: Cart Items + Coupon */}
      <div className="lg:col-span-7 min-w-0 space-y-5">
        <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
          <h2 className="font-display text-2xl font-bold text-kokoro-wine">
            Detalles en tu pedido ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="divide-y divide-kokoro-soft">
            {items.map((item) => (
              <div key={item.key} className="flex flex-col sm:flex-row gap-4 py-4 first:pt-1 last:pb-1">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-24 w-24 rounded-2xl object-cover bg-kokoro-surface shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <a
                        href={`/producto/${item.slug}`}
                        className="font-display text-lg font-bold text-kokoro-wine hover:text-kokoro-primary"
                      >
                        {item.name}
                      </a>
                      {item.variantName && (
                        <p className="text-xs font-medium text-kokoro-rosegold">{item.variantName}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="text-kokoro-ink/40 hover:text-rose-600 transition cursor-pointer"
                      aria-label="Eliminar producto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item.customization && (
                    <div className="mt-2 rounded-xl bg-kokoro-surface/80 p-3 text-xs text-kokoro-ink/80 space-y-1">
                      {item.customization.recipientName && (
                        <p>
                          <strong className="text-kokoro-wine">Para:</strong> {item.customization.recipientName}
                        </p>
                      )}
                      {item.customization.ribbonColor && (
                        <p>
                          <strong className="text-kokoro-wine">Lazo:</strong> {item.customization.ribbonColor}
                        </p>
                      )}
                      {item.customization.presentationType && (
                        <p>
                          <strong className="text-kokoro-wine">Presentación:</strong>{' '}
                          {item.customization.presentationType}
                        </p>
                      )}
                      {item.customization.cardMessage && (
                        <p className="italic">“{item.customization.cardMessage}”</p>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-kokoro-soft bg-kokoro-bg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="p-2 text-kokoro-wine hover:bg-kokoro-surface rounded-l-full cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="p-2 text-kokoro-wine hover:bg-kokoro-surface rounded-r-full cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="font-display text-xl font-bold text-kokoro-wine">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Promo Code */}
        <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-3">
          <div className="flex items-center gap-2 text-kokoro-wine">
            <Tag className="h-4 w-4 text-kokoro-primary" />
            <h3 className="font-display text-xl font-bold">Código Promocional</h3>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="Ej: KOKORO10"
              className="min-w-0 flex-1 rounded-full border border-kokoro-soft bg-kokoro-bg px-4 py-2.5 text-sm uppercase tracking-wider text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
            />
            <button
              type="button"
              disabled={validatingPromo}
              onClick={() => validatePromo()}
              className="btn-kokoro-primary shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {validatingPromo ? 'Validando...' : 'Aplicar'}
            </button>
          </div>

          {promoError && <p className="text-xs font-medium text-rose-600">{promoError}</p>}
          {appliedPromo && (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800 border border-emerald-200">
              <span>
                <strong>{appliedPromo.code}</strong> aplicado — {appliedPromo.title} (-$
                {appliedPromo.discountAmount.toFixed(2)})
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedPromo(null);
                  setPromoInput('');
                }}
                className="font-semibold underline cursor-pointer"
              >
                Quitar
              </button>
            </div>
          )}

          {activePromotions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-kokoro-ink/60">Cupones activos:</span>
              {activePromotions.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => validatePromo(p.code)}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-kokoro-primary/45 bg-kokoro-surface px-3 py-1 text-[11px] font-semibold text-kokoro-wine hover:bg-kokoro-blush/50 transition cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-kokoro-primary" />
                  {p.code}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Buyer & Delivery Form + Summary */}
      <form
        onSubmit={handleSubmitOrder}
        className="lg:col-span-5 min-w-0 rounded-3xl sm:rounded-[2rem] border border-kokoro-soft bg-white p-5 sm:p-7 shadow-kokoro space-y-5"
      >
        <h2 className="font-display text-2xl font-bold text-kokoro-wine">Datos de Entrega y Confirmación</h2>

        {submitError && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Tu nombre completo *</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Ej: María José Paredes"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">WhatsApp / Teléfono *</label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="099 123 4567"
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Correo (opcional)</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Ciudad / Sector *</label>
              <select
                value={deliveryCity}
                onChange={(e) => setDeliveryCity(e.target.value)}
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              >
                <option value="Guayaquil">Guayaquil</option>
                <option value="Samborondón">Samborondón (La Puntilla / Vía Samborondón)</option>
                <option value="Vía a la Costa">Vía a la Costa</option>
                <option value="Daule / La Aurora">Daule / La Aurora</option>
                <option value="Durán">Durán</option>
                <option value="Retiro en taller">Retiro en taller (Guayaquil)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Ocasión</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">
              Dirección exacta de entrega y referencia *
            </label>
            <textarea
              rows={2}
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Urbanización, manzana, villa o calle principal y referencia..."
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Fecha de entrega *</label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Franja horaria</label>
              <select
                value={deliveryTimeSlot}
                onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
              >
                <option>Desayuno (07:30 - 09:30)</option>
                <option>Mañana (09:00 - 12:00)</option>
                <option>Tarde (14:00 - 17:00)</option>
                <option>Noche (17:30 - 20:00)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Forma de pago preferida</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
            >
              <option value="whatsapp_transferencia">Transferencia Bancaria / Deuna! (coordinar por WhatsApp)</option>
              <option value="link_tarjeta">Pago con Tarjeta (Link de pago por WhatsApp)</option>
              <option value="efectivo_entrega">Efectivo contra entrega</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Indicaciones adicionales</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Llamar al llegar, es una sorpresa..."
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm focus:border-kokoro-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Totals */}
        <div className="rounded-2xl bg-kokoro-surface/80 p-4 space-y-2 text-sm border border-kokoro-soft">
          <div className="flex justify-between text-kokoro-ink/75">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Descuento ({appliedPromo?.code})</span>
              <span>-${discount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-kokoro-ink/75">
            <span>Envío a domicilio</span>
            <span className={deliveryFee === 0 ? 'font-semibold text-emerald-700' : ''}>
              {deliveryFee === 0 ? 'GRATIS' : `$${deliveryFee.toFixed(2)}`}
            </span>
          </div>
          <div className="rose-gold-divider my-2" />
          <div className="flex justify-between items-baseline">
            <span className="font-semibold text-kokoro-wine">Total a pagar</span>
            <span className="font-display text-3xl font-bold text-kokoro-wine">${total.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-kokoro-primary flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold shadow-lg disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Registrando pedido...
            </>
          ) : (
            <>
              <MessageCircle className="h-4 w-4" />
              Confirmar Pedido y Enviar por WhatsApp
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-kokoro-ink/60">
          Tu pedido se registra automáticamente en nuestro sistema y luego se abre WhatsApp con todo el detalle listo.
        </p>
      </form>
    </div>
  );
}
