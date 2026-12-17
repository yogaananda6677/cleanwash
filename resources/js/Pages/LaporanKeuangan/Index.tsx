import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Download,
    Filter,
    Printer,
    RotateCcw,
    Truck,
    Wallet,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import CleanWashLogo from '@/Components/CleanWashLogo';
import StatTile from '@/Components/StatTile';
import {
    PaymentStatusBadge,
    TransactionStatusBadge,
} from '@/Components/StatusBadge';
import AppLayout from '@/Layouts/AppLayout';
import { formatRupiah, formatTanggal, parseDecimalToCents } from '@/lib/format';
import type { LaporanKeuanganProps, StatusPembayaran } from '@/types';

export default function LaporanKeuanganIndex({ report }: LaporanKeuanganProps) {
    const { filters, summary, breakdown_layanan, items } = report;

    const [tanggalDari, setTanggalDari] = useState(filters.tanggal_dari ?? '');
    const [tanggalSampai, setTanggalSampai] = useState(
        filters.tanggal_sampai ?? '',
    );
    const [statusPembayaran, setStatusPembayaran] = useState<
        StatusPembayaran | ''
    >(filters.status_pembayaran ?? '');

    const handleFilterSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/laporan-keuangan',
            {
                tanggal_dari: tanggalDari || undefined,
                tanggal_sampai: tanggalSampai || undefined,
                status_pembayaran: statusPembayaran || undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const handleReset = () => {
        setTanggalDari('');
        setTanggalSampai('');
        setStatusPembayaran('');
        router.get(
            '/laporan-keuangan',
            {},
            { preserveState: true, replace: true },
        );
    };

    const hasFilters =
        filters.tanggal_dari !== '' ||
        filters.tanggal_sampai !== '' ||
        filters.status_pembayaran !== '';

    const exportParams = new URLSearchParams();
    if (tanggalDari) exportParams.set('tanggal_dari', tanggalDari);
    if (tanggalSampai) exportParams.set('tanggal_sampai', tanggalSampai);
    if (statusPembayaran) exportParams.set('status_pembayaran', statusPembayaran);
    const exportUrl = `/laporan-keuangan/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`;

    const totalKasCents = Math.max(0, parseDecimalToCents(summary.total_kas_masuk));
    const pctTunai =
        totalKasCents > 0
            ? Math.round((parseDecimalToCents(summary.total_kas_tunai_loket) / totalKasCents) * 100)
            : 0;
    const pctQris =
        totalKasCents > 0
            ? Math.round((parseDecimalToCents(summary.total_kas_qris) / totalKasCents) * 100)
            : 0;
    const pctTransfer =
        totalKasCents > 0
            ? Math.round((parseDecimalToCents(summary.total_kas_transfer_bank) / totalKasCents) * 100)
            : 0;
    const pctCod =
        totalKasCents > 0
            ? Math.max(0, 100 - pctTunai - pctQris - pctTransfer)
            : 0;

    return (
        <AppLayout
            title="Laporan Keuangan"
            subtitle="Sistem informasi keuangan terintegrasi: omzet layanan, ongkir, voucher, kompensasi, kas masuk, COD kurir, dan piutang."
            headerActions={
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <a
                        href={exportUrl}
                        className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#7C8C9D] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:bg-[#F8FAFC]"
                    >
                        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Ekspor CSV</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1D4ED8]"
                    >
                        <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Cetak Laporan</span>
                    </button>
                </div>
            }
        >
            <Head title="Laporan Keuangan" />

            {/* Kop Laporan Resmi Khusus Mode Cetak A4 */}
            <header className="mb-5 hidden items-center justify-between border-b-2 border-[#0B132B] pb-4 print:flex">
                <div className="flex items-center gap-3">
                    <CleanWashLogo variant="mark" theme="light" size="md" />
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#2563EB]">
                            Laporan Keuangan Resmi
                        </p>
                        <h1 className="text-lg font-extrabold text-[#0F172A]">
                            CleanWash Laundry — Sistem Informasi Keuangan
                        </h1>
                    </div>
                </div>
                <div className="text-right text-xs text-[#475569]">
                    <p className="font-semibold text-[#0F172A]">
                        Periode:{' '}
                        {filters.tanggal_dari || filters.tanggal_sampai
                            ? `${filters.tanggal_dari || 'Awal'} s.d. ${filters.tanggal_sampai || 'Sekarang'}`
                            : 'Semua Periode'}
                    </p>
                    <p className="mt-0.5 text-[11px]">
                        Dicetak: {formatTanggal(new Date().toISOString(), { withTime: true })}
                    </p>
                </div>
            </header>

            {/* Filter Bar */}
            <form
                onSubmit={handleFilterSubmit}
                className="rounded-2xl border border-[#D8E2E6] bg-white p-4 shadow-[0_1px_2px_rgba(15,41,51,0.04)] print:hidden"
            >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                    <div>
                        <label
                            htmlFor="filter-tanggal-dari"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
                        >
                            Dari Tanggal
                        </label>
                        <input
                            id="filter-tanggal-dari"
                            type="date"
                            value={tanggalDari}
                            onChange={(e) => setTanggalDari(e.target.value)}
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="filter-tanggal-sampai"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
                        >
                            Sampai Tanggal
                        </label>
                        <input
                            id="filter-tanggal-sampai"
                            type="date"
                            value={tanggalSampai}
                            onChange={(e) => setTanggalSampai(e.target.value)}
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor="filter-status-bayar"
                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
                        >
                            Status Pembayaran
                        </label>
                        <select
                            id="filter-status-bayar"
                            value={statusPembayaran}
                            onChange={(e) =>
                                setStatusPembayaran(
                                    e.target.value as StatusPembayaran | '',
                                )
                            }
                            className="mt-1.5 block min-h-[2.5rem] w-full rounded-xl border border-[#7C8C9D] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        >
                            <option value="">Semua Status</option>
                            <option value="BELUM_BAYAR">Belum Bayar</option>
                            <option value="DP">DP</option>
                            <option value="BELUM_LUNAS">Belum Lunas</option>
                            <option value="LUNAS">Lunas</option>
                        </select>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="submit"
                            className="inline-flex min-h-[2.5rem] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
                        >
                            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Terapkan</span>
                        </button>
                        {hasFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex min-h-[2.5rem] items-center justify-center gap-1 rounded-xl border border-[#7C8C9D] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
                            >
                                <RotateCcw
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {/* Primary Financial KPI Tiles */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatTile
                    label="Total Omzet Bersih"
                    value={formatRupiah(summary.total_tagihan_netto)}
                    hint={`${summary.jumlah_transaksi_aktif} nota aktif + ${summary.jumlah_transaksi_dibatalkan} batal`}
                    icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
                    tone="brand"
                />
                <StatTile
                    label="Total Kas Masuk"
                    value={formatRupiah(summary.total_kas_masuk)}
                    hint={`DP ${formatRupiah(summary.total_kas_dp)} • Pelunasan ${formatRupiah(summary.total_kas_pelunasan)}`}
                    icon={<ArrowUpRight className="h-5 w-5" aria-hidden="true" />}
                    tone="emerald"
                />
                <StatTile
                    label="Piutang Berjalan"
                    value={formatRupiah(summary.total_piutang_berjalan)}
                    hint={`${summary.jumlah_nota_piutang} nota belum lunas (KK-06: ${formatRupiah(summary.total_piutang_paylater_diambil)})`}
                    icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
                    tone="amber"
                />
                <StatTile
                    label="Pengembalian & Kompensasi"
                    value={formatRupiah(summary.total_pengembalian_pelanggan)}
                    hint={`Potongan insiden ${formatRupiah(summary.total_kompensasi_dipotong)}`}
                    icon={<ArrowDownRight className="h-5 w-5" aria-hidden="true" />}
                    tone="rose"
                />
            </div>

            {/* Structured Financial Summary: Revenue Structure & Cash Reconciliation */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Komponen Pendapatan & Pengurang */}
                <section className="rounded-2xl border border-[#D8E2E6] bg-white p-5 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                    <h2 className="text-sm font-bold text-[#0F172A]">
                        Struktur Pendapatan &amp; Pengurang Tagihan
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5B697A]">
                        Integrasi subtotal layanan, ongkir pengantaran, voucher, kompensasi insiden, dan biaya pembatalan.
                    </p>
                    <dl className="mt-4 space-y-2.5 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pendapatan Kotor Layanan Laundry
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                                {formatRupiah(summary.pendapatan_layanan)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pendapatan Biaya Pengantaran ({summary.jumlah_transaksi_diantar} nota diantar)
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-sky-700">
                                +{formatRupiah(summary.pendapatan_ongkir)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pendapatan Biaya Pembatalan (Pasca Cuci KK-08)
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                                +{formatRupiah(summary.pendapatan_biaya_pembatalan)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Total Potongan Voucher Diskon
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-emerald-700">
                                -{formatRupiah(summary.total_potongan_voucher)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Total Kompensasi Insiden Dipotong ke Tagihan
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-rose-700">
                                -{formatRupiah(summary.total_kompensasi_dipotong)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3 border-t border-[#D8E2E6] pt-2.5 text-sm">
                            <dt className="font-bold text-[#0F172A]">
                                Total Tagihan Netto (Omzet Bersih)
                            </dt>
                            <dd className="font-mono font-extrabold tabular-nums text-[#2563EB]">
                                {formatRupiah(summary.total_tagihan_netto)}
                            </dd>
                        </div>
                    </dl>
                </section>

                {/* Rekonsiliasi Arus Kas & Setoran COD Kurir */}
                <section className="rounded-2xl border border-[#D8E2E6] bg-white p-5 shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-bold text-[#0F172A]">
                                Rekonsiliasi Kas Masuk &amp; Setoran COD Kurir
                            </h2>
                            <p className="mt-0.5 text-xs text-[#5B697A]">
                                Pemisahan kas tunai loket dan kas COD yang ditagih kurir di lapangan.
                            </p>
                        </div>
                        <Truck className="h-5 w-5 text-[#5B697A]" aria-hidden="true" />
                    </div>
                    <dl className="mt-4 space-y-2.5 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pembayaran Tunai di Loket Kasir
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                                {formatRupiah(summary.total_kas_tunai_loket)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pembayaran Non-Tunai — QRIS
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-indigo-700">
                                {formatRupiah(summary.total_kas_qris)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pembayaran Non-Tunai — Transfer Bank
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-indigo-700">
                                {formatRupiah(summary.total_kas_transfer_bank)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-[#475569]">
                                Pembayaran COD via Kurir Pengantaran
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-[#0F172A]">
                                {formatRupiah(summary.total_kas_cod_kurir)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3 border-t border-[#D8E2E6] pt-2.5 text-xs">
                            <dt className="font-semibold text-[#0F172A]">
                                Total Arus Kas Masuk
                            </dt>
                            <dd className="font-mono font-bold tabular-nums text-[#065F46]">
                                {formatRupiah(summary.total_kas_masuk)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3 text-xs">
                            <dt className="text-[#475569]">
                                Kas Keluar — Pengembalian Dana (Refund Dicairkan)
                            </dt>
                            <dd className="font-mono font-semibold tabular-nums text-rose-700">
                                -{formatRupiah(summary.total_refund_dicairkan)}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3 border-t border-[#D8E2E6] pt-2.5 text-sm">
                            <dt className="font-bold text-[#0F172A]">
                                Saldo Kas Bersih (Kas Masuk &minus; Refund)
                            </dt>
                            <dd className="font-mono font-extrabold tabular-nums text-[#065F46]">
                                {formatRupiah(summary.saldo_kas_bersih)}
                            </dd>
                        </div>
                    </dl>

                    {totalKasCents > 0 && (
                        <div className="mt-4">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-[#475569]">
                                <span>Proporsi Kanal Pembayaran Masuk</span>
                                <span className="font-mono">100%</span>
                            </div>
                            <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                {pctTunai > 0 && (
                                    <div
                                        style={{ width: `${pctTunai}%` }}
                                        className="bg-[#2563EB]"
                                        title={`Tunai Loket: ${pctTunai}%`}
                                    />
                                )}
                                {pctQris > 0 && (
                                    <div
                                        style={{ width: `${pctQris}%` }}
                                        className="bg-indigo-500"
                                        title={`QRIS: ${pctQris}%`}
                                    />
                                )}
                                {pctTransfer > 0 && (
                                    <div
                                        style={{ width: `${pctTransfer}%` }}
                                        className="bg-sky-500"
                                        title={`Transfer Bank: ${pctTransfer}%`}
                                    />
                                )}
                                {pctCod > 0 && (
                                    <div
                                        style={{ width: `${pctCod}%` }}
                                        className="bg-emerald-500"
                                        title={`COD Kurir: ${pctCod}%`}
                                    />
                                )}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-medium text-[#5B697A]">
                                <span className="inline-flex items-center gap-1">
                                    <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                                    Tunai {pctTunai}%
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <span className="h-2 w-2 rounded-full bg-indigo-500" />
                                    QRIS {pctQris}%
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                                    Transfer {pctTransfer}%
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    COD {pctCod}%
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="mt-4 rounded-xl border border-[#D8E2E6] bg-[#F8FAFC] p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                            Status Rekonsiliasi Setoran Kas COD Kurir
                        </p>
                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                            <div className="rounded-lg bg-emerald-50 p-2 ring-1 ring-emerald-200">
                                <span className="block text-[10px] font-semibold text-emerald-800">
                                    Tervalidasi Kasir
                                </span>
                                <span className="mt-0.5 block font-mono font-bold text-emerald-900">
                                    {formatRupiah(summary.setoran_cod.tervalidasi)}
                                </span>
                            </div>
                            <div className="rounded-lg bg-amber-50 p-2 ring-1 ring-amber-200">
                                <span className="block text-[10px] font-semibold text-amber-800">
                                    Menunggu Validasi
                                </span>
                                <span className="mt-0.5 block font-mono font-bold text-amber-900">
                                    {formatRupiah(summary.setoran_cod.menunggu_validasi)}
                                </span>
                            </div>
                            <div className="rounded-lg bg-rose-50 p-2 ring-1 ring-rose-200">
                                <span className="block text-[10px] font-semibold text-rose-800">
                                    Belum Disetor
                                </span>
                                <span className="mt-0.5 block font-mono font-bold text-rose-900">
                                    {formatRupiah(summary.setoran_cod.belum_disetor)}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* Breakdown per Jenis Layanan */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-[#D8E2E6] bg-white shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                <div className="border-b border-[#D8E2E6] bg-[#F8FAFC] px-5 py-3.5">
                    <h2 className="text-sm font-bold text-[#0F172A]">
                        Performa Pendapatan per Jenis Layanan
                    </h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#D8E2E6] text-left text-xs">
                        <thead className="bg-white text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                            <tr>
                                <th scope="col" className="px-5 py-3">
                                    Layanan
                                </th>
                                <th scope="col" className="px-5 py-3 text-right">
                                    Jumlah Nota
                                </th>
                                <th scope="col" className="px-5 py-3 text-right">
                                    Total Kuantitas
                                </th>
                                <th scope="col" className="px-5 py-3 text-right">
                                    Subtotal Kotor
                                </th>
                                <th scope="col" className="px-5 py-3 text-right">
                                    Total Tagihan Netto
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D8E2E6]/70">
                            {breakdown_layanan.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-6 text-center text-[#5B697A]"
                                    >
                                        Belum ada transaksi aktif pada rentang filter ini.
                                    </td>
                                </tr>
                            ) : (
                                breakdown_layanan.map((row) => (
                                    <tr key={row.id_layanan} className="hover:bg-[#F8FAFC]">
                                        <td className="px-5 py-3 font-semibold text-[#0F172A]">
                                            {row.nama_layanan}
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                                            {row.jumlah_transaksi}
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono tabular-nums text-[#475569]">
                                            {row.total_kuantitas} {row.satuan}
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                                            {formatRupiah(row.total_subtotal)}
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-[#2563EB]">
                                            {formatRupiah(row.total_netto)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Rincian Transaksi Keuangan */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-[#D8E2E6] bg-white shadow-[0_1px_2px_rgba(15,41,51,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E2E6] bg-[#F8FAFC] px-5 py-3.5">
                    <h2 className="text-sm font-bold text-[#0F172A]">
                        Buku Besar Rincian Transaksi Keuangan ({items.length} nota)
                    </h2>
                    <Link
                        href="/audit"
                        className="text-xs font-semibold text-[#2563EB] hover:underline print:hidden"
                    >
                        Lihat Audit Trail &amp; Piutang &rarr;
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#D8E2E6] text-left text-xs">
                        <thead className="bg-white text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                            <tr>
                                <th scope="col" className="px-4 py-3">
                                    Nomor Nota &amp; Tanggal
                                </th>
                                <th scope="col" className="px-4 py-3">
                                    Pelanggan &amp; Layanan
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                    Subtotal + Ongkir
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                    Potongan / Batal
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                    Tagihan Netto
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                    Dibayar / Sisa
                                </th>
                                <th scope="col" className="px-4 py-3">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D8E2E6]/70">
                            {items.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-8 text-center text-[#5B697A]"
                                    >
                                        Tidak ada transaksi ditemukan untuk filter ini.
                                    </td>
                                </tr>
                            ) : (
                                items.map((item) => {
                                    const hasOngkir =
                                        parseDecimalToCents(item.biaya_ongkir) > 0;
                                    const hasVoucher =
                                        parseDecimalToCents(item.nilai_voucher) > 0;
                                    const hasKompensasi =
                                        parseDecimalToCents(item.total_kompensasi) > 0;
                                    const hasBatal =
                                        parseDecimalToCents(item.biaya_pembatalan) > 0;

                                    return (
                                        <tr
                                            key={item.nomor_nota}
                                            className="align-top hover:bg-[#F8FAFC]"
                                        >
                                            <td className="whitespace-nowrap px-4 py-3">
                                                <Link
                                                    href={`/transaksi/${item.nomor_nota}`}
                                                    className="font-mono font-bold text-[#2563EB] hover:underline"
                                                >
                                                    {item.nomor_nota}
                                                </Link>
                                                <p className="mt-0.5 text-[11px] tabular-nums text-[#5B697A]">
                                                    {item.tanggal_penerimaan
                                                        ? formatTanggal(
                                                              item.tanggal_penerimaan,
                                                              { withTime: true },
                                                          )
                                                        : '—'}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-[#0F172A]">
                                                    {item.pelanggan_nama}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#475569]">
                                                    {item.layanan_nama} ({item.kuantitas}{' '}
                                                    {item.satuan}) &bull;{' '}
                                                    {item.metode_pengambilan === 'DIANTAR'
                                                        ? 'Diantar Kurir'
                                                        : 'Ambil Sendiri'}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                                                <p className="text-[#0F172A]">
                                                    {formatRupiah(item.subtotal_layanan)}
                                                </p>
                                                {hasOngkir && (
                                                    <p className="mt-0.5 text-[11px] text-sky-700">
                                                        Ongkir +{formatRupiah(item.biaya_ongkir)}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[11px] tabular-nums">
                                                {hasVoucher && (
                                                    <p className="text-emerald-700">
                                                        Voucher -{formatRupiah(item.nilai_voucher)}
                                                    </p>
                                                )}
                                                {hasKompensasi && (
                                                    <p className="text-rose-700">
                                                        Komp. -{formatRupiah(item.total_kompensasi)}
                                                    </p>
                                                )}
                                                {hasBatal && (
                                                    <p className="text-rose-800">
                                                        Batal +{formatRupiah(item.biaya_pembatalan)}
                                                    </p>
                                                )}
                                                {!hasVoucher && !hasKompensasi && !hasBatal && (
                                                    <span className="text-[#5B697A]">—</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold tabular-nums text-[#0F172A]">
                                                {formatRupiah(item.total_harga)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums">
                                                <p className="text-[#2563EB]">
                                                    {formatRupiah(item.total_dibayar)}
                                                </p>
                                                <p className="mt-0.5 text-[11px] font-semibold text-[#78350F]">
                                                    Sisa: {formatRupiah(item.sisa_tagihan)}
                                                </p>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">
                                                <div className="flex flex-col items-start gap-1">
                                                    <PaymentStatusBadge
                                                        status={item.status_pembayaran}
                                                    />
                                                    <TransactionStatusBadge
                                                        status={item.status_transaksi}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </AppLayout>
    );
}
