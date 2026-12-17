import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    Mail,
    Phone,
    Plus,
    RefreshCw,
    Send,
    Shield,
    Trash2,
    UserCheck,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import Modal from '@/Components/Modal';
import { RoleBadge } from '@/Components/StatusBadge';
import AppLayout from '@/Layouts/AppLayout';
import { formatTanggal } from '@/lib/format';
import type { StaffIndexProps, StaffInvitationItem, UserRole } from '@/types';
import { useState, type FormEvent } from 'react';

export default function StaffIndex({
    activeStaff,
    pendingInvitations,
    roleOptions,
    canManageAllRoles = false,
    auth,
}: StaffIndexProps) {
    const { flash } = usePage().props;
    const [inviteModalOpen, setInviteModalOpen] = useState(false);
    const [directModalOpen, setDirectModalOpen] = useState(false);
    const [copiedToken, setCopiedToken] = useState<string | null>(null);

    const defaultRole = roleOptions[0]?.value ?? ('PEGAWAI' as UserRole);

    const inviteForm = useForm({
        nama: '',
        email: '',
        no_whatsapp: '',
        role: defaultRole,
    });

    const directForm = useForm({
        nama: '',
        email: '',
        no_telepon: '',
        role: defaultRole,
        password: '',
        password_confirmation: '',
    });

    const resendForm = useForm({});
    const deleteForm = useForm({});

    const openInviteModal = () => {
        inviteForm.reset();
        inviteForm.setData('role', defaultRole);
        inviteForm.clearErrors();
        setInviteModalOpen(true);
    };

    const openDirectModal = () => {
        directForm.reset();
        directForm.setData('role', defaultRole);
        directForm.clearErrors();
        setDirectModalOpen(true);
    };

    const handleInviteSubmit = (e: FormEvent) => {
        e.preventDefault();
        inviteForm.post('/staf/invite', {
            onSuccess: () => {
                setInviteModalOpen(false);
                inviteForm.reset();
            },
        });
    };

    const handleDirectSubmit = (e: FormEvent) => {
        e.preventDefault();
        directForm.post('/staf/direct', {
            onSuccess: () => {
                setDirectModalOpen(false);
                directForm.reset();
            },
        });
    };

    const handleCopyLink = (token: string) => {
        const url = `${window.location.origin}/aktivasi/${token}`;
        navigator.clipboard.writeText(url);
        setCopiedToken(token);
        setTimeout(() => setCopiedToken(null), 2500);
    };

    const handleResend = (id: number) => {
        if (confirm('Perbarui masa berlaku tautan aktivasi staf ini selama 48 jam?')) {
            resendForm.post(`/staf/invite/${id}/resend`);
        }
    };

    const handleDelete = (id: number, nama: string) => {
        if (confirm(`Batalkan undangan aktivasi untuk ${nama}?`)) {
            deleteForm.delete(`/staf/invite/${id}`);
        }
    };

    const handleToggleActive = (id: number, nama: string, currentlyActive: boolean) => {
        const actionLabel = currentlyActive ? 'menonaktifkan' : 'mengaktifkan kembali';
        if (window.confirm(`Apakah Anda yakin ingin ${actionLabel} akun staf ${nama}?`)) {
            router.patch(`/staf/${id}/toggle-active`, {}, { preserveScroll: true });
        }
    };

    return (
        <AppLayout
            title="Kelola Akun Staf & Kurir"
            subtitle="Undang calon petugas, pegawai produksi, atau kurir pengantaran via tautan aktivasi WhatsApp."
        >
            <Head title="Kelola Staf & Kurir Operasional" />

            <div className="mx-auto max-w-7xl space-y-6">
                {/* Header Actions */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Manajemen Staf CleanWash
                            </h2>
                            <p className="text-xs text-slate-500">
                                Total {activeStaff.filter((s) => s.is_active).length} akun aktif &bull; {pendingInvitations.length} undangan menunggu &bull;{' '}
                                {canManageAllRoles
                                    ? 'Wewenang Superadmin: semua peran'
                                    : 'Wewenang Petugas: Pegawai Produksi & Kurir'}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={openDirectModal}
                            className="inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl border border-[#7C8C9D] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:bg-[#F8FAFC]"
                        >
                            <UserPlus className="h-4 w-4 text-[#2563EB]" />
                            <span>Tambah Akun Langsung</span>
                        </button>
                        <button
                            type="button"
                            onClick={openInviteModal}
                            className="inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                        >
                            <Send className="h-4 w-4" />
                            <span>Undang Calon Staf / Kurir</span>
                        </button>
                    </div>
                </div>

                {/* Section 1: Pending Invitations */}
                <div className="rounded-2xl border border-[#D8E2E6] bg-white p-6 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                    <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-amber-500" />
                            <h3 className="text-base font-semibold text-slate-900">
                                Undangan Menunggu Aktivasi Calon Staf
                            </h3>
                        </div>
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            {pendingInvitations.length} Undangan
                        </span>
                    </div>

                    {pendingInvitations.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                            <UserCheck className="mx-auto h-8 w-8 text-slate-400" />
                            <p className="mt-2 text-sm font-medium text-slate-700">
                                Tidak ada undangan yang sedang menunggu aktivasi
                            </p>
                            <p className="text-xs text-slate-500">
                                Klik tombol &quot;Undang Calon Staf / Kurir&quot; untuk mengirim tautan pendaftaran baru.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                                        <th className="pb-3 pl-2">Nama Calon Staf</th>
                                        <th className="pb-3">Peran Ditugaskan</th>
                                        <th className="pb-3">Kontak WhatsApp & Email</th>
                                        <th className="pb-3">Masa Berlaku</th>
                                        <th className="pb-3 pr-2 text-right">Aksi Undangan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {pendingInvitations.map((inv) => (
                                        <tr key={inv.id} className="transition hover:bg-slate-50/50">
                                            <td className="py-3.5 pl-2 font-medium text-slate-900">
                                                {inv.nama}
                                                <div className="text-[11px] font-normal text-slate-400">
                                                    Diundang oleh: {inv.creator_nama}
                                                </div>
                                            </td>
                                            <td className="py-3.5">
                                                <RoleBadge role={inv.role} />
                                            </td>
                                            <td className="py-3.5 text-xs text-slate-600">
                                                <div className="flex items-center gap-1.5 font-mono">
                                                    <Phone className="h-3.5 w-3.5 text-emerald-500" />
                                                    <span>+{inv.no_whatsapp}</span>
                                                </div>
                                                <div className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                                                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                                                    <span>{inv.email}</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 text-xs">
                                                {inv.status === 'KEDALUWARSA' ? (
                                                    <span className="rounded-md bg-rose-50 px-2 py-0.5 font-medium text-rose-600">
                                                        Kedaluwarsa
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-600">
                                                        Sampai {formatTanggal(inv.expires_at, { withTime: true })}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 pr-2 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <a
                                                        href={inv.whatsapp_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-600 focus:outline-hidden"
                                                        title="Kirim pesan undangan via WhatsApp Web / App"
                                                    >
                                                        <Send className="h-3.5 w-3.5" />
                                                        <span>Kirim WA</span>
                                                    </a>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyLink(inv.token)}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-hidden"
                                                        title="Salin tautan aktivasi"
                                                    >
                                                        {copiedToken === inv.token ? (
                                                            <>
                                                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                                                                <span className="text-emerald-600">Tersalin</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="h-3.5 w-3.5" />
                                                                <span>Salin</span>
                                                            </>
                                                        )}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleResend(inv.id)}
                                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600"
                                                        title="Perbarui masa berlaku tautan"
                                                    >
                                                        <RefreshCw className="h-4 w-4" />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(inv.id, inv.nama)}
                                                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-600"
                                                        title="Batalkan undangan"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Section 2: Active Staff Members */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                    <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Shield className="h-5 w-5 text-blue-600" />
                            <h3 className="text-base font-semibold text-slate-900">
                                Daftar Staf & Kurir Aktif
                            </h3>
                        </div>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                            {activeStaff.length} Pengguna
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                                    <th className="pb-3 pl-2">Nama Pengguna</th>
                                    <th className="pb-3">Email Akun</th>
                                    <th className="pb-3">Peran Hak Akses</th>
                                    <th className="pb-3">Status Akun</th>
                                    <th className="pb-3">Terdaftar Pada</th>
                                    <th className="pb-3 pr-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {activeStaff.map((staff) => {
                                    const isSelf = auth?.user?.id === staff.id;
                                    return (
                                        <tr key={staff.id} className="transition hover:bg-slate-50/50">
                                            <td className="py-3.5 pl-2 font-medium text-slate-900">
                                                {staff.name}
                                                {isSelf && (
                                                    <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                                        Anda
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 text-xs text-slate-600">
                                                {staff.email}
                                            </td>
                                            <td className="py-3.5">
                                                <RoleBadge role={staff.role} />
                                            </td>
                                            <td className="py-3.5 text-xs">
                                                {staff.is_active ? (
                                                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        <span>Aktif</span>
                                                    </span>
                                                ) : (
                                                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                                        Nonaktif
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 text-xs text-slate-500">
                                                {formatTanggal(staff.created_at, { withTime: true })}
                                            </td>
                                            <td className="py-3.5 pr-2 text-right">
                                                {isSelf ? (
                                                    <span className="text-[11px] text-slate-400">
                                                        Sesi Aktif
                                                    </span>
                                                ) : staff.can_manage === false ? (
                                                    <span className="text-[11px] text-slate-400">
                                                        Khusus Superadmin
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleToggleActive(
                                                                staff.id,
                                                                staff.name,
                                                                staff.is_active,
                                                            )
                                                        }
                                                        className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                                            staff.is_active
                                                                ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                        }`}
                                                    >
                                                        {staff.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal: Tambah Akun Langsung */}
            <Modal
                open={directModalOpen}
                onClose={() => setDirectModalOpen(false)}
                title="Tambah Akun Staf Langsung"
                subtitle={
                    canManageAllRoles
                        ? 'Buat akun aktif langsung untuk Petugas, Pegawai, Kurir, atau Superadmin.'
                        : 'Buat akun aktif langsung untuk Pegawai Produksi atau Kurir Pengantaran.'
                }
                closeDisabled={directForm.processing}
                footer={
                    <div className="flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => setDirectModalOpen(false)}
                            disabled={directForm.processing}
                            className="min-h-[2.5rem] rounded-xl border border-[#7C8C9D] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            form="direct-staff-form"
                            disabled={directForm.processing}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-50"
                        >
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>
                                {directForm.processing ? 'Menyimpan...' : 'Simpan & Aktifkan Akun'}
                            </span>
                        </button>
                    </div>
                }
            >
                <form
                    id="direct-staff-form"
                    onSubmit={handleDirectSubmit}
                    className="space-y-4"
                >
                    <div>
                        <label
                            htmlFor="direct_nama"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Nama Lengkap
                        </label>
                        <input
                            type="text"
                            id="direct_nama"
                            value={directForm.data.nama}
                            onChange={(e) => directForm.setData('nama', e.target.value)}
                            required
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                            placeholder="Contoh: Agus Setiawan"
                        />
                        {directForm.errors.nama && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{directForm.errors.nama}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="direct_role"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Peran / Hak Akses
                        </label>
                        <select
                            id="direct_role"
                            value={directForm.data.role}
                            onChange={(e) => directForm.setData('role', e.target.value as UserRole)}
                            required
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        >
                            {roleOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        {directForm.errors.role && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{directForm.errors.role}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="direct_email"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Email Masuk
                        </label>
                        <input
                            type="email"
                            id="direct_email"
                            value={directForm.data.email}
                            onChange={(e) => directForm.setData('email', e.target.value)}
                            required
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                            placeholder="staf@cleanwash.local"
                        />
                        {directForm.errors.email && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{directForm.errors.email}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="direct_password"
                                className="block text-xs font-semibold text-[#0F172A]"
                            >
                                Kata Sandi Awal
                            </label>
                            <input
                                type="password"
                                id="direct_password"
                                value={directForm.data.password}
                                onChange={(e) => directForm.setData('password', e.target.value)}
                                required
                                minLength={8}
                                className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                                placeholder="Minimal 8 karakter"
                            />
                            {directForm.errors.password && (
                                <p className="mt-1 text-xs font-medium text-rose-600">{directForm.errors.password}</p>
                            )}
                        </div>
                        <div>
                            <label
                                htmlFor="direct_password_confirmation"
                                className="block text-xs font-semibold text-[#0F172A]"
                            >
                                Konfirmasi Sandi
                            </label>
                            <input
                                type="password"
                                id="direct_password_confirmation"
                                value={directForm.data.password_confirmation}
                                onChange={(e) =>
                                    directForm.setData('password_confirmation', e.target.value)
                                }
                                required
                                minLength={8}
                                className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                                placeholder="Ulangi kata sandi"
                            />
                        </div>
                    </div>
                </form>
            </Modal>

            {/* Modal: Undang Calon Staf */}
            <Modal
                open={inviteModalOpen}
                onClose={() => setInviteModalOpen(false)}
                title="Undang Calon Staf / Kurir"
                subtitle="Buat tautan aktivasi mandiri agar calon staf dapat menentukan kata sandi mereka sendiri."
                closeDisabled={inviteForm.processing}
                footer={
                    <div className="flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={() => setInviteModalOpen(false)}
                            disabled={inviteForm.processing}
                            className="min-h-[2.5rem] rounded-xl border border-[#7C8C9D] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            form="invite-staff-form"
                            disabled={inviteForm.processing}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8] disabled:opacity-50"
                        >
                            <Send className="h-3.5 w-3.5" />
                            <span>
                                {inviteForm.processing
                                    ? 'Menyimpan...'
                                    : 'Buat Undangan & Generate Link WA'}
                            </span>
                        </button>
                    </div>
                }
            >
                <form
                    id="invite-staff-form"
                    onSubmit={handleInviteSubmit}
                    className="space-y-4"
                >
                    <div>
                        <label
                            htmlFor="invite_nama"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Nama Lengkap Calon Staf
                        </label>
                        <input
                            type="text"
                            id="invite_nama"
                            value={inviteForm.data.nama}
                            onChange={(e) => inviteForm.setData('nama', e.target.value)}
                            required
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#5B697A] shadow-xs transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                            placeholder="Contoh: Budi Santoso"
                        />
                        {inviteForm.errors.nama && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{inviteForm.errors.nama}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="invite_role"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Peran / Hak Akses Operasional
                        </label>
                        <select
                            id="invite_role"
                            value={inviteForm.data.role}
                            onChange={(e) => inviteForm.setData('role', e.target.value as UserRole)}
                            required
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-sm text-[#0F172A] shadow-xs transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        >
                            {roleOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="invite_no_whatsapp"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Nomor WhatsApp Calon Staf
                        </label>
                        <div className="relative mt-1.5">
                            <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5B697A]" />
                            <input
                                type="text"
                                id="invite_no_whatsapp"
                                value={inviteForm.data.no_whatsapp}
                                onChange={(e) => inviteForm.setData('no_whatsapp', e.target.value)}
                                required
                                className="block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white py-2 pr-3.5 pl-10 text-sm text-[#0F172A] placeholder:text-[#5B697A] shadow-xs transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                                placeholder="081234567890 atau 6281234567890"
                            />
                        </div>
                        {inviteForm.errors.no_whatsapp && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{inviteForm.errors.no_whatsapp}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="invite_email"
                            className="block text-xs font-semibold text-[#0F172A]"
                        >
                            Alamat Email (untuk Akun Masuk)
                        </label>
                        <div className="relative mt-1.5">
                            <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5B697A]" />
                            <input
                                type="email"
                                id="invite_email"
                                value={inviteForm.data.email}
                                onChange={(e) => inviteForm.setData('email', e.target.value)}
                                required
                                className="block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white py-2 pr-3.5 pl-10 text-sm text-[#0F172A] placeholder:text-[#5B697A] shadow-xs transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                                placeholder="staf@cleanwash.local"
                            />
                        </div>
                        {inviteForm.errors.email && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{inviteForm.errors.email}</p>
                        )}
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                            <p>
                                Kasir tidak perlu menentukan kata sandi orang lain. Calon staf akan menerima tautan aktivasi mandiri via WhatsApp untuk membuat kata sandi mereka sendiri.
                            </p>
                        </div>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
