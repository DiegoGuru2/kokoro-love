import { useEffect, useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Sparkles, ArrowRight, Gift } from 'lucide-react';
import {
  type CartItem,
  closeCartDrawer,
  getCartSubtotal,
  readCart,
  removeFromCart,
  subscribeCart,
  subscribeCartDrawer,
  updateCartQuantity,
} from '../lib/cartStore';

interface Props {
  freeDeliveryThreshold: number;
}

export default function CartDrawer({ freeDeliveryThreshold }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(readCart());
    const unsubCart = subscribeCart(setItems);
    const unsubDrawer = subscribeCartDrawer(setOpen);
    return () => {
      unsubCart();
      unsubDrawer();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCartDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const subtotal = getCartSubtotal(items);
  const remainingForFree = Math.max(0, freeDeliveryThreshold - subtotal);
  const progress = Math.min(100, (subtotal / Math.max(1, freeDeliveryThreshold)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrito de compras">
      <div
        className="fixed inset-0 bg-[#2d0c15]/45 backdrop-blur-xs transition-opacity"
        onClick={closeCartDrawer}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-kokoro-bg shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-kokoro-soft px-6 py-4 bg-white/80">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: 'var(--kokoro-wine)' }}
            >
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-kokoro-wine leading-none">
                Tu Bolsa Kokoro
              </h2>
              <p className="text-xs text-kokoro-ink/65 mt-0.5">
                {items.reduce((s, i) => s + i.quantity, 0)} detalle(s) seleccionados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Cerrar carrito"
            className="rounded-full p-2 text-kokoro-ink/70 hover:bg-kokoro-surface hover:text-kokoro-wine transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="bg-kokoro-surface/90 px-6 py-3 border-b border-kokoro-soft">
            <div className="flex items-center justify-between text-xs font-medium text-kokoro-wine mb-1.5">
              {remainingForFree > 0 ? (
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-kokoro-primary" />
                  Agrega <strong>${remainingForFree.toFixed(2)}</strong> para envío GRATIS en Guayaquil
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <Gift className="h-3.5 w-3.5" />
                  ¡Felicidades! Tienes envío GRATIS incluido
                </span>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, var(--kokoro-rosegold), var(--kokoro-primary))',
                }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-kokoro-surface text-kokoro-primary">
                <Gift className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-kokoro-wine">
                Tu bolsa está esperando un detalle
              </h3>
              <p className="mt-2 max-w-xs text-sm text-kokoro-ink/70">
                Explora nuestras rosas, cajas de madera grabadas y chocolates artesanales personalizables.
              </p>
              <a
                href="/catalogo"
                onClick={closeCartDrawer}
                className="btn-kokoro-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                Ver Catálogo
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 rounded-2xl border border-kokoro-soft bg-white p-3.5 shadow-kokoro-sm"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover bg-kokoro-surface"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={`/producto/${item.slug}`}
                      onClick={closeCartDrawer}
                      className="font-display text-base font-bold text-kokoro-wine hover:text-kokoro-primary leading-snug line-clamp-2"
                    >
                      {item.name}
                    </a>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label="Eliminar producto"
                      className="text-kokoro-ink/40 hover:text-rose-600 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item.variantName && (
                    <p className="mt-0.5 text-xs font-medium text-kokoro-rosegold">{item.variantName}</p>
                  )}

                  {item.customization && (
                    <div className="mt-1.5 space-y-0.5 rounded-lg bg-kokoro-surface/80 px-2.5 py-1.5 text-[11px] text-kokoro-ink/80">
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
                      {item.customization.cardMessage && (
                        <p className="italic line-clamp-2">“{item.customization.cardMessage}”</p>
                      )}
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-kokoro-soft bg-kokoro-bg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="p-1.5 text-kokoro-wine hover:bg-kokoro-surface rounded-l-full cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="p-1.5 text-kokoro-wine hover:bg-kokoro-surface rounded-r-full cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-kokoro-wine">
                      ${(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-kokoro-soft bg-white p-6 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-kokoro-ink/70">Subtotal estimado</span>
              <span className="font-display text-2xl font-bold text-kokoro-wine">
                ${subtotal.toFixed(2)}
              </span>
            </div>
            <p className="text-[11px] text-kokoro-ink/60">
              Podrás aplicar cupones de descuento y confirmar tu entrega por WhatsApp en el siguiente paso.
            </p>
            <a
              href="/carrito"
              onClick={closeCartDrawer}
              className="btn-kokoro-primary flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold"
            >
              Finalizar Pedido y Personalización
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        )}
      </aside>
    </div>
  );
}
