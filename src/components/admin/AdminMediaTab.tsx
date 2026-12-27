import { useState } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Trash2,
  Copy,
  Check,
  Link as LinkIcon,
  FolderOpen,
  Loader2,
  Cloud,
  Database,
  Search,
} from 'lucide-react';
import type { MediaAssetItem } from '../../lib/store';
import { MEDIA_FOLDERS } from '../../lib/defaults';

interface Props {
  assets: MediaAssetItem[];
  cloudinaryConfigured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

export async function compressImageFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido.'));
      img.onload = () => {
        const maxDim = 1280;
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
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const preferPng = file.type === 'image/png' && file.size < 450_000;
        const mimeType = preferPng ? 'image/png' : 'image/jpeg';
        const dataUrl = preferPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84);
        resolve({ dataUrl, width: w, height: h, mimeType });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminMediaTab({ assets, cloudinaryConfigured, onRefresh, onNotify }: Props) {
  const [folderFilter, setFolderFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [uploadFolder, setUploadFolder] = useState<'productos' | 'categorias' | 'banners' | 'marca'>('productos');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // External URL registration
  const [extTitle, setExtTitle] = useState('');
  const [extUrl, setExtUrl] = useState('');
  const [addingUrl, setAddingUrl] = useState(false);

  const filtered = assets.filter((a) => {
    if (folderFilter !== 'todos' && a.folder !== folderFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${a.title} ${a.folder} ${a.storageProvider}`.toLowerCase().includes(q);
    }
    return true;
  });

  async function handleFilesUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    let okCount = 0;
    try {
      for (const file of Array.from(fileList)) {
        if (!file.type.startsWith('image/')) continue;
        const { dataUrl, width, height, mimeType } = await compressImageFile(file);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Imagen Kokoro';
        const res = await fetch('/api/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: cleanTitle,
            folder: uploadFolder,
            dataBase64: dataUrl,
            mimeType,
            width,
            height,
          }),
        });
        if (res.ok) okCount++;
      }
      await onRefresh();
      if (okCount > 0) {
        onNotify(`${okCount} imagen(es) guardada(s) en el Almacén (${cloudinaryConfigured ? 'Cloudinary' : 'TiDB Cloud'}).`);
      } else {
        onNotify('No se pudo subir la imagen. Verifica el formato (JPG/PNG/WebP).', 'err');
      }
    } catch {
      onNotify('Error subiendo imagen al almacén.', 'err');
    } finally {
      setUploading(false);
    }
  }

  async function handleAddExternalUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!extTitle.trim() || !extUrl.trim()) return;
    setAddingUrl(true);
    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: extTitle.trim(),
          folder: uploadFolder,
          externalUrl: extUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'URL inválida.', 'err');
        return;
      }
      setExtTitle('');
      setExtUrl('');
      await onRefresh();
      onNotify('Imagen externa registrada en el almacén.');
    } finally {
      setAddingUrl(false);
    }
  }

  async function handleDelete(asset: MediaAssetItem) {
    if (!window.confirm(`¿Eliminar "${asset.title}" del almacén de imágenes?`)) return;
    const res = await fetch(`/api/media/${asset.id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefresh();
      onNotify('Imagen eliminada del almacén.');
    } else {
      onNotify('No se pudo eliminar la imagen.', 'err');
    }
  }

  function copyUrl(asset: MediaAssetItem) {
    navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1600);
    onNotify('URL copiada al portapapeles.');
  }

  return (
    <div className="space-y-6">
      {/* Storage Mode Banner + Uploader */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7 rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-kokoro-wine">
              <Upload className="h-5 w-5 text-kokoro-primary" />
              <h3 className="font-display text-2xl font-bold">Subir Nuevas Imágenes</h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                cloudinaryConfigured
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {cloudinaryConfigured ? <Cloud className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />}
              {cloudinaryConfigured ? 'Destino: Cloudinary CDN + TiDB' : 'Destino: Almacén TiDB Cloud (Listo)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-kokoro-wine">Guardar en carpeta:</label>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value as typeof uploadFolder)}
              className="rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2 text-xs font-semibold text-kokoro-wine"
            >
              {MEDIA_FOLDERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesUpload(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-kokoro-rosegold/45 bg-kokoro-surface/55 p-7 text-center transition hover:bg-kokoro-surface cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="h-8 w-8 animate-spin text-kokoro-primary mb-2" />
                <p className="text-sm font-semibold text-kokoro-wine">Optimizando y guardando en el almacén...</p>
              </>
            ) : (
              <>
                <ImageIcon className="h-8 w-8 text-kokoro-primary mb-2" />
                <p className="text-sm font-bold text-kokoro-wine">
                  Arrastra tus fotos aquí o haz clic para seleccionar
                </p>
                <p className="mt-1 text-xs text-kokoro-ink/65">
                  Puedes subir varias fotos a la vez (JPG, PNG, WebP). Se optimizan automáticamente y quedan listas para usar en productos, categorías y banners.
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={(e) => handleFilesUpload(e.target.files)}
              className="hidden"
            />
          </label>
        </div>

        {/* Add External / Cloudinary URL */}
        <form
          onSubmit={handleAddExternalUrl}
          className="min-w-0 lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-kokoro-wine">
              <LinkIcon className="h-5 w-5 text-kokoro-primary" />
              <h3 className="font-display text-2xl font-bold">Agregar por Enlace URL</h3>
            </div>
            <p className="text-xs text-kokoro-ink/65">
              Si ya tienes una foto en Cloudinary, Google Drive público o CDN, regístrala aquí para reutilizarla en cualquier producto.
            </p>
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre de la imagen *</label>
              <input
                required
                value={extTitle}
                onChange={(e) => setExtTitle(e.target.value)}
                placeholder="Ej: Ramo 24 Rosas Rojas San Valentín"
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-kokoro-wine mb-1">URL pública https:// *</label>
              <input
                type="url"
                required
                value={extUrl}
                onChange={(e) => setExtUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={addingUrl}
            className="btn-kokoro-primary w-full rounded-full py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {addingUrl ? 'Guardando...' : 'Guardar en Almacén'}
          </button>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFolderFilter('todos')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              folderFilter === 'todos' ? 'bg-kokoro-wine text-white' : 'bg-white border border-kokoro-soft text-kokoro-wine'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Todas ({assets.length})
          </button>
          {MEDIA_FOLDERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFolderFilter(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                folderFilter === f.value
                  ? 'bg-kokoro-wine text-white'
                  : 'bg-white border border-kokoro-soft text-kokoro-wine'
              }`}
            >
              {f.label} ({assets.filter((a) => a.folder === f.value).length})
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-kokoro-rosegold" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar imagen..."
            className="w-full rounded-full border border-kokoro-soft bg-white py-2 pl-10 pr-4 text-xs"
          />
        </div>
      </div>

      {/* Asset Grid */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {filtered.map((asset) => (
          <div
            key={asset.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-kokoro-soft bg-white shadow-kokoro-sm"
          >
            <div className="relative aspect-square bg-kokoro-surface overflow-hidden">
              <img src={asset.url} alt={asset.title} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase text-kokoro-wine shadow-sm">
                {asset.folder}
              </span>
              <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                {asset.storageProvider === 'tidb'
                  ? 'TiDB'
                  : asset.storageProvider === 'cloudinary'
                  ? 'Cloudinary'
                  : asset.storageProvider === 'local'
                  ? 'Estudio'
                  : 'URL'}
              </span>
            </div>
            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-kokoro-wine line-clamp-2 leading-snug">{asset.title}</p>
                <p className="mt-0.5 text-[10px] text-kokoro-ink/55">
                  {asset.fileSize > 0 ? `${Math.round(asset.fileSize / 1024)} KB` : 'Incluida en sitio'}
                  {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-kokoro-soft">
                <button
                  type="button"
                  onClick={() => copyUrl(asset)}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-kokoro-soft bg-kokoro-bg py-1.5 text-[11px] font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                >
                  {copiedId === asset.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedId === asset.id ? 'Copiada' : 'Copiar URL'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(asset)}
                  className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                  title="Eliminar del almacén"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
