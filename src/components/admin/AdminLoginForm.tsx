import { useState } from 'react';
import { Lock, Mail, Loader2, AlertCircle, ArrowRight } from 'lucide-react';

interface Props {
  brandName: string;
  logoUrl: string;
}

export default function AdminLoginForm({ brandName, logoUrl }: Props) {
  const [email, setEmail] = useState('dismardxy@gmail.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Credenciales incorrectas.');
        return;
      }
      window.location.href = '/admin';
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-[2.25rem] border border-kokoro-soft bg-white p-8 sm:p-10 shadow-kokoro">
      <div className="text-center mb-8">
        <img
          src={logoUrl}
          alt={brandName}
          className="mx-auto h-20 w-20 rounded-full border border-kokoro-soft bg-white object-cover p-1 shadow-sm"
        />
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.25em] text-kokoro-rosegold">
          Panel Administrativo
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-kokoro-wine">{brandName}</h1>
        <p className="mt-1 text-xs text-kokoro-ink/65">
          Gestiona productos, pedidos, inventario, promociones y diseño en vivo.
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1.5">Correo de administrador</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-kokoro-rosegold" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg py-3 pl-10 pr-4 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-kokoro-wine mb-1.5">Contraseña</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-kokoro-rosegold" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg py-3 pl-10 pr-4 text-sm text-kokoro-ink focus:border-kokoro-primary focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-kokoro-primary mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Verificando...
            </>
          ) : (
            <>
              Ingresar al Panel
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <a href="/" className="text-xs font-medium text-kokoro-ink/60 hover:text-kokoro-wine">
          ← Volver a la tienda pública
        </a>
      </div>
    </div>
  );
}
