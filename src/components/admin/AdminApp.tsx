import { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  ShoppingCart,
  Users,
  Tag,
  Settings,
  Shield,
  LogOut,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  Clock,
  CheckCircle2,
  Menu,
  X,
  Image as ImageIcon,
  UserCog,
} from 'lucide-react';
import type { StoreSettings } from '../../lib/defaults';
import type {
  AdminUserItem,
  CategoryItem,
  MediaAssetItem,
  ProductWithDetails,
  PromotionItem,
  RoleItem,
  TableSummaryItem,
} from '../../lib/store';
import AdminProductsTab from './AdminProductsTab';
import AdminOrdersTab, { type AdminOrder } from './AdminOrdersTab';
import AdminSettingsTab from './AdminSettingsTab';
import AdminMediaTab from './AdminMediaTab';
import AdminUsersTab from './AdminUsersTab';
import {
  AdminAuditTab,
  AdminCategoriesTab,
  AdminCustomersTab,
  AdminInventoryTab,
  AdminPromotionsTab,
} from './AdminCatalogExtrasTab';

export interface AdminDashboardPayload {
  metrics: {
    salesToday: number;
    salesWeek: number;
    salesMonth: number;
    totalRevenue: number;
    totalOrders: number;
    pendingOrdersCount: number;
    totalProducts: number;
    activeProducts: number;
    lowStockCount: number;
    totalCustomers: number;
    activePromotions: number;
    totalMedia: number;
    totalUsers: number;
  };
  salesSeries: Array<{ label: string; total: number; count: number }>;
  topProducts: Array<{ name: string; image: string; units: number; revenue: number }>;
  lowStockProducts: ProductWithDetails[];
  orders: AdminOrder[];
  products: ProductWithDetails[];
  categories: CategoryItem[];
  customers: Array<{
    id: number;
    fullName: string;
    email: string | null;
    phone: string;
    city: string;
    address: string | null;
    totalOrders: number;
    totalSpent: number;
    createdAt: string;
  }>;
  promotions: PromotionItem[];
  mediaAssets: MediaAssetItem[];
  adminUsers: AdminUserItem[];
  roles: RoleItem[];
  tablesSummary: TableSummaryItem[];
  auditLogs: Array<{
    id: number;
    userName: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    detailsJson: string | null;
    createdAt: string;
  }>;
  settings: StoreSettings;
  user: { id: number; name: string; email: string; roleName: string };
}

type TabKey =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'media'
  | 'categories'
  | 'inventory'
  | 'customers'
  | 'promotions'
  | 'settings'
  | 'users'
  | 'audit';

export default function AdminApp({ initialData }: { initialData: AdminDashboardPayload }) {
  const [data, setData] = useState<AdminDashboardPayload>(initialData);
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [refreshing, setRefreshing] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  function notify(msg: string, type: 'ok' | 'err' = 'ok') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  async function refreshData() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/dashboard');
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      if (res.ok) {
        const fresh = (await res.json()) as AdminDashboardPayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  }

  const navItems: Array<{ key: TabKey; label: string; shortLabel: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { key: 'dashboard', label: 'Dashboard', shortLabel: 'Inicio', icon: LayoutDashboard },
    { key: 'orders', label: 'Pedidos', shortLabel: 'Pedidos', icon: ShoppingCart, badge: data.metrics.pendingOrdersCount },
    { key: 'products', label: 'Productos y Precios', shortLabel: 'Productos', icon: Package, badge: data.metrics.totalProducts },
    { key: 'media', label: 'Almacén Imágenes', shortLabel: 'Imágenes', icon: ImageIcon, badge: data.metrics.totalMedia },
    { key: 'categories', label: 'Categorías', shortLabel: 'Categorías', icon: Layers },
    { key: 'inventory', label: 'Inventario', shortLabel: 'Stock', icon: Boxes, badge: data.metrics.lowStockCount || undefined },
    { key: 'customers', label: 'Clientes', shortLabel: 'Clientes', icon: Users },
    { key: 'promotions', label: 'Promociones', shortLabel: 'Cupones', icon: Tag },
    { key: 'settings', label: 'Diseño y CMS', shortLabel: 'Diseño', icon: Settings },
    { key: 'users', label: 'Usuarios y BD', shortLabel: 'Usuarios', icon: UserCog, badge: data.metrics.totalUsers },
    { key: 'audit', label: 'Auditoría', shortLabel: 'Auditoría', icon: Shield },
  ];

  const maxDaySale = Math.max(10, ...data.salesSeries.map((s) => s.total));
  const cloudinaryConfigured = Boolean(
    data.settings.cloudinary_cloud_name?.trim() && data.settings.cloudinary_upload_preset?.trim()
  );

  return (
    <div className="min-h-screen w-full max-w-full bg-kokoro-bg text-kokoro-ink flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-68 shrink-0 flex-col border-r border-kokoro-soft bg-white px-4 py-6 sticky top-0 h-screen overflow-y-auto">
        <div className="flex items-center gap-3 px-2 mb-7">
          <img
            src={data.settings.logo_url}
            alt={data.settings.brand_name}
            className="h-11 w-11 rounded-full border border-kokoro-soft object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="font-display text-xl font-bold text-kokoro-wine truncate">{data.settings.brand_name}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-kokoro-rosegold truncate">
              Admin TiDB · 17 Tablas
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-kokoro-wine text-white shadow-sm'
                    : 'text-kokoro-ink/75 hover:bg-kokoro-surface hover:text-kokoro-wine'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-kokoro-surface text-kokoro-primary'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-6 space-y-2 border-t border-kokoro-soft pt-4">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-kokoro-soft py-2 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver Tienda Pública
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menú administrativo">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 flex h-dvh w-72 max-w-[85vw] flex-col bg-white p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-kokoro-soft">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={data.settings.logo_url}
                  alt={data.settings.brand_name}
                  className="h-9 w-9 rounded-full border border-kokoro-soft object-cover shrink-0"
                />
                <span className="font-display text-lg font-bold text-kokoro-wine truncate">
                  {data.settings.brand_name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Cerrar menú"
                className="rounded-full p-2 text-kokoro-ink/70 hover:bg-kokoro-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setTab(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active ? 'bg-kokoro-wine text-white' : 'text-kokoro-wine hover:bg-kokoro-surface'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-kokoro-surface text-kokoro-primary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-4 border-t border-kokoro-soft space-y-2">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-kokoro-soft py-2.5 text-xs font-semibold text-kokoro-wine"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ver Tienda Pública
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 py-2.5 text-xs font-semibold text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col w-full">
        <header className="sticky top-0 z-30 border-b border-kokoro-soft bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 sm:gap-4 px-3.5 sm:px-6 py-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Abrir menú administrativo"
                className="lg:hidden shrink-0 rounded-xl border border-kokoro-soft bg-kokoro-bg p-2 text-kokoro-wine active:scale-95 transition"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-2xl font-bold text-kokoro-wine leading-tight truncate">
                  {navItems.find((n) => n.key === tab)?.label}
                </h1>
                <p className="text-[11px] sm:text-xs text-kokoro-ink/60 truncate">
                  {data.user.email} · TiDB Cloud
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ver tienda pública"
                className="lg:hidden inline-flex items-center justify-center rounded-full border border-kokoro-soft bg-white p-2 text-kokoro-wine"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={refreshData}
                disabled={refreshing}
                aria-label="Sincronizar datos"
                className="inline-flex items-center gap-1.5 rounded-full border border-kokoro-soft bg-kokoro-bg px-3 sm:px-4 py-2 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sincronizar</span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Horizontal Quick-Tab Ribbon */}
          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-3.5 pb-2.5 no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-kokoro-wine text-white shadow-sm'
                      : 'border border-kokoro-soft bg-kokoro-bg text-kokoro-wine'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.shortLabel}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        active ? 'bg-white/25 text-white' : 'bg-white text-kokoro-primary'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        {/* Responsive Toast */}
        {toast && (
          <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50">
            <div
              className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-xl ${
                toast.type === 'err' ? 'bg-rose-700' : 'bg-kokoro-wine'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="leading-snug">{toast.msg}</span>
            </div>
          </div>
        )}

        <main className="flex-1 p-3.5 sm:p-6 lg:p-7 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6 min-w-0">
          {tab === 'dashboard' && (
            <div className="space-y-5 sm:space-y-6 min-w-0">
              {/* KPI Grid: 2x2 crisp on mobile, 4 columns on xl desktop */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {[
                  {
                    label: 'Ventas Hoy',
                    value: `$${data.metrics.salesToday.toFixed(2)}`,
                    sub: `Sem: $${data.metrics.salesWeek.toFixed(2)}`,
                    icon: DollarSign,
                  },
                  {
                    label: 'Ventas Mes',
                    value: `$${data.metrics.salesMonth.toFixed(2)}`,
                    sub: `Total: $${data.metrics.totalRevenue.toFixed(2)}`,
                    icon: TrendingUp,
                  },
                  {
                    label: 'Pedidos Activos',
                    value: String(data.metrics.pendingOrdersCount),
                    sub: `${data.metrics.totalOrders} totales`,
                    icon: Clock,
                  },
                  {
                    label: 'Stock Bajo',
                    value: String(data.metrics.lowStockCount),
                    sub: `${data.metrics.activeProducts} prod · ${data.metrics.totalMedia} fotos`,
                    icon: AlertTriangle,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="min-w-0 rounded-2xl sm:rounded-3xl border border-kokoro-soft bg-white p-3.5 sm:p-5 shadow-kokoro-sm flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-kokoro-rosegold leading-tight">
                          {kpi.label}
                        </span>
                        <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-kokoro-surface text-kokoro-primary">
                          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </div>
                      </div>
                      <p className="mt-2 sm:mt-3 font-display text-2xl sm:text-3xl font-bold text-kokoro-wine truncate">
                        {kpi.value}
                      </p>
                      <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-kokoro-ink/60 truncate">{kpi.sub}</p>
                    </div>
                  );
                })}
              </div>

              {/* Sales Chart + Top Products */}
              <div className="grid gap-5 lg:gap-6 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-7 rounded-3xl border border-kokoro-soft bg-white p-4 sm:p-6 shadow-kokoro-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-kokoro-wine">
                        Ventas últimos 7 días
                      </h2>
                      <p className="text-[11px] sm:text-xs text-kokoro-ink/60">
                        Pedidos registrados en TiDB Cloud (USD)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-semibold text-kokoro-primary hover:underline cursor-pointer shrink-0"
                    >
                      Ver pedidos →
                    </button>
                  </div>

                  {/* Fixed-baseline responsive bar chart (never collapses or overflows on 320px-1440px) */}
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end pt-2">
                    {data.salesSeries.map((day) => {
                      const heightPct = day.total > 0 ? Math.max(12, Math.round((day.total / maxDaySale) * 100)) : 5;
                      const [dayShort, dayNum] = day.label.split(' ');
                      return (
                        <div key={day.label} className="min-w-0 flex flex-col items-center gap-1.5">
                          <span className="text-[9px] sm:text-[11px] font-bold text-kokoro-wine truncate max-w-full">
                            {day.total > 0 ? `$${day.total.toFixed(0)}` : '$0'}
                          </span>
                          <div className="w-full max-w-8 sm:max-w-10 h-32 sm:h-40 rounded-t-xl bg-kokoro-surface flex items-end overflow-hidden">
                            <div
                              className="w-full rounded-t-xl transition-all duration-500"
                              style={{
                                height: `${heightPct}%`,
                                background:
                                  day.total > 0
                                    ? 'linear-gradient(180deg, var(--kokoro-primary), var(--kokoro-wine))'
                                    : '#EAD7D7',
                              }}
                              title={`${day.label}: $${day.total.toFixed(2)} (${day.count} pedidos)`}
                            />
                          </div>
                          <div className="text-center leading-tight">
                            <span className="block text-[10px] font-semibold text-kokoro-ink/70">{dayShort}</span>
                            {dayNum && <span className="block text-[9px] text-kokoro-ink/50">{dayNum}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="min-w-0 lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-4 sm:p-6 shadow-kokoro-sm space-y-4">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-kokoro-wine">
                    Productos más vendidos
                  </h2>
                  {data.topProducts.length === 0 ? (
                    <p className="text-xs text-kokoro-ink/60">Aún no hay ventas registradas.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.topProducts.map((tp) => (
                        <div key={tp.name} className="flex items-center gap-3 min-w-0">
                          <img
                            src={tp.image}
                            alt={tp.name}
                            className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-cover shrink-0 bg-kokoro-surface"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-kokoro-wine truncate">{tp.name}</p>
                            <p className="text-[11px] text-kokoro-ink/60">{tp.units} unidad(es)</p>
                          </div>
                          <span className="shrink-0 font-display text-base font-bold text-kokoro-primary">
                            ${tp.revenue.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Low Stock Alerts + Quick Actions */}
              <div className="grid gap-5 lg:gap-6 lg:grid-cols-2">
                <div className="min-w-0 rounded-3xl border border-kokoro-soft bg-white p-4 sm:p-6 shadow-kokoro-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-kokoro-wine truncate">
                      Alertas de Inventario
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('inventory')}
                      className="shrink-0 text-xs font-semibold text-kokoro-primary hover:underline cursor-pointer"
                    >
                      Gestionar →
                    </button>
                  </div>
                  {data.lowStockProducts.length === 0 ? (
                    <p className="text-xs text-emerald-700 font-medium">
                      ✓ Todo tu catálogo tiene existencias saludables.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {data.lowStockProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50/80 border border-amber-200 px-3.5 py-2.5 text-xs min-w-0"
                        >
                          <span className="font-semibold text-amber-900 truncate min-w-0">{p.name}</span>
                          <span className="shrink-0 font-bold text-amber-800 whitespace-nowrap">
                            {p.stockQuantity} uds
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="min-w-0 rounded-3xl border border-kokoro-soft bg-white p-4 sm:p-6 shadow-kokoro-sm space-y-3">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-kokoro-wine">Accesos Rápidos</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="btn-kokoro-primary rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer text-center"
                    >
                      + Productos y Precios
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('media')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer text-center"
                    >
                      Subir Fotos al Almacén
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer text-center"
                    >
                      Banner, Colores y WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('users')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer text-center"
                    >
                      Usuarios y 17 Tablas BD
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <AdminProductsTab
              products={data.products}
              categories={data.categories}
              mediaAssets={data.mediaAssets}
              onRefresh={refreshData}
              onNotify={notify}
            />
          )}

          {tab === 'media' && (
            <AdminMediaTab
              assets={data.mediaAssets}
              cloudinaryConfigured={cloudinaryConfigured}
              onRefresh={refreshData}
              onNotify={notify}
            />
          )}

          {tab === 'orders' && (
            <AdminOrdersTab orders={data.orders} onRefresh={refreshData} onNotify={notify} />
          )}

          {tab === 'categories' && (
            <AdminCategoriesTab
              categories={data.categories}
              mediaAssets={data.mediaAssets}
              onRefresh={refreshData}
              onNotify={notify}
            />
          )}

          {tab === 'inventory' && (
            <AdminInventoryTab products={data.products} onRefresh={refreshData} onNotify={notify} />
          )}

          {tab === 'customers' && <AdminCustomersTab customers={data.customers} />}

          {tab === 'promotions' && (
            <AdminPromotionsTab promotions={data.promotions} onRefresh={refreshData} onNotify={notify} />
          )}

          {tab === 'settings' && (
            <AdminSettingsTab
              initialSettings={data.settings}
              mediaAssets={data.mediaAssets}
              onRefresh={refreshData}
              onNotify={notify}
            />
          )}

          {tab === 'users' && (
            <AdminUsersTab
              users={data.adminUsers}
              roles={data.roles}
              tablesSummary={data.tablesSummary}
              currentUserId={data.user.id}
              onRefresh={refreshData}
              onNotify={notify}
            />
          )}

          {tab === 'audit' && <AdminAuditTab logs={data.auditLogs} />}
        </main>
      </div>
    </div>
  );
}
