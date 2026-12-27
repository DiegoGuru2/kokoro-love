import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Sparkles, ShoppingBag, Heart, Check } from 'lucide-react';
import type { CategoryItem, ProductWithDetails } from '../lib/store';
import { OCCASIONS } from '../lib/defaults';
import { addToCart } from '../lib/cartStore';

interface Props {
  products: ProductWithDetails[];
  categories: CategoryItem[];
  initialCategory?: string;
  initialOccasion?: string;
  initialOnlyFeatured?: boolean;
}

export default function CatalogExplorer({
  products,
  categories,
  initialCategory = '',
  initialOccasion = '',
  initialOnlyFeatured = false,
}: Props) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedOccasion, setSelectedOccasion] = useState(initialOccasion);
  const [onlyBestsellers, setOnlyBestsellers] = useState(initialOnlyFeatured);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'bestseller'>('featured');
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory && p.categorySlug !== selectedCategory) return false;
      if (selectedOccasion && !p.occasions.includes(selectedOccasion)) return false;
      if (onlyBestsellers && !p.isBestseller && !p.isFeatured) return false;
      if (q) {
        const hay = `${p.name} ${p.shortDescription} ${p.categoryName} ${p.occasions.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === 'bestseller') {
      list = [...list].sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    }
    return list;
  }, [products, search, selectedCategory, selectedOccasion, onlyBestsellers, sortBy]);

  function handleQuickAdd(product: ProductWithDetails) {
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice: product.price,
      unitPriceModifier: 0,
      variantName: product.variants[0]?.name,
      quantity: 1,
    });
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 1600);
  }

  function clearFilters() {
    setSearch('');
    setSelectedCategory('');
    setSelectedOccasion('');
    setOnlyBestsellers(false);
    setSortBy('featured');
  }

  const hasFilters = Boolean(search || selectedCategory || selectedOccasion || onlyBestsellers);

  return (
    <div className="space-y-8">
      {/* Search & Filter Toolbar */}
      <div className="rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-kokoro-rosegold" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar rosas, caja de madera, chocolates, desayunos..."
              className="w-full rounded-full border border-kokoro-soft bg-kokoro-bg py-3 pl-11 pr-4 text-sm text-kokoro-ink placeholder:text-kokoro-ink/45 focus:border-kokoro-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOnlyBestsellers((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                onlyBestsellers
                  ? 'border-kokoro-wine bg-kokoro-wine text-white'
                  : 'border-kokoro-soft bg-kokoro-bg text-kokoro-wine hover:bg-kokoro-surface'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              Más vendidos
            </button>

            <div className="inline-flex items-center gap-2 rounded-full border border-kokoro-soft bg-kokoro-bg px-3.5 py-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-kokoro-rosegold" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Ordenar productos"
                className="bg-transparent text-xs font-semibold text-kokoro-wine focus:outline-none cursor-pointer"
              >
                <option value="featured">Destacados</option>
                <option value="bestseller">Más vendidos</option>
                <option value="price-asc">Precio: menor a mayor</option>
                <option value="price-desc">Precio: mayor a menor</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kokoro-ink/55 mr-1">
            Categorías:
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              selectedCategory === ''
                ? 'bg-kokoro-wine text-white shadow-sm'
                : 'bg-kokoro-surface text-kokoro-wine hover:bg-kokoro-blush/50'
            }`}
          >
            Todas ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-kokoro-wine text-white shadow-sm'
                  : 'bg-kokoro-surface text-kokoro-wine hover:bg-kokoro-blush/50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Occasion pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-kokoro-ink/55 mr-1">
            Ocasión:
          </span>
          <button
            type="button"
            onClick={() => setSelectedOccasion('')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
              selectedOccasion === ''
                ? 'border-kokoro-primary bg-kokoro-primary/10 text-kokoro-primary font-semibold'
                : 'border-kokoro-soft bg-white text-kokoro-ink/70 hover:border-kokoro-primary/50'
            }`}
          >
            Cualquier ocasión
          </button>
          {OCCASIONS.slice(0, 6).map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setSelectedOccasion(occ)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                selectedOccasion === occ
                  ? 'border-kokoro-primary bg-kokoro-primary/10 text-kokoro-primary font-semibold'
                  : 'border-kokoro-soft bg-white text-kokoro-ink/70 hover:border-kokoro-primary/50'
              }`}
            >
              {occ}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto text-xs font-semibold text-kokoro-primary underline hover:text-kokoro-wine cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-sm text-kokoro-ink/70">
        <p>
          Mostrando <strong className="text-kokoro-wine">{filtered.length}</strong> de {products.length} detalles disponibles
        </p>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-kokoro-soft bg-white p-12 text-center shadow-kokoro-sm">
          <Sparkles className="mx-auto h-10 w-10 text-kokoro-rosegold mb-3" />
          <h3 className="font-display text-2xl font-bold text-kokoro-wine">
            No encontramos regalos con esos filtros
          </h3>
          <p className="mt-2 text-sm text-kokoro-ink/70">
            Prueba quitando algún filtro o escríbenos por WhatsApp para diseñar un regalo 100% a tu medida.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-kokoro-primary mt-5 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const outOfStock = product.stockQuantity <= 0 && !product.allowBackorder;
            const discountPct =
              product.compareAtPrice && product.compareAtPrice > product.price
                ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
                : null;
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm transition duration-300 hover:-translate-y-1 hover:shadow-kokoro"
              >
                <a href={`/producto/${product.slug}`} className="relative aspect-square overflow-hidden bg-kokoro-surface">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                    {product.isBestseller && (
                      <span className="rounded-full bg-kokoro-wine/90 px-3 py-1 text-[11px] font-semibold text-white">
                        Más vendido
                      </span>
                    )}
                    {discountPct && (
                      <span className="rounded-full bg-kokoro-primary px-2.5 py-1 text-[11px] font-semibold text-white">
                        -{discountPct}%
                      </span>
                    )}
                    {outOfStock && (
                      <span className="rounded-full bg-neutral-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                        Agotado
                      </span>
                    )}
                  </div>
                  {product.customizable && (
                    <span className="absolute bottom-3 right-3 rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold text-kokoro-wine shadow-sm">
                      ✦ Personalizable
                    </span>
                  )}
                </a>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-kokoro-rosegold">
                      {product.categoryName}
                    </span>
                    {product.stockQuantity > 0 && product.stockQuantity <= product.lowStockThreshold && (
                      <span className="text-[11px] font-semibold text-amber-700">
                        ¡Últimas {product.stockQuantity} uds!
                      </span>
                    )}
                  </div>

                  <a href={`/producto/${product.slug}`} className="mt-1">
                    <h3 className="font-display text-xl font-bold text-kokoro-wine group-hover:text-kokoro-primary transition leading-snug">
                      {product.name}
                    </h3>
                  </a>

                  <p className="mt-1.5 text-xs text-kokoro-ink/70 line-clamp-2 flex-1">
                    {product.shortDescription}
                  </p>

                  {product.occasions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {product.occasions.slice(0, 3).map((occ) => (
                        <span
                          key={occ}
                          className="rounded-full bg-kokoro-surface px-2.5 py-0.5 text-[10px] font-medium text-kokoro-wine/80"
                        >
                          {occ}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-kokoro-soft pt-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-2xl font-bold text-kokoro-wine">
                        ${product.price.toFixed(2)}
                      </span>
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="text-xs text-kokoro-ink/45 line-through">
                          ${product.compareAtPrice.toFixed(2)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleQuickAdd(product)}
                        title="Agregar rápido al carrito"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-kokoro-soft bg-kokoro-surface text-kokoro-wine transition hover:bg-kokoro-blush/50 disabled:opacity-40 cursor-pointer"
                      >
                        {justAddedId === product.id ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <ShoppingBag className="h-4 w-4" />
                        )}
                      </button>
                      <a
                        href={`/producto/${product.slug}`}
                        className="btn-kokoro-primary rounded-full px-4 py-2 text-xs font-semibold"
                      >
                        Personalizar
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
