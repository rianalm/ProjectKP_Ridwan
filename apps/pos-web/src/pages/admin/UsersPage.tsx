/**
 * UsersPage — Admin-only user management.
 *
 * CRUD for staff accounts (admin, kasir, dapur).
 * No self-edit or self-delete protection needed for MVP
 * (in production you'd prevent admin from deleting themselves).
 */
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Shield, UserCheck, XCircle } from 'lucide-react';
import { userApi } from '../../services/api';
import type { User } from '../../types';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/Spinner';

const ROLE_CONFIG = {
  admin: { label: 'Admin',  color: 'bg-red-50 text-red-600',   icon: <Shield size={13} className="text-red-500" /> },
  kasir: { label: 'Kasir',  color: 'bg-blue-50 text-blue-600', icon: <UserCheck size={13} className="text-blue-500" /> },
  dapur: { label: 'Dapur',  color: 'bg-purple-50 text-purple-600', icon: <UserCheck size={13} className="text-purple-500" /> },
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);

  const fetchUsers = async () => {
    try {
      const res = await userApi.getAll();
      setUsers(res.data.data);
    } catch { toast.error('Gagal memuat data user'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (user: User) => {
    if (!confirm(`Nonaktifkan user "${user.name}"?`)) return;
    try {
      await userApi.delete(user.id);
      toast.success(`${user.name} dinonaktifkan`);
      fetchUsers();
    } catch { toast.error('Gagal menghapus user'); }
  };

  const stats = {
    total:  users.length,
    active: users.filter((u) => u.isActive).length,
    admin:  users.filter((u) => u.role === 'admin').length,
    kasir:  users.filter((u) => u.role === 'kasir').length,
    dapur:  users.filter((u) => u.role === 'dapur').length,
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Manajemen Pengguna</h1>
          <p className="text-gray-400 text-sm mt-0.5">Kelola akun staf & kasir</p>
        </div>
        <Button onClick={() => { setEditUser(null); setModal(true); }}>
          <Plus size={16} /> Tambah User
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: 'Total User',  value: stats.total,  color: 'text-gray-700' },
          { label: 'Aktif',       value: stats.active, color: 'text-green-600' },
          { label: 'Admin',       value: stats.admin,  color: 'text-red-600' },
          { label: 'Kasir',       value: stats.kasir,  color: 'text-blue-600' },
          { label: 'Dapur',       value: stats.dapur,  color: 'text-purple-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((user) => {
              const cfg = ROLE_CONFIG[user.role];
              return (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-gray-800">{user.name}</td>
                  <td className="px-4 py-3 text-gray-500">{user.email}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.color}`}>
                        {cfg.icon} {cfg.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {user.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-green-50 text-green-600 rounded-full text-xs font-semibold">
                        <UserCheck size={13} /> Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-gray-100 text-gray-400 rounded-full text-xs font-semibold">
                        <XCircle size={13} /> Nonaktif
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => { setEditUser(user); setModal(true); }}>
                        <Pencil size={13} />
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(user)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editUser ? `Edit User: ${editUser.name}` : 'Tambah User'}
        size="sm"
      >
        <UserForm
          initial={editUser}
          onSuccess={() => { setModal(false); fetchUsers(); }}
          onClose={() => setModal(false)}
        />
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// UserForm
// ─────────────────────────────────────────────
function UserForm({
  initial, onSuccess, onClose,
}: {
  initial: User | null;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const [name, setName]         = useState(initial?.name ?? '');
  const [email, setEmail]       = useState(initial?.email ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole]         = useState(initial?.role ?? 'kasir');
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initial && !password) { toast.error('Password wajib diisi untuk user baru'); return; }

    setLoading(true);
    const payload: Record<string, unknown> = { name, email, role, isActive };
    if (password) payload.password = password;

    try {
      if (initial) {
        await userApi.update(initial.id, payload);
        toast.success('User diperbarui');
      } else {
        await userApi.create(payload);
        toast.success('User ditambahkan');
      }
      onSuccess();
    } catch (err: unknown) {
      toast.error(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Gagal menyimpan',
      );
    } finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Lengkap *</label>
        <input
          required value={name} onChange={(e) => setName(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          placeholder="Nama staff"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email *</label>
        <input
          required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          placeholder="email@example.com"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Password {initial ? '(kosongkan jika tidak diubah)' : '*'}
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required={!initial}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300"
          placeholder={initial ? 'Biarkan kosong jika tidak diubah' : 'Minimal 6 karakter'}
          minLength={6}
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Role *</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as User['role'])}
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-300 bg-white"
        >
          <option value="kasir">Kasir</option>
          <option value="dapur">Dapur</option>
          <option value="admin">Admin</option>
        </select>
        <p className="text-xs text-gray-400 mt-1">
          Admin: full akses · Kasir: POS & order · Dapur: kitchen display saja
        </p>
      </div>

      {initial && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-gray-700">Status Aktif</label>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-5 h-5 text-brand-500 rounded focus:ring-2 focus:ring-brand-300"
          />
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Batal</Button>
        <Button type="submit" loading={loading} className="flex-1">
          {initial ? 'Simpan' : 'Tambah User'}
        </Button>
      </div>
    </form>
  );
}
