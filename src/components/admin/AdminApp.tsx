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

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'orders', label: 'Pedidos', icon: ShoppingCart, badge: data.metrics.pendingOrdersCount },
    { key: 'products', label: 'Productos y Precios', icon: Package, badge: data.metrics.totalProducts },
    { key: 'media', label: 'Almacén Imágenes', icon: ImageIcon, badge: data.metrics.totalMedia },
    { key: 'categories', label: 'Categorías', icon: Layers },
    { key: 'inventory', label: 'Inventario', icon: Boxes, badge: data.metrics.lowStockCount || undefined },
    { key: 'customers', label: 'Clientes', icon: Users },
    { key: 'promotions', label: 'Promociones', icon: Tag },
    { key: 'settings', label: 'Diseño y CMS', icon: Settings },
    { key: 'users', label: 'Usuarios y BD', icon: UserCog, badge: data.metrics.totalUsers },
    { key: 'audit', label: 'Auditoría', icon: Shield },
  ];

  const maxDaySale = Math.max(10, ...data.salesSeries.map((s) => s.total));
  const cloudinaryConfigured = Boolean(
    data.settings.cloudinary_cloud_name?.trim() && data.settings.cloudinary_upload_preset?.trim()
  );

  return (
    <div className="min-h-screen bg-kokoro-bg text-kokoro-ink flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 shrink-0 flex-col border-r border-kokoro-soft bg-white px-4 py-6">
        <div className="flex items-center gap-3 px-2 mb-7">
          <img
            src={data.settings.logo_url}
            alt={data.settings.brand_name}
            className="h-11 w-11 rounded-full border border-kokoro-soft object-cover"
          />
          <div className="min-w-0">
            <p className="font-display text-xl font-bold text-kokoro-wine truncate">{data.settings.brand_name}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-kokoro-rosegold">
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
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 flex w-68 flex-col bg-white p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-display text-xl font-bold text-kokoro-wine">{data.settings.brand_name}</span>
              <button type="button" onClick={() => setMobileNavOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setTab(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      tab === item.key ? 'bg-kokoro-wine text-white' : 'text-kokoro-wine'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-rose-50 py-2.5 text-xs font-semibold text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-4 border-b border-kokoro-soft bg-white/92 px-4 sm:px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menú administrativo"
              className="lg:hidden shrink-0 rounded-xl border border-kokoro-soft p-2 text-kokoro-wine"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-kokoro-wine leading-none truncate">
                {navItems.find((n) => n.key === tab)?.label}
              </h1>
              <p className="text-[11px] sm:text-xs text-kokoro-ink/60 mt-0.5 truncate">
                {data.user.email} · TiDB Cloud
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={refreshing}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-kokoro-soft bg-kokoro-bg px-3.5 sm:px-4 py-2 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sincronizar</span>
          </button>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50">
            <div
              className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold text-white shadow-xl ${
                toast.type === 'err' ? 'bg-rose-700' : 'bg-kokoro-wine'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {toast.msg}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto space-y-6 min-w-0">
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Ventas Hoy',
                    value: `$${data.metrics.salesToday.toFixed(2)}`,
                    sub: `Semana: $${data.metrics.salesWeek.toFixed(2)}`,
                    icon: DollarSign,
                  },
                  {
                    label: 'Ventas del Mes',
                    value: `$${data.metrics.salesMonth.toFixed(2)}`,
                    sub: `Acumulado: $${data.metrics.totalRevenue.toFixed(2)}`,
                    icon: TrendingUp,
                  },
                  {
                    label: 'Pedidos Activos',
                    value: String(data.metrics.pendingOrdersCount),
                    sub: `${data.metrics.totalOrders} pedidos totales`,
                    icon: Clock,
                  },
                  {
                    label: 'Alertas Stock Bajo',
                    value: String(data.metrics.lowStockCount),
                    sub: `${data.metrics.activeProducts} productos · ${data.metrics.totalMedia} fotos`,
                    icon: AlertTriangle,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="rounded-3xl border border-kokoro-soft bg-white p-5 shadow-kokoro-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-kokoro-rosegold">
                          {kpi.label}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-kokoro-surface text-kokoro-primary">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <p className="mt-3 font-display text-3xl font-bold text-kokoro-wine">{kpi.value}</p>
                      <p className="mt-1 text-xs text-kokoro-ink/60">{kpi.sub}</p>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-kokoro-wine">Ventas últimos 7 días</h2>
                      <p className="text-xs text-kokoro-ink/60">Pedidos registrados en TiDB Cloud (USD)</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-semibold text-kokoro-primary hover:underline cursor-pointer"
                    >
                      Ver pedidos →
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-2 h-48 pt-4">
                    {data.salesSeries.map((day) => {
                      const heightPct = Math.max(8, Math.round((day.total / maxDaySale) * 100));
                      return (
                        <div key={day.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[10px] font-bold text-kokoro-wine">
                            {day.total > 0 ? `$${day.total.toFixed(0)}` : '$0'}
                          </span>
                          <div className="w-full max-w-10 rounded-t-xl bg-kokoro-surface h-full flex items-end overflow-hidden">
                            <div
                              className="w-full rounded-t-xl transition-all duration-500"
                              style={{
                                height: `${day.total > 0 ? heightPct : 6}%`,
                                background:
                                  day.total > 0
                                    ? 'linear-gradient(180deg, var(--kokoro-primary), var(--kokoro-wine))'
                                    : '#EAD7D7',
                              }}
                              title={`${day.label}: $${day.total.toFixed(2)} (${day.count} pedidos)`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-kokoro-ink/65 text-center">{day.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
                  <h2 className="font-display text-2xl font-bold text-kokoro-wine">Productos más vendidos</h2>
                  {data.topProducts.length === 0 ? (
                    <p className="text-xs text-kokoro-ink/60">Aún no hay ventas registradas.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.topProducts.map((tp) => (
                        <div key={tp.name} className="flex items-center gap-3">
                          <img src={tp.image} alt={tp.name} className="h-11 w-11 rounded-xl object-cover shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-kokoro-wine truncate">{tp.name}</p>
                            <p className="text-[11px] text-kokoro-ink/60">{tp.units} unidad(es) vendidas</p>
                          </div>
                          <span className="font-display text-base font-bold text-kokoro-primary">
                            ${tp.revenue.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-kokoro-wine">Alertas de Inventario</h2>
                    <button
                      type="button"
                      onClick={() => setTab('inventory')}
                      className="text-xs font-semibold text-kokoro-primary hover:underline cursor-pointer"
                    >
                      Gestionar →
                    </button>
                  </div>
                  {data.lowStockProducts.length === 0 ? (
                    <p className="text-xs text-emerald-700 font-medium">
                      ✓ Todo tu catálogo tiene existencias saludables.
                    </p>
                  ) : (
                    data.lowStockProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-2xl bg-amber-50/80 border border-amber-200 px-4 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-amber-900">{p.name}</span>
                        <span className="font-bold text-amber-800">{p.stockQuantity} uds restantes</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-3">
                  <h2 className="font-display text-2xl font-bold text-kokoro-wine">Accesos Rápidos</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="btn-kokoro-primary rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer"
                    >
                      + Productos y Precios
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('media')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer"
                    >
                      Subir Fotos al Almacén
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer"
                    >
                      Banner, Colores y WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('users')}
                      className="btn-kokoro-outline rounded-2xl py-3 px-4 text-xs font-semibold cursor-pointer"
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
