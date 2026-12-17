import { Head, router } from '@inertiajs/react';
import {
    Activity,
    CheckCircle2,
    Database,
    HardDrive,
    RefreshCw,
    Server,
    ShieldCheck,
    Users,
} from 'lucide-react';
import StatTile from '@/Components/StatTile';
import { RoleBadge, StatusBadge } from '@/Components/StatusBadge';
import AppLayout from '@/Layouts/AppLayout';
import { formatAuditAction, formatTanggal } from '@/lib/format';
import type { SystemHealthProps, UserRole } from '@/types';

const ROLE_ORDER: UserRole[] = ['SUPERADMIN', 'PETUGAS', 'PEGAWAI', 'PENGANTAR'];

export default function KesehatanSistem({ health }: SystemHealthProps) {
    const isHealthy = health.status === 'HEALTHY';

    const handleRefresh = () => {
        router.reload({ only: ['health'] });
    };

    return (
        <AppLayout
            title="Kesehatan Sistem & Telemetri"
            subtitle="Pantau status database, ruang penyimpanan, runtime aplikasi, tata kelola akun, dan volume audit tanpa mengakses data pribadi pelanggan."
            headerActions={
                <div className="flex items-center gap-2">
                    <StatusBadge tone={isHealthy ? 'emerald' : 'rose'}>
                        {isHealthy ? 'Sistem Sehat' : 'Perlu Perhatian'}
                    </StatusBadge>
                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:bg-[#F8FAFC]"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Muat Ulang</span>
                    </button>
                </div>
            }
        >
            <Head title="Kesehatan Sistem" />

            {/* Privacy Banner */}
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-blue-200 bg-[#EFF6FF] px-4 py-3 text-xs text-[#1E40AF]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div>
                    <p className="font-bold">Mode Pemantauan Privasi Superadmin</p>
                    <p className="mt-0.5 leading-relaxed">
                        Halaman ini hanya menampilkan metrik agregat kesehatan infrastruktur dan volume aktivitas sistem tanpa mengekspos data pribadi (PII) pelanggan. Terakhir diperiksa:{' '}
                        <span className="font-mono font-semibold">
                            {formatTanggal(health.checked_at, { withTime: true })}
                        </span>
                    </p>
                </div>
            </div>

            {/* Primary KPI Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatTile
                    label="Status Database"
                    value={health.database.connected ? 'Terhubung' : 'Terputus'}
                    hint={`Latensi ${health.database.latency_ms} ms • MySQL ${health.database.version}`}
                    icon={<Database className="h-5 w-5" aria-hidden="true" />}
                    tone={health.database.connected ? 'emerald' : 'rose'}
                />
                <StatTile
                    label="Ruang Disk Storage"
                    value={`${health.storage.used_percent}%`}
                    hint={`Tersedia ${health.storage.free_space_mb.toLocaleString('id-ID')} MB • ${health.storage.writable ? 'Writable' : 'Read-Only'}`}
                    icon={<HardDrive className="h-5 w-5" aria-hidden="true" />}
                    tone={health.storage.used_percent < 85 ? 'brand' : 'amber'}
                />
                <StatTile
                    label="Total Pengguna Sistem"
                    value={`${health.accounts.active} / ${health.accounts.total}`}
                    hint={`${health.accounts.inactive} nonaktif • ${health.accounts.pending_invitations} undangan pending`}
                    icon={<Users className="h-5 w-5" aria-hidden="true" />}
                    tone="indigo"
                />
                <StatTile
                    label="Aktivitas Audit (24 Jam)"
                    value={health.audit_activity.last_24h_total}
                    hint={`7 hari terakhir: ${health.audit_activity.last_7d_total} entri • Failed jobs: ${health.table_counts.failed_jobs}`}
                    icon={<Activity className="h-5 w-5" aria-hidden="true" />}
                    tone={health.table_counts.failed_jobs === 0 ? 'emerald' : 'rose'}
                />
            </div>

            {/* Detail Grid */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Runtime & Infrastructure */}
                <section className="rounded-2xl border border-[#D8E2E6] bg-white p-5 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                    <div className="flex items-center gap-2">
                        <Server className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        <h2 className="text-sm font-bold text-[#0F172A]">
                            Runtime Aplikasi &amp; Infrastruktur
                        </h2>
                    </div>
                    <dl className="mt-4 divide-y divide-[#D8E2E6]/70 text-xs">
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Versi PHP / Laravel</dt>
                            <dd className="font-mono font-semibold text-[#0F172A]">
                                PHP {health.runtime.php_version} &bull; Laravel {health.runtime.laravel_version}
                            </dd>
                        </div>
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Environment &amp; Debug</dt>
                            <dd className="font-mono font-semibold text-[#0F172A]">
                                {health.runtime.app_env} (debug: {health.runtime.app_debug ? 'ON' : 'OFF'})
                            </dd>
                        </div>
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Zona Waktu Server</dt>
                            <dd className="font-mono font-semibold text-[#0F172A]">
                                {health.runtime.timezone}
                            </dd>
                        </div>
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Driver Cache &amp; Status</dt>
                            <dd className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0F172A]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>{health.runtime.cache_driver} ({health.runtime.cache_ok ? 'OK' : 'ERR'})</span>
                            </dd>
                        </div>
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Queue &amp; Antrean Gagal</dt>
                            <dd className="font-mono font-semibold text-[#0F172A]">
                                {health.runtime.queue_connection} &bull; Pending: {health.table_counts.pending_jobs} &bull; Failed: {health.table_counts.failed_jobs}
                            </dd>
                        </div>
                        <div className="flex justify-between py-2">
                            <dt className="text-[#5B697A]">Volume Data Inti</dt>
                            <dd className="font-mono font-semibold text-[#0F172A]">
                                {health.table_counts.transaksi} Nota &bull; {health.table_counts.audit_logs} Log Audit
                            </dd>
                        </div>
                    </dl>
                </section>

                {/* Account Governance per Role */}
                <section className="rounded-2xl border border-[#D8E2E6] bg-white p-5 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        <h2 className="text-sm font-bold text-[#0F172A]">
                            Distribusi Akun per Peran
                        </h2>
                    </div>
                    <div className="mt-4 space-y-2.5">
                        {ROLE_ORDER.map((roleKey) => {
                            const stat = health.accounts.by_role[roleKey] ?? {
                                total: 0,
                                active: 0,
                            };

                            return (
                                <div
                                    key={roleKey}
                                    className="flex items-center justify-between rounded-xl border border-[#D8E2E6] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                                >
                                    <RoleBadge role={roleKey} />
                                    <span className="font-mono font-bold tabular-nums text-[#0F172A]">
                                        {stat.active} Aktif / {stat.total} Total
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>

            {/* Top Audit Actions (24h, Zero PII) */}
            <section className="mt-5 rounded-2xl border border-[#D8E2E6] bg-white p-5 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                <h2 className="text-sm font-bold text-[#0F172A]">
                    Ringkasan Aktivitas Audit 24 Jam Terakhir (Agregat Tanpa PII)
                </h2>
                {health.audit_activity.top_actions_24h.length === 0 ? (
                    <p className="mt-3 text-xs text-[#5B697A]">
                        Belum ada aktivitas audit tercatat dalam 24 jam terakhir.
                    </p>
                ) : (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {health.audit_activity.top_actions_24h.map((item) => (
                            <div
                                key={item.action}
                                className="flex items-center justify-between rounded-xl border border-[#D8E2E6] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                            >
                                <span className="font-semibold text-[#0F172A]">
                                    {formatAuditAction(item.action)}
                                </span>
                                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono font-bold text-[#2563EB]">
                                    {item.total}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
