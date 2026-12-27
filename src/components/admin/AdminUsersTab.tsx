import { useState } from 'react';
import { UserPlus, KeyRound, Trash2, Database, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { AdminUserItem, RoleItem, TableSummaryItem } from '../../lib/store';

interface Props {
  users: AdminUserItem[];
  roles: RoleItem[];
  tablesSummary: TableSummaryItem[];
  currentUserId: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'ok' | 'err') => void;
}

export default function AdminUsersTab({
  users,
  roles,
  tablesSummary,
  currentUserId,
  onRefresh,
  onNotify,
}: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(roles[0] ? String(roles[0].id) : '');
  const [creating, setCreating] = useState(false);

  const [pwdUserId, setPwdUserId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState('');

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          roleId: roleId ? Number(roleId) : null,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'No se pudo crear el usuario.', 'err');
        return;
      }
      setName('');
      setEmail('');
      setPassword('');
      await onRefresh();
      onNotify('Nuevo usuario administrador creado en TiDB.');
    } finally {
      setCreating(false);
    }
  }

  async function handleChangePassword(userId: number) {
    if (newPassword.length < 6) {
      onNotify('La contraseña debe tener al menos 6 caracteres.', 'err');
      return;
    }
    const res = await fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword }),
    });
    if (res.ok) {
      setPwdUserId(null);
      setNewPassword('');
      await onRefresh();
      onNotify('Contraseña actualizada con cifrado seguro scrypt.');
    } else {
      const d = await res.json();
      onNotify(d.error || 'Error cambiando contraseña.', 'err');
    }
  }

  async function toggleActive(u: AdminUserItem) {
    const res = await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const d = await res.json();
    if (res.ok) {
      await onRefresh();
      onNotify(`Usuario ${u.email} ${!u.isActive ? 'activado' : 'desactivado'}.`);
    } else {
      onNotify(d.error || 'No se pudo modificar el usuario.', 'err');
    }
  }

  async function handleDelete(u: AdminUserItem) {
    if (!window.confirm(`¿Eliminar el usuario ${u.email}?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
    const d = await res.json();
    if (res.ok) {
      await onRefresh();
      onNotify(`Usuario ${u.email} eliminado.`);
    } else {
      onNotify(d.error || 'No se pudo eliminar.', 'err');
    }
  }

  return (
    <div className="space-y-8">
      {/* Users Management */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleCreateUser}
          className="min-w-0 lg:col-span-5 rounded-3xl border border-kokoro-soft bg-white p-5 sm:p-6 shadow-kokoro-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-kokoro-wine">
            <UserPlus className="h-5 w-5 text-kokoro-primary" />
            <h3 className="font-display text-2xl font-bold">Nuevo Usuario Admin / Equipo</h3>
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Nombre completo *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Mayra — Ventas Kokoro"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Correo electrónico *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="equipo@kokorolove.ec"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Contraseña inicial *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-kokoro-wine mb-1">Rol y permisos</label>
            <select
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full rounded-xl border border-kokoro-soft bg-kokoro-bg px-3.5 py-2.5 text-sm"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="btn-kokoro-primary w-full rounded-full py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {creating ? 'Creando...' : 'Crear Usuario en TiDB'}
          </button>
        </form>

        <div className="min-w-0 lg:col-span-7 space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="rounded-3xl border border-kokoro-soft bg-white p-5 shadow-kokoro-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-kokoro-wine">{u.name}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-kokoro-surface px-2.5 py-0.5 text-[11px] font-semibold text-kokoro-wine">
                      <ShieldCheck className="h-3 w-3 text-kokoro-primary" />
                      {u.roleName}
                    </span>
                    {u.id === currentUserId && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Tu sesión
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-kokoro-ink/70 mt-0.5">{u.email}</p>
                  <p className="text-[11px] text-kokoro-ink/50 mt-0.5">
                    {u.lastLoginAt
                      ? `Último acceso: ${new Date(u.lastLoginAt).toLocaleString('es-EC')}`
                      : 'Sin ingresos previos'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPwdUserId(pwdUserId === u.id ? null : u.id);
                      setNewPassword('');
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-kokoro-soft bg-kokoro-bg px-3 py-1.5 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Cambiar clave
                  </button>
                  {u.id !== currentUserId && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleActive(u)}
                        className="rounded-full border border-kokoro-soft px-3 py-1.5 text-xs font-semibold text-kokoro-wine hover:bg-kokoro-surface cursor-pointer"
                      >
                        {u.isActive ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {pwdUserId === u.id && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-kokoro-surface/70 p-3 border border-kokoro-soft">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nueva contraseña (mín. 6 caracteres)"
                    className="flex-1 min-w-[200px] rounded-xl border border-kokoro-soft bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleChangePassword(u.id)}
                    className="btn-kokoro-primary rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Guardar nueva clave
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Organized TiDB Database Architecture Overview (17 Tables) */}
      <div className="rounded-3xl border border-kokoro-soft bg-white p-6 shadow-kokoro-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-kokoro-wine">
            <Database className="h-5 w-5 text-kokoro-primary" />
            <h3 className="font-display text-2xl font-bold">
              Estructura Organizada en TiDB Cloud ({tablesSummary.length} tablas activas)
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            kokoro_love · Sincronizada
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tablesSummary.map((t) => (
            <div
              key={t.table}
              className="flex items-center justify-between rounded-2xl border border-kokoro-soft bg-kokoro-bg/70 px-4 py-3"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-kokoro-rosegold">{t.group}</p>
                <p className="text-xs font-bold text-kokoro-wine">{t.label}</p>
                <p className="font-mono text-[11px] text-kokoro-ink/55">{t.table}</p>
              </div>
              <span className="rounded-full bg-white border border-kokoro-soft px-3 py-1 font-display text-lg font-bold text-kokoro-wine">
                {t.rows}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
