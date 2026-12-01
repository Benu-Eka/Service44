'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Edit2, Eye, EyeOff, Plus, Search, Shield, Trash2, UserCheck } from 'lucide-react';
import type { UserRole } from '@/lib/authToken';
import { StatusBadge } from '@/components/StatusBadge';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/components/AuthContext';

interface UserRow {
  id: number;
  code: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'Aktif' | 'Nonaktif';
  lastActive: string;
}

interface DbUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  lastActive: string | null;
}

function mapDbToUser(u: DbUser): UserRow {
  return {
    id: u.id,
    code: `USR-${String(u.id).padStart(2, '0')}`,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
    lastActive: u.lastActive
      ? new Date(u.lastActive).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Belum pernah login',
  };
}

const ROLE_DESCRIPTIONS: Array<{
  role: UserRole;
  badgeClass: string;
  idleLabel: string;
  summary: string;
}> = [
  {
    role: 'Super Admin',
    badgeClass: 'bg-red-50 text-[#C00303]',
    idleLabel: 'Batas idle: 30 menit',
    summary:
      'Akses penuh ke seluruh sistem Service44: kelola pengguna, hak akses, pengaturan sistem, seluruh data, dan laporan.',
  },
  {
    role: 'Admin Operasional',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    idleLabel: 'Batas idle: 60 menit',
    summary:
      'Kelola operasional servis (input servis, master motor, master servis, riwayat, jadwal, dan unduh laporan). Tidak dapat mengakses Pengaturan & Manajemen Pengguna.',
  },
  {
    role: 'Mekanik',
    badgeClass: 'bg-amber-100 text-amber-800',
    idleLabel: 'Batas idle: 120 menit',
    summary:
      'Only View: hanya melihat data servis, jadwal, armada, dan laporan. Tidak dapat menambah, mengubah, atau menghapus data apapun.',
  },
];

export default function PenggunaPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [role, setRole] = useState<UserRole>('Mekanik');
  const [submitting, setSubmitting] = useState(false);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('Mekanik');
  const [editPassword, setEditPassword] = useState('');
  const [showEditPw, setShowEditPw] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);

  const reloadUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setUsers(json.data.map(mapDbToUser));
        }
      }
    } catch (e) {
      console.warn('Failed to reload users:', e);
    }
  };

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setUsers(json.data.map(mapDbToUser));
          }
        }
      } catch (e) {
        console.warn('Failed to load users from API:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) return;

    try {
      setSubmitting(true);
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setName('');
        setEmail('');
        setPassword('');
        setRole('Mekanik');
        setCreateOpen(false);
        setNotice(`Akun "${json.data.name}" (${json.data.role}) berhasil dibuat dan siap digunakan untuk login.`);
        await reloadUsers();
      } else {
        alert(json.error || 'Gagal menambahkan pengguna.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (u: UserRow) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditPassword('');
    setShowEditPw(false);
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim(),
          role: editRole,
          ...(editPassword.length > 0 ? { password: editPassword } : {}),
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingUser(null);
        setNotice(`Data pengguna "${json.data.name}" berhasil diperbarui.`);
        await reloadUsers();
      } else {
        alert(json.error || 'Gagal memperbarui pengguna.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (user: UserRow) => {
    const newStatus = user.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, status: newStatus } : u))
        );
      }
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleDeleteUser = async (user: UserRow) => {
    if (!confirm(`Hapus akun pengguna "${user.name}" (${user.email})?`)) return;
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setNotice(`Pengguna "${user.name}" berhasil dihapus.`);
        await reloadUsers();
      } else {
        alert(json.error || 'Gagal menghapus pengguna.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
              Manajemen Pengguna &amp; Hak Akses
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Kelola akun login email &amp; password serta pembagian 3 role sistem Service44.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg g44-btn-gradient px-4 py-2 text-xs font-semibold text-white shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Tambah Pengguna
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 3 Role Summary Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {ROLE_DESCRIPTIONS.map((item) => (
          <div
            key={item.role}
            className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${item.badgeClass}`}
              >
                <Shield className="h-3.5 w-3.5" />
                {item.role === 'Mekanik' ? 'Mekanik (Only View)' : item.role}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {users.filter((u) => u.role === item.role).length} akun
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{item.summary}</p>
            <p className="mt-2 text-[11px] font-medium text-neutral-500">{item.idleLabel}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau role..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <UserCheck className="h-4 w-4 text-emerald-600" />
            {users.filter((u) => u.status === 'Aktif').length} pengguna aktif
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="rounded-l-lg px-3 py-3">Nama</th>
                <th className="px-3 py-3">Email Login</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Login Terakhir</th>
                <th className="px-3 py-3">Status</th>
                <th className="rounded-r-lg px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-xs text-slate-500">
                    Memuat daftar pengguna...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-xs text-slate-500">
                    Tidak ada pengguna yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 text-xs font-semibold text-[#171717]">
                      {user.name}
                      {currentUser?.id === user.id && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          Anda
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">{user.email}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          user.role === 'Super Admin'
                            ? 'bg-red-50 text-[#C00303]'
                            : user.role === 'Admin Operasional'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {user.role === 'Mekanik' ? 'Mekanik (Only View)' : user.role}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">{user.lastActive}</td>
                    <td className="px-3 py-3">
                      <StatusBadge label={user.status} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={currentUser?.id === user.id}
                          onClick={() => toggleStatus(user)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {user.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        {currentUser?.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                            title="Hapus pengguna"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah Pengguna */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Pengguna Baru"
        subtitle="Akun dapat langsung digunakan untuk login dengan email & password"
      >
        <form onSubmit={handleAddUser} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Hendra Kusuma"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hendra@garasi44.id"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Password * (min. 6 karakter)</label>
            <div className="relative">
              <input
                type={showCreatePw ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 pr-9 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCreatePw((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showCreatePw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Role / Hak Akses *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            >
              <option value="Super Admin">Super Admin — Akses penuh seluruh sistem</option>
              <option value="Admin Operasional">Admin Operasional — Kelola servis &amp; laporan</option>
              <option value="Mekanik">Mekanik (Only View) — Hanya lihat data</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg g44-btn-gradient px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Pengguna'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Pengguna & Reset Password */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Edit Pengguna · ${editingUser?.code ?? ''}`}
        subtitle="Ubah data akun, role, atau reset password"
      >
        <form onSubmit={handleEditUser} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Email *</label>
            <input
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Role / Hak Akses *</label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            >
              <option value="Super Admin">Super Admin — Akses penuh seluruh sistem</option>
              <option value="Admin Operasional">Admin Operasional — Kelola servis &amp; laporan</option>
              <option value="Mekanik">Mekanik (Only View) — Hanya lihat data</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Password Baru (opsional, kosongkan jika tidak diubah)
            </label>
            <div className="relative">
              <input
                type={showEditPw ? 'text' : 'password'}
                minLength={6}
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="Isi minimal 6 karakter untuk ganti password"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 pr-9 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowEditPw((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showEditPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg g44-btn-gradient px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
