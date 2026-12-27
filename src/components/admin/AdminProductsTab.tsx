import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import type { CategoryItem, ProductWithDetails } from '../../lib/store';
import { MEDIA_LIBRARY, OCCASIONS } from '../../lib/defaults';

interface Props {
  products: ProductWithDetails[];
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  occasions: string[];
  customizable: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  stockQuantity: string;
  lowStockThreshold: string;
  materialsNotes: string;
  variants: Array<{ name: string; priceModifier: string; colorHex: string; stock: string }>;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  categoryId: '',
  price: '45.00',
  compareAtPrice: '',
  shortDescription: '',
  description: '',
  imageUrl: '/images/cat-combos.jpg',
  occasions: ['Cumpleaños', 'Aniversarios'],
  customizable: true,
  isFeatured: false,
  isBestseller: false,
  isActive: true,
  stockQuantity: '15',
  lowStockThreshold: '5',
  materialsNotes: '',
  variants: [{ name: 'Edición Estándar', priceModifier: '0', colorHex: '#6E162B', stock: '15' }],
};

export default function AdminProductsTab({ products, categories, onRefresh, onNotify }: Props) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showGallery, setShowGallery] = useState(false);

  const filtered = products.filter((p) => {
    if (catFilter && String(p.categoryId || '') !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${p.name} ${p.sku} ${p.categoryName}`.toLowerCase().includes(q);
    }
    return true;
  });

  function openNew() {
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0] ? String(categories[0].id) : '',
    });
    setShowGallery(false);
    setModalOpen(true);
  }

  function openEdit(p: ProductWithDetails) {
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId ? String(p.categoryId) : '',
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      shortDescription: p.shortDescription,
      description: p.description,
      imageUrl: p.imageUrl,
      occasions: p.occasions,
      customizable: p.customizable,
      isFeatured: p.isFeatured,
      isBestseller: p.isBestseller,
      isActive: p.isActive,
      stockQuantity: String(p.stockQuantity),
      lowStockThreshold: String(p.lowStockThreshold),
      materialsNotes: p.materialsNotes,
      variants:
        p.variants.length > 0
          ? p.variants.map((v) => ({
              name: v.name,
              priceModifier: String(v.priceModifier),
              colorHex: v.colorHex || '#6E162B',
              stock: String(v.stock),
            }))
          : [{ name: 'Edición Estándar', priceModifier: '0', colorHex: '#6E162B', stock: String(p.stockQuantity) }],
    });
    setShowGallery(false);
    setModalOpen(true);
  }

  function toggleOccasion(occ: string) {
    setForm((prev) => ({
      ...prev,
      occasions: prev.occasions.includes(occ)
        ? prev.occasions.filter((o) => o !== occ)
        : [...prev.occasions, occ],
    }));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setForm((prev) => ({ ...prev, imageUrl: compressed }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        name: form.name,
        sku: form.sku || undefined,
        shortDescription: form.shortDescription,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        imageUrl: form.imageUrl,
        occasions: form.occasions,
        customizable: form.customizable,
        isFeatured: form.isFeatured,
        isBestseller: form.isBestseller,
        isActive: form.isActive,
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold),
        materialsNotes: form.materialsNotes,
        variants: form.variants
          .filter((v) => v.name.trim())
          .map((v) => ({
            name: v.name.trim(),
            priceModifier: Number(v.priceModifier || 0),
            colorHex: v.colorHex || '#6E162B',
            stock: Number(v.stock || 0),
          })),
      };

      const url = form.id ? `/api/products/${form.id}` : '/api/products';
      const method = form.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Error guardando producto.', 'err');
        return;
      }

      setModalOpen(false);
      await onRefresh();
      onNotify(form.id ? 'Producto actualizado en TiDB.' : 'Nuevo producto creado en TiDB.');
    } catch {
      onNotify('Error de red guardando producto.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: ProductWithDetails) {
    if (!window.confirm(`¿Eliminar "${p.name}" del catálogo?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify(`Producto "${p.name}" eliminado.`);
    } else {
      onNotify('No se pudo eliminar el producto.', 'err');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-kokoro-rosegold" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o SKU..."
              className="w-full rounded-full border border-kokoro-soft bg-white py-2.5 pl-10 pr-4 text-sm focus:border-kokoro-primary focus:outline-none"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-full border border-kokoro-soft bg-white px-4 py-2.5 text-xs font-semibold text-kokoro-wine"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="btn-kokoro-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Product Table */}
      <div className="overflow-x-auto rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-kokoro-soft bg-kokoro-surface/70 text-[11px] font-bold uppercase tracking-wider text-kokoro-wine">
            <tr>
              <th className="px-5 py-3.5">Producto</th>
              <th className="px-4 py-3.5">Categoría</th>
              <th className="px-4 py-3.5">Precio</th>
              <th className="px-4 py-3.5">Stock</th>
              <th className="px-4 py-3.5">Estado</th>
              <th className="px-5 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-kokoro-soft">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-kokoro-bg/60 transition">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-12 w-12 rounded-xl object-cover bg-kokoro-surface shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-kokoro-wine">{p.name}</p>
                      <p className="text-[11px] text-kokoro-ink/55">
                        {p.sku} {p.isBestseller ? '· ★ Más vendido' : ''} {p.isFeatured ? '· Destacado' : ''}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-kokoro-ink/75">{p.categoryName}</td>
                <td className="px-4 py-3.5 font-semibold text-kokoro-wine">
                  ${p.price.toFixed(2)}
                  {p.compareAtPrice && (
                    <span className="ml-1.5 text-xs font-normal text-kokoro-ink/40 line-through">
                      ${p.compareAtPrice.toFixed(2)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.stockQuantity <= p.lowStockThreshold
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {p.stockQuantity} uds
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-500'
                    }`}
                  >
                    {p.isActive ? 'Activo' : 'Oculto'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-lg border border-kokoro-soft bg-white p-2 text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                      title="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-kokoro-soft pb-4 mb-5">
              <h3 className="font-display text-2xl font-bold text-kokoro-wine">
                {form.id ? 'Editar Producto' : 'Registrar Nuevo Producto'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-2 text-kokoro-ink/60 hover:bg-kokoro-surface cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre del producto *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Categoría</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">SKU (opcional)</label>
                  <input
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="KKR-FLR-010"
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Precio USD *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Precio anterior (tachado)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                    placeholder="Opcional"
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Stock disponible *</label>
                  <input
                    type="number"
                    required
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Alerta stock bajo</label>
                  <input
                    type="number"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Image URL + Gallery + Upload */}
              <div className="rounded-2xl border border-kokoro-soft bg-kokoro-surface/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-kokoro-wine">Fotografía del producto *</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGallery((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-kokoro-wine border border-kokoro-soft cursor-pointer"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Galería Kokoro
                    </button>
                    <label className="inline-flex items-center gap-1 rounded-full bg-kokoro-wine px-3 py-1 text-[11px] font-semibold text-white cursor-pointer">
                      Subir foto
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={form.imageUrl}
                    alt="Vista previa"
                    className="h-16 w-16 rounded-xl object-cover border border-kokoro-soft bg-white shrink-0"
                  />
                  <input
                    required
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="URL de Cloudinary o ruta /images/..."
                    className="w-full rounded-xl border border-kokoro-soft bg-white px-3 py-2 text-xs"
                  />
                </div>

                {showGallery && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
                    {MEDIA_LIBRARY.map((m) => (
                      <button
                        key={m.url}
                        type="button"
                        onClick={() => {
                          setForm({ ...form, imageUrl: m.url });
                          setShowGallery(false);
                        }}
                        className="overflow-hidden rounded-xl border border-kokoro-soft hover:ring-2 hover:ring-kokoro-primary cursor-pointer"
                        title={m.label}
                      >
                        <img src={m.url} alt={m.label} className="aspect-square w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-1">Descripción corta</label>
                <input
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-1">Descripción detallada</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-1">Materiales / Ingredientes</label>
                <input
                  value={form.materialsNotes}
                  onChange={(e) => setForm({ ...form, materialsNotes: e.target.value })}
                  className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Occasions */}
              <div>
                <label className="block text-xs font-semibold text-kokoro-wine mb-2">Ocasiones recomendadas</label>
                <div className="flex flex-wrap gap-2">
                  {OCCASIONS.map((occ) => {
                    const checked = form.occasions.includes(occ);
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => toggleOccasion(occ)}
                        className={`rounded-full px-3 py-1 text-xs font-medium border cursor-pointer ${
                          checked
                            ? 'border-kokoro-primary bg-kokoro-primary text-white'
                            : 'border-kokoro-soft bg-white text-kokoro-wine'
                        }`}
                      >
                        {occ}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Variants */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-kokoro-wine">Variaciones / Tamaños</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: [...form.variants, { name: '', priceModifier: '0', colorHex: '#C23B5A', stock: '10' }],
                      })
                    }
                    className="text-xs font-semibold text-kokoro-primary hover:underline cursor-pointer"
                  >
                    + Añadir variante
                  </button>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      placeholder="Nombre (ej. 24 Rosas)"
                      value={v.name}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="col-span-6 rounded-lg border border-kokoro-soft bg-kokoro-bg px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="+USD"
                      value={v.priceModifier}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], priceModifier: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="col-span-3 rounded-lg border border-kokoro-soft bg-kokoro-bg px-3 py-2 text-xs"
                    />
                    <input
                      type="color"
                      value={v.colorHex}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], colorHex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="col-span-2 h-8 w-full rounded-lg border border-kokoro-soft cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })}
                      className="col-span-1 text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      <X className="h-4 w-4 mx-auto" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-5 pt-2 text-xs font-semibold text-kokoro-wine">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.customizable}
                    onChange={(e) => setForm({ ...form, customizable: e.target.checked })}
                  />
                  Personalizable
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Destacado en Inicio
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestseller}
                    onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                  />
                  Etiqueta Más Vendido
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Visible en tienda
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-kokoro-soft pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-kokoro-outline rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-kokoro-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {form.id ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
