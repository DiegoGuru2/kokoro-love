import { useState } from 'react';
import { Plus, Trash2, Pencil, AlertTriangle, Tag, Users, Shield, Boxes, Layers } from 'lucide-react';
import type { CategoryItem, MediaAssetItem, ProductWithDetails, PromotionItem } from '../../lib/store';

interface CustomerRow {
  id: number;
  fullName: string;
  email: string | null;
  phone: string;
  city: string;
  address: string | null;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
}

interface AuditRow {
  id: number;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  detailsJson: string | null;
  createdAt: string;
}

/* ==================== CATEGORIES TAB ==================== */
export function AdminCategoriesTab({
  categories,
  mediaAssets,
  onRefresh,
  onNotify,
}: {
  categories: CategoryItem[];
  mediaAssets: MediaAssetItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/cat-flores.jpg');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);

  function startEdit(c: CategoryItem) {
    setEditingId(c.id);
    setName(c.name);
    setDescription(c.description);
    setImageUrl(c.imageUrl);
    setDisplayOrder(String(c.displayOrder));
    setIsActive(c.isActive);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('/images/cat-combos.jpg');
    setDisplayOrder(String(categories.length + 1));
    setIsActive(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const url = editingId ? `/api/categories/${editingId}` : '/api/categories';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description,
        imageUrl,
        displayOrder: Number(displayOrder),
        isActive,
      }),
    });
    if (res.ok) {
      resetForm();
      await onRefresh();
      onNotify(editingId ? 'Categoría actualizada.' : 'Categoría creada.');
    } else {
      const d = await res.json();
      onNotify(d.error || 'Error guardando categoría.', 'err');
    }
  }

  async function handleDelete(c: CategoryItem) {
    if (!window.confirm(`¿Eliminar categoría "${c.name}"?`)) return;
    const res = await fetch(`/api/categories/${c.id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify('Categoría eliminada.');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      <form
        onSubmit={handleSubmit}
        className="min-w-0 lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Layers className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">
            {editingId ? 'Editar Categoría' : 'Nueva Categoría'}
          </h3>
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Arreglos con Globos"
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Descripción</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Imagen (del Almacén)</label>
          <select
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          >
            {mediaAssets.map((m) => (
              <option key={m.id} value={m.url}>
                [{m.folder}] {m.title}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Orden</label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-kokoro-wine pt-5 cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Activa
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="btn-kokoro-primary flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Actualizar' : 'Crear Categoría'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn-kokoro-outline rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="min-w-0 lg:col-span-7 grid gap-4 sm:grid-cols-2">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex gap-3.5 rounded-3xl border border-kokoro-soft bg-white p-4 shadow-kokoro-sm"
          >
            <img src={cat.imageUrl} alt={cat.name} className="h-20 w-20 rounded-2xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-lg font-bold text-kokoro-wine leading-tight">{cat.name}</h4>
                  <p className="text-[11px] text-kokoro-rosegold">
                    {cat.productCount} producto(s) · Orden #{cat.displayOrder}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="rounded-lg border border-kokoro-soft p-1.5 text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-kokoro-ink/70 line-clamp-2">{cat.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== INVENTORY TAB ==================== */
export function AdminInventoryTab({
  products,
  onRefresh,
  onNotify,
}: {
  products: ProductWithDetails[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}) {
  async function adjustStock(productId: number, newQty: number) {
    const safeQty = Math.max(0, newQty);
    const res = await fetch(`/api/inventory/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockQuantity: safeQty }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Stock actualizado a ${safeQty} unidades.`);
    } else {
      onNotify('Error actualizando inventario.', 'err');
    }
  }

  return (
    <div className="overflow-x-auto rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm">
      <div className="flex items-center gap-2 border-b border-kokoro-soft px-6 py-4 text-kokoro-wine">
        <Boxes className="h-5 w-5 text-kokoro-primary" />
        <h3 className="font-display text-2xl font-bold">Control de Existencias y Materiales</h3>
      </div>
      <table className="w-full min-w-[660px] text-left text-sm">
        <thead className="border-b border-kokoro-soft bg-kokoro-surface/70 text-[11px] font-bold uppercase tracking-wider text-kokoro-wine">
          <tr>
            <th className="px-5 py-3.5">Producto</th>
            <th className="px-4 py-3.5">Materiales</th>
            <th className="px-4 py-3.5">Alerta Mín.</th>
            <th className="px-4 py-3.5">Stock Actual</th>
            <th className="px-5 py-3.5 text-right">Ajuste Rápido</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-kokoro-soft">
          {products.map((p) => {
            const isLow = p.stockQuantity <= p.lowStockThreshold;
            return (
              <tr key={p.id} className={isLow ? 'bg-amber-50/45' : ''}>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <img src={p.imageUrl} alt={p.name} className="h-10 w-10 rounded-xl object-cover" />
                    <div>
                      <p className="font-semibold text-kokoro-wine">{p.name}</p>
                      <p className="text-[11px] text-kokoro-ink/55">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-kokoro-ink/70 max-w-xs truncate">
                  {p.materialsNotes || 'Estándar boutique'}
                </td>
                <td className="px-4 py-3.5 text-xs text-kokoro-ink/70">{p.lowStockThreshold} uds</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                      isLow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isLow && <AlertTriangle className="h-3.5 w-3.5" />}
                    {p.stockQuantity} uds
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStock(p.id, p.stockQuantity - 1)}
                      className="rounded-lg border border-kokoro-soft bg-white px-2.5 py-1 text-xs font-bold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(p.id, p.stockQuantity + 1)}
                      className="rounded-lg border border-kokoro-soft bg-white px-2.5 py-1 text-xs font-bold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(p.id, p.stockQuantity + 10)}
                      className="rounded-lg bg-kokoro-wine px-2.5 py-1 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                    >
                      +10
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ==================== PROMOTIONS TAB ==================== */
export function AdminPromotionsTab({
  promotions,
  onRefresh,
  onNotify,
}: {
  promotions: PromotionItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('25');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        title,
        description,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        isActive: true,
      }),
    });
    if (res.ok) {
      setCode('');
      setTitle('');
      setDescription('');
      await onRefresh();
      onNotify('Cupón promocional creado en TiDB.');
    } else {
      const d = await res.json();
      onNotify(d.error || 'Error creando cupón.', 'err');
    }
  }

  async function togglePromo(p: PromotionItem) {
    const res = await fetch(`/api/promotions/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: p.code,
        title: p.title,
        description: p.description,
        discountType: p.discountType,
        discountValue: p.discountValue,
        minOrderAmount: p.minOrderAmount,
        usageLimit: p.usageLimit,
        isActive: !p.isActive,
      }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Cupón ${p.code} ${!p.isActive ? 'activado' : 'pausado'}.`);
    }
  }

  async function deletePromo(p: PromotionItem) {
    if (!window.confirm(`¿Eliminar cupón ${p.code}?`)) return;
    const res = await fetch(`/api/promotions/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify(`Cupón ${p.code} eliminado.`);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      <form
        onSubmit={handleCreate}
        className="min-w-0 lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Tag className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">Crear Cupón / Descuento</h3>
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Código *</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SANVALENTIN15"
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm uppercase font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Título visible *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="15% OFF Especial San Valentín"
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Tipo</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3 py-2.5 text-sm"
            >
              <option value="percentage">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Valor *</label>
            <input
              type="number"
              step="0.01"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Compra mínima (USD)</label>
          <input
            type="number"
            step="1"
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(e.target.value)}
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1">Descripción</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="btn-kokoro-primary w-full rounded-full py-2.5 text-xs font-semibold cursor-pointer"
        >
          Guardar Promoción
        </button>
      </form>

      <div className="min-w-0 lg:col-span-7 space-y-3">
        {promotions.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-kokoro-soft bg-white p-5 shadow-kokoro-sm"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-kokoro-wine px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {p.code}
                </span>
                <span className="text-xs font-bold text-kokoro-primary">
                  {p.discountType === 'percentage' ? `${p.discountValue}% OFF` : `$${p.discountValue.toFixed(2)} OFF`}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {p.isActive ? 'Activo' : 'Pausado'}
                </span>
              </div>
              <p className="mt-1.5 font-semibold text-kokoro-wine">{p.title}</p>
              <p className="text-xs text-kokoro-ink/65">
                Mínimo ${p.minOrderAmount.toFixed(2)} · Usado {p.usageCount} veces
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => togglePromo(p)}
                className="rounded-full border border-kokoro-soft px-3.5 py-1.5 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
              >
                {p.isActive ? 'Pausar' : 'Activar'}
              </button>
              <button
                type="button"
                onClick={() => deletePromo(p)}
                className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== CUSTOMERS TAB ==================== */
export function AdminCustomersTab({ customers }: { customers: CustomerRow[] }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm">
      <div className="flex items-center gap-2 border-b border-kokoro-soft px-6 py-4 text-kokoro-wine">
        <Users className="h-5 w-5 text-kokoro-primary" />
        <h3 className="font-display text-2xl font-bold">Directorio de Clientes ({customers.length})</h3>
      </div>
      <table className="w-full min-w-[660px] text-left text-sm">
        <thead className="border-b border-kokoro-soft bg-kokoro-surface/70 text-[11px] font-bold uppercase tracking-wider text-kokoro-wine">
          <tr>
            <th className="px-5 py-3.5">Cliente</th>
            <th className="px-4 py-3.5">Contacto</th>
            <th className="px-4 py-3.5">Sector / Ciudad</th>
            <th className="px-4 py-3.5">Pedidos</th>
            <th className="px-5 py-3.5 text-right">Total Comprado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-kokoro-soft">
          {customers.map((c) => (
            <tr key={c.id}>
              <td className="px-5 py-3.5 font-semibold text-kokoro-wine">{c.fullName}</td>
              <td className="px-4 py-3.5 text-xs text-kokoro-ink/75">
                <p>{c.phone}</p>
                {c.email && <p className="text-kokoro-ink/50">{c.email}</p>}
              </td>
              <td className="px-4 py-3.5 text-xs text-kokoro-ink/75">
                <p className="font-medium">{c.city}</p>
                {c.address && <p className="text-kokoro-ink/55 max-w-xs truncate">{c.address}</p>}
              </td>
              <td className="px-4 py-3.5 font-semibold text-kokoro-wine">{c.totalOrders}</td>
              <td className="px-5 py-3.5 text-right font-display text-lg font-bold text-kokoro-wine">
                ${c.totalSpent.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ==================== AUDIT TAB ==================== */
export function AdminAuditTab({ logs }: { logs: AuditRow[] }) {
  return (
    <div className="rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm overflow-hidden">
      <div className="flex items-center gap-2 border-b border-kokoro-soft px-6 py-4 text-kokoro-wine">
        <Shield className="h-5 w-5 text-kokoro-primary" />
        <h3 className="font-display text-2xl font-bold">Registro de Auditoría Administrativa</h3>
      </div>
      <div className="divide-y divide-kokoro-soft">
        {logs.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 text-xs">
            <div>
              <span className="rounded-md bg-kokoro-surface px-2 py-0.5 font-mono font-bold text-kokoro-wine">
                {l.action}
              </span>
              <span className="ml-2 font-semibold text-kokoro-ink">{l.userName || 'Admin'}</span>
              <span className="ml-2 text-kokoro-ink/60">
                sobre {l.entityType} #{l.entityId || '-'}
              </span>
            </div>
            <span className="text-kokoro-ink/50">{new Date(l.createdAt).toLocaleString('es-EC')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
