import { useState } from 'react';
import { Save, RotateCcw, Palette, Sparkles, Phone, Store, Loader2, Image as ImageIcon, Cloud } from 'lucide-react';
import { DEFAULT_SETTINGS, type StoreSettings } from '../../lib/defaults';
import type { MediaAssetItem } from '../../lib/store';

interface Props {
  initialSettings: StoreSettings;
  mediaAssets: MediaAssetItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

export default function AdminSettingsTab({ initialSettings, mediaAssets, onRefresh, onNotify }: Props) {
  const [form, setForm] = useState<StoreSettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  function setField<K extends keyof StoreSettings>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function restoreLogoColors() {
    setForm((prev) => ({
      ...prev,
      color_bg: DEFAULT_SETTINGS.color_bg,
      color_surface: DEFAULT_SETTINGS.color_surface,
      color_blush: DEFAULT_SETTINGS.color_blush,
      color_primary: DEFAULT_SETTINGS.color_primary,
      color_wine: DEFAULT_SETTINGS.color_wine,
      color_rosegold: DEFAULT_SETTINGS.color_rosegold,
      color_ink: DEFAULT_SETTINGS.color_ink,
    }));
    onNotify('Paleta original de Kokoro Love restaurada (guarda para aplicar).');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        onNotify('No se pudieron guardar los cambios.', 'err');
        return;
      }
      await onRefresh();
      onNotify('Configuración guardada en TiDB. Los cambios ya están activos en toda la tienda.');
    } catch {
      onNotify('Error de red al guardar configuración.', 'err');
    } finally {
      setSaving(false);
    }
  }

  const colorFields: Array<{ key: keyof StoreSettings; label: string }> = [
    { key: 'color_bg', label: 'Fondo Marfil' },
    { key: 'color_surface', label: 'Superficie Crema' },
    { key: 'color_blush', label: 'Rosa Sakura' },
    { key: 'color_primary', label: 'Rosa Frambuesa (Love)' },
    { key: 'color_wine', label: 'Vino Borgoña (KOKORO)' },
    { key: 'color_rosegold', label: 'Oro Rosado' },
    { key: 'color_ink', label: 'Texto Principal' },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* 1. Brand & Motto */}
      <section className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Store className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">Identidad de Marca y Dicho Insignia</h3>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre de la tienda</label>
            <input
              value={form.brand_name}
              onChange={(e) => setField('brand_name', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Subtítulo</label>
            <input
              value={form.brand_subtitle}
              onChange={(e) => setField('brand_subtitle', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Eslogan caligráfico</label>
            <input
              value={form.brand_motto}
              onChange={(e) => setField('brand_motto', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">URL del Logo</label>
            <input
              value={form.logo_url}
              onChange={(e) => setField('logo_url', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Dicho / Frase insignia</label>
            <input
              value={form.brand_dicho}
              onChange={(e) => setField('brand_dicho', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Historia de la marca</label>
            <textarea
              rows={3}
              value={form.brand_story}
              onChange={(e) => setField('brand_story', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Live Color Palette */}
      <section className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-kokoro-wine">
            <Palette className="h-5 w-5 text-kokoro-primary" />
            <h3 className="font-display text-2xl font-bold">Paleta de Colores en Vivo</h3>
          </div>
          <button
            type="button"
            onClick={restoreLogoColors}
            className="inline-flex items-center gap-1.5 rounded-full border border-kokoro-soft px-3.5 py-1.5 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar colores del logo
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {colorFields.map((cf) => (
            <div key={cf.key} className="rounded-2xl border border-kokoro-soft bg-kokoro-bg p-3">
              <label className="block text-[11px] font-semibold text-kokoro-wine mb-2">{cf.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form[cf.key]}
                  onChange={(e) => setField(cf.key, e.target.value)}
                  className="h-9 w-11 rounded-lg border border-kokoro-soft cursor-pointer"
                />
                <input
                  value={form[cf.key]}
                  onChange={(e) => setField(cf.key, e.target.value)}
                  className="w-full rounded-lg border border-kokoro-soft bg-white px-2.5 py-1.5 font-mono text-xs uppercase"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Hero Banner & Promo Bar */}
      <section className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Sparkles className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">Banner Principal y Barra Promocional</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center gap-3">
            <input
              id="promo_bar_active"
              type="checkbox"
              checked={form.promo_bar_active === 'true'}
              onChange={(e) => setField('promo_bar_active', e.target.checked ? 'true' : 'false')}
            />
            <label htmlFor="promo_bar_active" className="text-xs font-semibold text-kokoro-wine">
              Mostrar barra de anuncio en la parte superior del sitio
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Texto de barra promocional</label>
            <input
              value={form.promo_bar_text}
              onChange={(e) => setField('promo_bar_text', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Etiqueta superior Hero</label>
            <input
              value={form.hero_badge}
              onChange={(e) => setField('hero_badge', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Título principal Hero</label>
            <input
              value={form.hero_title}
              onChange={(e) => setField('hero_title', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Segunda línea destacada</label>
            <input
              value={form.hero_highlight}
              onChange={(e) => setField('hero_highlight', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Imagen del Banner (URL)</label>
            <input
              value={form.hero_image}
              onChange={(e) => setField('hero_image', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Subtítulo del Hero</label>
            <textarea
              rows={2}
              value={form.hero_subtitle}
              onChange={(e) => setField('hero_subtitle', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <p className="text-[11px] font-semibold text-kokoro-ink/60 mb-2 inline-flex items-center gap-1">
              <ImageIcon className="h-3.5 w-3.5" /> Selección rápida desde el Almacén de Imágenes:
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {mediaAssets.slice(0, 12).map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setField('hero_image', img.url)}
                  className={`h-14 w-24 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                    form.hero_image === img.url ? 'border-kokoro-primary' : 'border-transparent'
                  }`}
                  title={img.title}
                >
                  <img src={img.url} alt={img.title} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. WhatsApp, Delivery & Contact */}
      <section className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Phone className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">WhatsApp, Envíos y Horarios</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Número WhatsApp (593...)</label>
            <input
              value={form.whatsapp_number}
              onChange={(e) => setField('whatsapp_number', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Teléfono visible</label>
            <input
              value={form.contact_phone}
              onChange={(e) => setField('contact_phone', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Correo electrónico</label>
            <input
              value={form.contact_email}
              onChange={(e) => setField('contact_email', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Ciudad</label>
            <input
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Envío estándar (USD)</label>
            <input
              type="number"
              step="0.50"
              value={form.delivery_fee_standard}
              onChange={(e) => setField('delivery_fee_standard', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Envío gratis desde (USD)</label>
            <input
              type="number"
              step="1"
              value={form.free_delivery_threshold}
              onChange={(e) => setField('free_delivery_threshold', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Zonas de cobertura / Dirección</label>
            <input
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Horarios de atención</label>
            <input
              value={form.business_hours}
              onChange={(e) => setField('business_hours', e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 5. Optional Cloudinary CDN Integration */}
      <section className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex items-center gap-2 text-kokoro-wine">
          <Cloud className="h-5 w-5 text-kokoro-primary" />
          <h3 className="font-display text-2xl font-bold">Almacén de Imágenes — Cloudinary CDN (Opcional)</h3>
        </div>
        <p className="text-xs text-kokoro-ink/70">
          Por defecto, todas las fotos que subas se guardan de forma inmediata y segura en tu almacén de <strong>TiDB Cloud</strong> (sin costo extra). Si deseas usar tu propia cuenta de Cloudinary para optimizar y alojar imágenes externas, completa estos dos campos:
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Cloudinary Cloud Name</label>
            <input
              value={form.cloudinary_cloud_name || ''}
              onChange={(e) => setField('cloudinary_cloud_name', e.target.value)}
              placeholder="Ej: dkokorolove"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Upload Preset (Unsigned)</label>
            <input
              value={form.cloudinary_upload_preset || ''}
              onChange={(e) => setField('cloudinary_upload_preset', e.target.value)}
              placeholder="Ej: kokoro_unsigned"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="btn-kokoro-primary inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold shadow-lg cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar Toda la Configuración en TiDB
        </button>
      </div>
    </form>
  );
}
