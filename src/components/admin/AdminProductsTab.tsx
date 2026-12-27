import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Image as ImageIcon,
  Loader2,
  DollarSign,
  Check,
  Upload,
} from 'lucide-react';
import type { CategoryItem, MediaAssetItem, ProductWithDetails } from '../../lib/store';
import { OCCASIONS } from '../../lib/defaults';
import { compressImageFile } from './AdminMediaTab';

interface Props {
  products: ProductWithDetails[];
  categories: CategoryItem[];
  mediaAssets: MediaAssetItem[];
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
  costPrice: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  galleryImages: string[];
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
  costPrice: '20.00',
  shortDescription: '',
  description: '',
  imageUrl: '/images/cat-combos.jpg',
  galleryImages: [],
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

export default function AdminProductsTab({ products, categories, mediaAssets, onRefresh, onNotify }: Props) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [quickPriceMode, setQuickPriceMode] = useState(false);
  const [priceDrafts, setPriceDrafts] = useState<
    Record<number, { price: string; compareAtPrice: string; costPrice: string; stockQuantity: string }>
  >({});
  const [savingInlineId, setSavingInlineId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [galleryPickerMode, setGalleryPickerMode] = useState<'none' | 'primary' | 'extra'>('none');

  const filtered = products.filter((p) => {
    if (catFilter && String(p.categoryId || '') !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${p.name} ${p.sku} ${p.categoryName}`.toLowerCase().includes(q);
    }
    return true;
  });

  function getDraft(p: ProductWithDetails) {
    return (
      priceDrafts[p.id] || {
        price: String(p.price),
        compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
        costPrice: p.costPrice != null ? String(p.costPrice) : '',
        stockQuantity: String(p.stockQuantity),
      }
    );
  }

  function setDraftField(
    p: ProductWithDetails,
    field: 'price' | 'compareAtPrice' | 'costPrice' | 'stockQuantity',
    val: string
  ) {
    const base = getDraft(p);
    setPriceDrafts((prev) => ({
      ...prev,
      [p.id]: { ...base, [field]: val },
    }));
  }

  async function saveInlinePrice(p: ProductWithDetails) {
    const draft = getDraft(p);
    setSavingInlineId(p.id);
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price: Number(draft.price),
          compareAtPrice: draft.compareAtPrice ? Number(draft.compareAtPrice) : null,
          costPrice: draft.costPrice !== '' ? Number(draft.costPrice) : null,
          stockQuantity: Number(draft.stockQuantity),
        }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify(`Precios y stock de "${p.name}" guardados en TiDB.`);
      } else {
        const d = await res.json();
        onNotify(d.error || 'Error guardando precio.', 'err');
      }
    } finally {
      setSavingInlineId(null);
    }
  }

  function openNew() {
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0] ? String(categories[0].id) : '',
    });
    setGalleryPickerMode('none');
    setModalOpen(true);
  }

  function openEdit(p: ProductWithDetails) {
    const extraGallery = p.images.map((im) => im.imageUrl).filter((u) => u && u !== p.imageUrl);
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId ? String(p.categoryId) : '',
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      costPrice: p.costPrice != null ? String(p.costPrice) : '',
      shortDescription: p.shortDescription,
      description: p.description,
      imageUrl: p.imageUrl,
      galleryImages: extraGallery,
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
    setGalleryPickerMode('none');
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

  async function handleVaultUpload(e: React.ChangeEvent<HTMLInputElement>, target: 'primary' | 'extra') {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const { dataUrl, width, height, mimeType } = await compressImageFile(file);
      const title = form.name.trim() || file.name.replace(/\.[^.]+$/, '') || 'Foto Producto';
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          folder: 'productos',
          dataBase64: dataUrl,
          mimeType,
          width,
          height,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.asset?.url) {
        onNotify(data.error || 'No se pudo subir la foto.', 'err');
        return;
      }
      if (target === 'primary') {
        setForm((prev) => ({ ...prev, imageUrl: data.asset.url }));
      } else {
        setForm((prev) => ({
          ...prev,
          galleryImages: [...prev.galleryImages, data.asset.url],
        }));
      }
      await onRefresh();
      onNotify('Foto subida al Almacén de Imágenes y asignada al producto.');
    } catch {
      onNotify('Error procesando la imagen.', 'err');
    } finally {
      setUploadingPhoto(false);
    }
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
        costPrice: form.costPrice !== '' ? Number(form.costPrice) : null,
        imageUrl: form.imageUrl,
        galleryImages: form.galleryImages,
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
          <div className="relative flex-1 min-w-[200px]">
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickPriceMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
              quickPriceMode
                ? 'border-kokoro-primary bg-kokoro-primary text-white'
                : 'border-kokoro-soft bg-white text-kokoro-wine hover:bg-kokoro-surface'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            {quickPriceMode ? 'Editando Precios Rápidos' : 'Edición Rápida de Precios'}
          </button>

          <button
            type="button"
            onClick={openNew}
            className="btn-kokoro-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo Producto
          </button>
        </div>
      </div>

      {/* Mobile Native Card List (< 768px) */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => {
          const draft = getDraft(p);
          const saleVal = quickPriceMode ? Number(draft.price || 0) : p.price;
          const costVal = quickPriceMode ? (draft.costPrice !== '' ? Number(draft.costPrice) : null) : p.costPrice;
          const marginPct =
            costVal != null && saleVal > 0 ? Math.round(((saleVal - costVal) / saleVal) * 100) : null;
          return (
            <div
              key={p.id}
              className="rounded-3xl border border-kokoro-soft bg-white p-4 shadow-kokoro-sm space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-16 w-16 rounded-2xl object-cover bg-kokoro-surface shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-kokoro-rosegold truncate">
                    {p.categoryName} · {p.sku}
                  </p>
                  <h4 className="font-display text-lg font-bold text-kokoro-wine leading-snug">{p.name}</h4>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-kokoro-wine">${p.price.toFixed(2)}</span>
                    {p.compareAtPrice && (
                      <span className="text-kokoro-ink/45 line-through">${p.compareAtPrice.toFixed(2)}</span>
                    )}
                    {marginPct !== null && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        +{marginPct}%
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.stockQuantity <= p.lowStockThreshold
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {p.stockQuantity} uds
                    </span>
                  </div>
                </div>
              </div>

              {quickPriceMode && (
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-kokoro-surface/70 p-3 border border-kokoro-soft">
                  <div>
                    <label className="block text-[10px] font-bold text-kokoro-wine mb-1">Venta ($)</label>
                    <input
                      type="number"
                      step="0.50"
                      value={draft.price}
                      onChange={(e) => setDraftField(p, 'price', e.target.value)}
                      className="w-full rounded-lg border border-kokoro-primary/50 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-kokoro-wine mb-1">Antes ($)</label>
                    <input
                      type="number"
                      step="0.50"
                      placeholder="—"
                      value={draft.compareAtPrice}
                      onChange={(e) => setDraftField(p, 'compareAtPrice', e.target.value)}
                      className="w-full rounded-lg border border-kokoro-soft bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-kokoro-wine mb-1">Costo ($)</label>
                    <input
                      type="number"
                      step="0.50"
                      placeholder="—"
                      value={draft.costPrice}
                      onChange={(e) => setDraftField(p, 'costPrice', e.target.value)}
                      className="w-full rounded-lg border border-kokoro-soft bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-kokoro-wine mb-1">Stock</label>
                    <input
                      type="number"
                      value={draft.stockQuantity}
                      onChange={(e) => setDraftField(p, 'stockQuantity', e.target.value)}
                      className="w-full rounded-lg border border-kokoro-soft bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-kokoro-soft">
                {quickPriceMode && (
                  <button
                    type="button"
                    disabled={savingInlineId === p.id}
                    onClick={() => saveInlinePrice(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Guardar Precio
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2 text-xs font-semibold text-kokoro-wine"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700"
                  title="Eliminar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Product Table (>= 768px) */}
      <div className="hidden md:block overflow-x-auto rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-kokoro-soft bg-kokoro-surface/70 text-[11px] font-bold uppercase tracking-wider text-kokoro-wine">
            <tr>
              <th className="px-5 py-3.5">Producto</th>
              <th className="px-3 py-3.5">Categoría</th>
              <th className="px-3 py-3.5">Precio Venta</th>
              <th className="px-3 py-3.5">Antes / Oferta</th>
              <th className="px-3 py-3.5">Costo & Margen</th>
              <th className="px-3 py-3.5">Stock</th>
              <th className="px-5 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-kokoro-soft">
            {filtered.map((p) => {
              const draft = getDraft(p);
              const saleVal = quickPriceMode ? Number(draft.price || 0) : p.price;
              const costVal = quickPriceMode ? (draft.costPrice !== '' ? Number(draft.costPrice) : null) : p.costPrice;
              const marginPct =
                costVal != null && saleVal > 0 ? Math.round(((saleVal - costVal) / saleVal) * 100) : null;

              return (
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
                          {p.sku} · {p.images.length} foto(s)
                          {!p.isActive ? ' · Oculto' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-xs text-kokoro-ink/75">{p.categoryName}</td>
                  <td className="px-3 py-3.5">
                    {quickPriceMode ? (
                      <input
                        type="number"
                        step="0.50"
                        value={draft.price}
                        onChange={(e) => setDraftField(p, 'price', e.target.value)}
                        className="w-24 rounded-lg border border-kokoro-primary/50 bg-kokoro-bg px-2.5 py-1.5 text-xs font-bold text-kokoro-wine"
                      />
                    ) : (
                      <span className="font-bold text-kokoro-wine">${p.price.toFixed(2)}</span>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    {quickPriceMode ? (
                      <input
                        type="number"
                        step="0.50"
                        placeholder="—"
                        value={draft.compareAtPrice}
                        onChange={(e) => setDraftField(p, 'compareAtPrice', e.target.value)}
                        className="w-24 rounded-lg border border-kokoro-soft bg-kokoro-bg px-2.5 py-1.5 text-xs"
                      />
                    ) : p.compareAtPrice ? (
                      <span className="text-xs text-kokoro-ink/45 line-through">${p.compareAtPrice.toFixed(2)}</span>
                    ) : (
                      <span className="text-xs text-kokoro-ink/35">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    {quickPriceMode ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.50"
                          placeholder="Costo"
                          value={draft.costPrice}
                          onChange={(e) => setDraftField(p, 'costPrice', e.target.value)}
                          className="w-20 rounded-lg border border-kokoro-soft bg-kokoro-bg px-2 py-1.5 text-xs"
                        />
                        {marginPct !== null && (
                          <span className="text-[11px] font-bold text-emerald-700">{marginPct}%</span>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs">
                        <span className="text-kokoro-ink/70">
                          {p.costPrice != null ? `$${p.costPrice.toFixed(2)}` : '—'}
                        </span>
                        {marginPct !== null && (
                          <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            +{marginPct}%
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    {quickPriceMode ? (
                      <input
                        type="number"
                        value={draft.stockQuantity}
                        onChange={(e) => setDraftField(p, 'stockQuantity', e.target.value)}
                        className="w-18 rounded-lg border border-kokoro-soft bg-kokoro-bg px-2 py-1.5 text-xs font-semibold"
                      />
                    ) : (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.stockQuantity <= p.lowStockThreshold
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {p.stockQuantity} uds
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {quickPriceMode && (
                        <button
                          type="button"
                          disabled={savingInlineId === p.id}
                          onClick={() => saveInlinePrice(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
                        >
                          {savingInlineId === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Guardar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-kokoro-soft bg-white p-2 text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                        title="Editar completo"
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
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-kokoro-soft pb-4 mb-5">
              <h3 className="font-display text-2xl font-bold text-kokoro-wine">
                {form.id ? 'Editar Producto, Precios e Imágenes' : 'Registrar Nuevo Producto'}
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
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre del producto *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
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
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Precio Venta USD *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Precio Anterior (tachado)</label>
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
                  <label className="block text-xs font-semibold text-kokoro-wine mb-1">Costo Interno USD</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.costPrice}
                    onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                    placeholder="Para calcular ganancia"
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

              {/* Primary + Gallery Photos connected to Media Vault */}
              <div className="rounded-2xl border border-kokoro-soft bg-kokoro-surface/55 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-kokoro-wine">
                    Fotografía Principal y Galería (Almacén de Imágenes) *
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGalleryPickerMode(galleryPickerMode === 'primary' ? 'none' : 'primary')}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-kokoro-wine border border-kokoro-soft cursor-pointer"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Elegir del Almacén
                    </button>
                    <label className="inline-flex items-center gap-1 rounded-full bg-kokoro-wine px-3 py-1 text-[11px] font-semibold text-white cursor-pointer">
                      {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      Subir foto nueva
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPhoto}
                        onChange={(e) => handleVaultUpload(e, 'primary')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={form.imageUrl}
                    alt="Principal"
                    className="h-16 w-16 rounded-xl object-cover border border-kokoro-soft bg-white shrink-0"
                  />
                  <input
                    required
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="/api/media/... o URL de Cloudinary"
                    className="w-full rounded-xl border border-kokoro-soft bg-white px-3 py-2 text-xs"
                  />
                </div>

                {/* Extra Gallery Images */}
                <div className="pt-2 border-t border-kokoro-soft/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-kokoro-ink/75">
                      Fotos adicionales de galería ({form.galleryImages.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setGalleryPickerMode(galleryPickerMode === 'extra' ? 'none' : 'extra')}
                        className="text-[11px] font-semibold text-kokoro-primary hover:underline cursor-pointer"
                      >
                        + Agregar del Almacén
                      </button>
                      <label className="text-[11px] font-semibold text-kokoro-wine hover:underline cursor-pointer">
                        + Subir extra
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingPhoto}
                          onChange={(e) => handleVaultUpload(e, 'extra')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  {form.galleryImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.galleryImages.map((u, idx) => (
                        <div key={`${u}-${idx}`} className="relative h-14 w-14 overflow-hidden rounded-xl border border-kokoro-soft">
                          <img src={u} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                galleryImages: prev.galleryImages.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {galleryPickerMode !== 'none' && (
                  <div className="space-y-2 rounded-2xl bg-white p-3 border border-kokoro-soft">
                    <p className="text-[11px] font-bold text-kokoro-wine">
                      {galleryPickerMode === 'primary'
                        ? 'Haz clic para elegir la foto principal:'
                        : 'Haz clic para agregar una foto adicional a la galería:'}
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                      {mediaAssets.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (galleryPickerMode === 'primary') {
                              setForm((prev) => ({ ...prev, imageUrl: m.url }));
                              setGalleryPickerMode('none');
                            } else {
                              if (!form.galleryImages.includes(m.url) && m.url !== form.imageUrl) {
                                setForm((prev) => ({
                                  ...prev,
                                  galleryImages: [...prev.galleryImages, m.url],
                                }));
                              }
                            }
                          }}
                          className="overflow-hidden rounded-xl border border-kokoro-soft hover:ring-2 hover:ring-kokoro-primary cursor-pointer"
                          title={m.title}
                        >
                          <img src={m.url} alt={m.title} className="aspect-square w-full object-cover" />
                        </button>
                      ))}
                    </div>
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
