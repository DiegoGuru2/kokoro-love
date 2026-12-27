import { useState } from 'react';
import { MessageCircle, Calendar, MapPin, Gift, Trash2 } from 'lucide-react';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../lib/defaults';

export interface AdminOrder {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryDate: string | null;
  deliveryTimeSlot: string | null;
  occasion: string | null;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: number;
    productName: string;
    productImage: string | null;
    variantName: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    customization: {
      recipientName: string | null;
      cardMessage: string | null;
      ribbonColor: string | null;
      presentationType: string | null;
      deliveryDate: string | null;
      extraNotes: string | null;
    } | null;
  }>;
}

interface Props {
  orders: AdminOrder[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

export default function AdminOrdersTab({ orders, onRefresh, onNotify }: Props) {
  const [statusFilter, setStatusFilter] = useState('todos');

  const filtered = statusFilter === 'todos' ? orders : orders.filter((o) => o.status === statusFilter);

  async function updateOrder(id: number, patch: { status?: string; paymentStatus?: string }) {
    const res = await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await onRefresh();
      onNotify('Estado del pedido actualizado en TiDB.');
    } else {
      onNotify('No se pudo actualizar el pedido.', 'err');
    }
  }

  async function deleteOrder(order: AdminOrder) {
    if (!window.confirm(`¿Eliminar el pedido ${order.orderCode}?`)) return;
    const res = await fetch(`/api/orders/${order.id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify(`Pedido ${order.orderCode} eliminado.`);
    }
  }

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap">
        <button
          type="button"
          onClick={() => setStatusFilter('todos')}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
            statusFilter === 'todos' ? 'bg-kokoro-wine text-white' : 'bg-white border border-kokoro-soft text-kokoro-wine'
          }`}
        >
          Todos ({orders.length})
        </button>
        {ORDER_STATUSES.map((st) => (
          <button
            key={st.value}
            type="button"
            onClick={() => setStatusFilter(st.value)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              statusFilter === st.value
                ? 'bg-kokoro-wine text-white'
                : 'bg-white border border-kokoro-soft text-kokoro-wine'
            }`}
          >
            {st.label} ({orders.filter((o) => o.status === st.value).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-kokoro-soft bg-white p-10 text-center text-sm text-kokoro-ink/65">
          No hay pedidos en este estado todavía.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const stMeta = ORDER_STATUSES.find((s) => s.value === order.status) || ORDER_STATUSES[0];
            const cleanWa = order.customerPhone.replace(/\D/g, '');
            return (
              <div
                key={order.id}
                className="rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-kokoro-soft pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-kokoro-wine">{order.orderCode}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stMeta.color}`}>
                        {stMeta.label}
                      </span>
                      {order.occasion && (
                        <span className="rounded-full bg-kokoro-surface px-2.5 py-0.5 text-[11px] font-medium text-kokoro-wine">
                          {order.occasion}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-kokoro-ink">
                      {order.customerName} · <span className="text-kokoro-ink/65 font-normal">{order.customerPhone}</span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-kokoro-ink/65">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-kokoro-primary" />
                        {order.deliveryCity} — {order.deliveryAddress}
                      </span>
                      {order.deliveryDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-kokoro-primary" />
                          {order.deliveryDate} ({order.deliveryTimeSlot || 'Por coordinar'})
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
                    <select
                      value={order.status}
                      onChange={(e) => updateOrder(order.id, { status: e.target.value })}
                      className="w-full sm:w-auto rounded-xl border border-kokoro-soft bg-kokoro-bg px-3 py-2 text-xs font-semibold text-kokoro-wine"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          Estado: {s.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={order.paymentStatus}
                      onChange={(e) => updateOrder(order.id, { paymentStatus: e.target.value })}
                      className="w-full sm:w-auto rounded-xl border border-kokoro-soft bg-kokoro-bg px-3 py-2 text-xs font-semibold text-kokoro-wine"
                    >
                      {PAYMENT_STATUSES.map((p) => (
                        <option key={p.value} value={p.value}>
                          Pago: {p.label}
                        </option>
                      ))}
                    </select>

                    <a
                      href={`https://wa.me/${cleanWa.startsWith('593') ? cleanWa : `593${cleanWa.replace(/^0/, '')}`}?text=${encodeURIComponent(`¡Hola ${order.customerName}! Te saludamos de Kokoro Love respecto a tu pedido ${order.orderCode}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => deleteOrder(order)}
                      className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 cursor-pointer"
                      title="Eliminar pedido"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Items + Personalizations */}
                <div className="grid gap-3 md:grid-cols-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-3 rounded-2xl border border-kokoro-soft bg-kokoro-bg/70 p-3"
                    >
                      {item.productImage && (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-14 w-14 rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-bold text-kokoro-wine">
                          {item.quantity}x {item.productName}
                        </p>
                        {item.variantName && <p className="text-kokoro-rosegold">{item.variantName}</p>}
                        <p className="font-semibold text-kokoro-ink mt-0.5">${item.totalPrice.toFixed(2)}</p>
                        {item.customization && (
                          <div className="mt-1.5 rounded-lg bg-white p-2 space-y-0.5 text-[11px] border border-kokoro-soft">
                            <p className="font-semibold text-kokoro-primary inline-flex items-center gap-1">
                              <Gift className="h-3 w-3" /> Personalización:
                            </p>
                            {item.customization.recipientName && <p>Para: {item.customization.recipientName}</p>}
                            {item.customization.ribbonColor && <p>Lazo: {item.customization.ribbonColor}</p>}
                            {item.customization.cardMessage && (
                              <p className="italic">“{item.customization.cardMessage}”</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-kokoro-soft">
                  <span className="text-kokoro-ink/60">
                    Registrado el {new Date(order.createdAt).toLocaleString('es-EC')}
                    {order.promoCode ? ` · Cupón ${order.promoCode} (-$${order.discountAmount.toFixed(2)})` : ''}
                  </span>
                  <span className="font-display text-xl font-bold text-kokoro-wine">
                    Total: ${order.total.toFixed(2)} USD
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
