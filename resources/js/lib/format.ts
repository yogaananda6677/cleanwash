import type { KeyboardEvent } from 'react';
import type {
    EligibleInsidenTransaksiOption,
    JenisInsiden,
    StatusItemPengantaran,
    StatusKonfirmasiInsiden,
    StatusPembayaran,
    StatusPengantaran,
    TahapProduksiCode,
    TransaksiDetail,
} from '@/types';

const SCALE = 100;

/**
 * Parse a decimal string or number (up to 2 decimal places) into integer cents
 * without IEEE-754 floating-point drift. Returns 0 when input is empty or invalid.
 */
export function parseDecimalToCents(value: string | number | null | undefined): number {
    if (value === null || value === undefined) {
        return 0;
    }

    if (typeof value === 'number') {
        if (!Number.isFinite(value)) {
            return 0;
        }

        return Math.round(value * SCALE);
    }

    const trimmed = value.trim().replaceAll(',', '.');
    if (trimmed === '') {
        return 0;
    }

    const match = /^([+-])?(\d+)(?:\.(\d*))?$/.exec(trimmed);
    if (!match) {
        return 0;
    }

    const sign = match[1] === '-' ? -1 : 1;
    const whole = Number.parseInt(match[2], 10);
    const rawFrac = match[3] ?? '';
    const fracPadded = rawFrac.slice(0, 2).padEnd(2, '0');
    let frac = Number.parseInt(fracPadded, 10);

    // Half-up round if more than 2 fractional digits are typed temporarily
    if (rawFrac.length > 2 && Number.parseInt(rawFrac[2], 10) >= 5) {
        frac += 1;
    }

    const cents = whole * SCALE + frac;
    return cents === 0 ? 0 : sign * cents;
}

/**
 * Format integer cents into a fixed 2-decimal string suitable for backend decimal inputs.
 */
export function centsToDecimalString(cents: number): string {
    const rounded = Math.round(cents);
    if (rounded === 0) {
        return '0.00';
    }

    const sign = rounded < 0 ? '-' : '';
    const abs = Math.abs(rounded);
    const whole = Math.floor(abs / SCALE);
    const fraction = abs % SCALE;

    return `${sign}${whole}.${String(fraction).padStart(2, '0')}`;
}

/**
 * Format a numeric/decimal value as Indonesian Rupiah (e.g. "Rp 12.500" or "Rp 12.500,50").
 */
export function formatRupiah(value: string | number | null | undefined): string {
    const cents = parseDecimalToCents(value);
    const isNegative = cents < 0;
    const absCents = Math.abs(cents);
    const whole = Math.floor(absCents / SCALE);
    const fraction = absCents % SCALE;

    const wholeFormatted = new Intl.NumberFormat('id-ID').format(whole);
    const formatted =
        fraction === 0
            ? `Rp ${wholeFormatted}`
            : `Rp ${wholeFormatted},${String(fraction).padStart(2, '0')}`;

    return isNegative ? `-${formatted}` : formatted;
}

const BULAN_ID = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
] as const;

/**
 * Format ISO timestamp or YYYY-MM-DD date string into readable Asia/Jakarta Indonesian date.
 */
export function formatTanggal(
    iso: string | null | undefined,
    options: { withTime?: boolean } = {},
): string {
    if (!iso) {
        return '—';
    }

    const trimmed = iso.trim();
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

    if (dateOnlyMatch && !options.withTime) {
        const year = Number.parseInt(dateOnlyMatch[1], 10);
        const monthIdx = Number.parseInt(dateOnlyMatch[2], 10) - 1;
        const day = Number.parseInt(dateOnlyMatch[3], 10);

        if (monthIdx >= 0 && monthIdx < BULAN_ID.length) {
            return `${day} ${BULAN_ID[monthIdx]} ${year}`;
        }
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
        return trimmed;
    }

    const dateFormatter = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

    if (!options.withTime) {
        return dateFormatter.format(parsed);
    }

    const timeFormatter = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });

    return `${dateFormatter.format(parsed)}, ${timeFormatter.format(parsed)} WIB`;
}

/**
 * Multiply a 2-decimal quantity by a 2-decimal unit price in integer cents (matching DecimalMoney::multiplyQuantity).
 */
export function calculateMultiplyQuantityCents(
    quantity: string | number,
    unitPrice: string | number,
): number {
    const qtyCents = Math.max(0, parseDecimalToCents(quantity));
    const priceCents = Math.max(0, parseDecimalToCents(unitPrice));

    const qtyWhole = Math.floor(qtyCents / SCALE);
    const qtyFrac = qtyCents % SCALE;
    const wholeCents = qtyWhole * priceCents;
    const fracCents = Math.floor((qtyFrac * priceCents + 50) / SCALE);

    return wholeCents + fracCents;
}

/**
 * Calculate a non-negative integer percentage in integer cents (matching DecimalMoney::percentage).
 */
export function calculatePercentageCents(
    amount: string | number,
    percent: number,
): number {
    const amountCents = Math.max(0, parseDecimalToCents(amount));
    const normalizedPercent = Math.max(0, Math.trunc(percent));

    if (amountCents === 0 || normalizedPercent === 0) {
        return 0;
    }

    return Math.floor((amountCents * normalizedPercent + 50) / SCALE);
}

export interface PreviewTotalsResult {
    subtotalCents: number;
    voucherCents: number;
    totalCents: number;
    dpCents: number;
    sisaCents: number;
    ongkirCents?: number;
    subtotalDecimal: string;
    voucherDecimal: string;
    ongkirDecimal?: string;
    totalDecimal: string;
    dpDecimal: string;
    sisaDecimal: string;
    isOverpaid: boolean;
    previewStatus: StatusPembayaran;
}

/**
 * Calculate live cashier preview totals using integer-scaled cents (matching App\Support\DecimalMoney).
 * Official final amounts are always computed and persisted by the Laravel backend service layer.
 */
export function calculatePreviewTotals(params: {
    quantity: string | number;
    unitPrice: string | number;
    voucherDiscount?: string | number;
    nominalDp?: string | number;
    biayaOngkir?: string | number;
}): PreviewTotalsResult {
    const subtotalCents = calculateMultiplyQuantityCents(
        params.quantity,
        params.unitPrice,
    );

    const voucherCents = Math.max(0, parseDecimalToCents(params.voucherDiscount ?? '0'));
    const ongkirCents = Math.max(0, parseDecimalToCents(params.biayaOngkir ?? '0'));
    const totalCents = Math.max(0, subtotalCents + ongkirCents - voucherCents);
    const dpCents = Math.max(0, parseDecimalToCents(params.nominalDp ?? '0'));
    const isOverpaid = dpCents > totalCents;
    const sisaCents = Math.max(0, totalCents - dpCents);

    let previewStatus: StatusPembayaran = 'BELUM_BAYAR';
    if (totalCents === 0 || dpCents >= totalCents) {
        previewStatus = 'LUNAS';
    } else if (dpCents > 0) {
        previewStatus = 'DP';
    }

    return {
        subtotalCents,
        voucherCents,
        totalCents,
        dpCents,
        sisaCents,
        ongkirCents,
        subtotalDecimal: centsToDecimalString(subtotalCents),
        voucherDecimal: centsToDecimalString(voucherCents),
        ongkirDecimal: centsToDecimalString(ongkirCents),
        totalDecimal: centsToDecimalString(totalCents),
        dpDecimal: centsToDecimalString(dpCents),
        sisaDecimal: centsToDecimalString(sisaCents),
        isOverpaid,
        previewStatus,
    };
}

export function hitungJarakKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) *
            Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
}

const JENIS_INSIDEN_LABELS: Record<JenisInsiden, string> = {
    RUSAK: 'Kerusakan Pakaian',
    HILANG: 'Kehilangan Pakaian',
};

export function formatJenisInsiden(jenis: JenisInsiden | string): string {
    return JENIS_INSIDEN_LABELS[jenis as JenisInsiden] ?? jenis;
}

const STATUS_KONFIRMASI_LABELS: Record<StatusKonfirmasiInsiden, string> = {
    MENUNGGU_KONFIRMASI: 'Menunggu Konfirmasi',
    TERKONFIRMASI: 'Terkonfirmasi',
};

export function formatStatusKonfirmasi(
    status: StatusKonfirmasiInsiden | string,
): string {
    return STATUS_KONFIRMASI_LABELS[status as StatusKonfirmasiInsiden] ?? status;
}

const TAHAP_PRODUKSI_LABELS: Record<TahapProduksiCode, string> = {
    DITERIMA: 'Diterima',
    DICUCI: 'Dicuci',
    DIKERINGKAN: 'Dikeringkan',
    DISETRIKA: 'Disetrika',
    SELESAI: 'Selesai',
};

export function formatTahapProduksi(tahap: TahapProduksiCode | string): string {
    return TAHAP_PRODUKSI_LABELS[tahap as TahapProduksiCode] ?? tahap;
}

const STATUS_PENGANTARAN_LABELS: Record<StatusPengantaran, string> = {
    DIJADWALKAN: 'Dijadwalkan',
    BERJALAN: 'Berjalan',
    SELESAI: 'Selesai',
};

export function formatStatusPengantaran(
    status: StatusPengantaran | string,
): string {
    return (
        STATUS_PENGANTARAN_LABELS[status as StatusPengantaran] ?? status
    );
}

const STATUS_ITEM_PENGANTARAN_LABELS: Record<StatusItemPengantaran, string> = {
    MENUNGGU: 'Menunggu',
    DIAMBIL: 'Diambil',
    DALAM_PERJALANAN: 'Dalam Perjalanan',
    DITERIMA: 'Diterima',
    GAGAL: 'Gagal',
};

export function formatStatusItemPengantaran(
    status: StatusItemPengantaran | string,
): string {
    return (
        STATUS_ITEM_PENGANTARAN_LABELS[status as StatusItemPengantaran] ??
        status
    );
}

/**
 * Return today's YYYY-MM-DD calendar date in Asia/Jakarta timezone for date inputs.
 */
export function getTodayJakartaDateString(): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
    TRANSAKSI_CREATED: 'Transaksi Dibuat',
    TIMBANG_ULANG: 'Penimbangan Ulang (KK-01)',
    PRODUKSI_STATUS_UPDATED: 'Status Produksi Diperbarui',
    LAYANAN_CHANGED: 'Layanan Diubah (KK-02)',
    METODE_PENGAMBILAN_CHANGED: 'Metode Pengambilan Diubah',
    TRANSAKSI_CANCELLED: 'Transaksi Dibatalkan (KK-08)',
    INSIDEN_REPORTED: 'Insiden Dilaporkan',
    KOMPENSASI_CONFIRMED: 'Kompensasi Dikonfirmasi',
    PELUNASAN_RECORDED: 'Pelunasan Dicatat',
    REFUND_DISBURSED: 'Pengembalian Dana Dicairkan',
    SERAH_TERIMA: 'Serah Terima Pakaian',
    PENGANTARAN_CREATED: 'Jadwal Pengantaran Dibuat',
    PENGANTARAN_STARTED: 'Pengantaran Dimulai',
    ITEM_PENGANTARAN_UPDATED: 'Status Item Pengantaran',
    PENGANTARAN_RESCHEDULED: 'Pengantaran Dijadwalkan Ulang (KK-07)',
    COD_PAYMENT_AND_HANDOVER: 'Pembayaran COD & Serah Terima Kurir',
    CASH_SETTLEMENT_SUBMITTED: 'Setoran Kas COD Diajukan',
    CASH_RECONCILIATION_VALIDATED: 'Setoran Kas COD Divalidasi Kasir',
    STAFF_STATUS_TOGGLED: 'Status Aktif Staf Diubah',
    STAFF_CREATED_DIRECTLY: 'Akun Staf Ditambahkan Langsung',
};

export function formatAuditAction(action: string): string {
    return AUDIT_ACTION_LABELS[action] ?? action.replaceAll('_', ' ');
}

export interface CompensationPreviewResult {
    basisCents: number;
    multiplier: number;
    estimasiCents: number;
    estimasiDecimal: string;
}

/**
 * Preview deterministic incident compensation using integer cents (matching KompensasiService::estimateCompensation).
 * Official persisted compensation is always calculated by the backend service layer.
 */
export function estimateCompensationPreview(params: {
    subtotalLayanan: string | number;
    itemJumlahPotong: number;
    totalPotongNota: number;
    jenisInsiden: JenisInsiden;
}): CompensationPreviewResult {
    const subtotalCents = Math.max(0, parseDecimalToCents(params.subtotalLayanan));
    const itemPotong = Math.max(0, Math.trunc(params.itemJumlahPotong));
    const denominator = Math.max(1, Math.trunc(params.totalPotongNota));
    const halfDenom = Math.floor(denominator / 2);
    const proratedCents = Math.floor(
        (subtotalCents * itemPotong + halfDenom) / denominator,
    );
    const basisCents = Math.max(SCALE, proratedCents);
    const multiplier = params.jenisInsiden === 'HILANG' ? 10 : 5;
    const estimasiCents = basisCents * multiplier;

    return {
        basisCents,
        multiplier,
        estimasiCents,
        estimasiDecimal: centsToDecimalString(estimasiCents),
    };
}

/**
 * Convert a TransaksiDetail record into EligibleInsidenTransaksiOption for shared incident modals.
 */
export function toEligibleInsidenOption(
    transaksi: TransaksiDetail,
): EligibleInsidenTransaksiOption {
    const totalPotong = Math.max(
        1,
        transaksi.detail_pakaian.reduce(
            (sum, item) => sum + item.jumlah_potong,
            0,
        ),
    );

    return {
        nomor_nota: transaksi.nomor_nota,
        status_transaksi: transaksi.status_transaksi,
        pelanggan_nama: transaksi.pelanggan.nama,
        layanan_nama: transaksi.layanan.nama_layanan,
        subtotal_layanan: transaksi.subtotal_layanan,
        total_potong: totalPotong,
        detail_pakaian: transaksi.detail_pakaian,
    };
}

/**
 * Intercepts keyboard input to strictly block non-numeric characters before they reach the input.
 * - In integer mode: allows only digits 0-9.
 * - In decimal mode: allows digits 0-9 and at most one dot (.) or comma (,).
 * - Always preserves editing & navigation keys (Backspace, Delete, Tab, Arrows, Ctrl/Cmd shortcuts).
 */
export function handleNumericKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    options?: { allowDecimal?: boolean },
): void {
    const { allowDecimal = false } = options ?? {};

    // 1. Allow navigation & editing keys
    if (
        event.key === 'Backspace' ||
        event.key === 'Delete' ||
        event.key === 'Tab' ||
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        // Allow clipboard & undo/redo shortcuts: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z
        ((event.ctrlKey || event.metaKey) &&
            ['a', 'c', 'v', 'x', 'z'].includes(event.key.toLowerCase()))
    ) {
        return;
    }

    // 2. Allow decimal point if enabled and not already in value
    if (allowDecimal && (event.key === '.' || event.key === ',')) {
        const inputVal = event.currentTarget.value;
        if (!inputVal.includes('.') && !inputVal.includes(',')) {
            return;
        }
    }

    // 3. Allow digit keys 0-9
    if (/^[0-9]$/.test(event.key)) {
        return;
    }

    // 4. Block all other keys (letters like 'j', 'e', '+', '-', special characters, etc.)
    event.preventDefault();
}

/**
 * Sanitizes input string to keep only valid integer or decimal format (strips letters, symbols, extra dots).
 */
export function sanitizeNumericInput(
    value: string,
    options?: { allowDecimal?: boolean; maxDecimals?: number },
): string {
    const { allowDecimal = false, maxDecimals = 2 } = options ?? {};

    if (!allowDecimal) {
        return value.replace(/[^0-9]/g, '');
    }

    // Normalize comma to period
    let normalized = value.replace(/,/g, '.');

    // Remove any character that is not a digit or period
    normalized = normalized.replace(/[^0-9.]/g, '');

    // Allow only one decimal point
    const parts = normalized.split('.');
    if (parts.length > 2) {
        normalized = parts[0] + '.' + parts.slice(1).join('');
    }

    // Truncate decimal places if maxDecimals specified
    if (maxDecimals !== undefined && parts.length >= 2) {
        normalized = parts[0] + '.' + parts[1].slice(0, maxDecimals);
    }

    return normalized;
}

export interface ItemTerminology {
    sectionTitle: string;
    sectionSubtitle: string;
    itemLabel: string;
    itemPlaceholder: string;
    qtyLabel: string;
    unitLabel: string;
    defaultJenis: string;
}

/**
 * Returns dynamic, context-aware terminology for items based on the selected laundry service.
 * Adapts between Footwear (Sepatu / pasang), Bedding (Sprei / lembar), Suits (Stel), and General Apparel.
 */
export function getItemTerminology(
    layanan?: {
        nama_layanan?: string;
        satuan?: string;
    } | null,
): ItemTerminology {
    const nama = (layanan?.nama_layanan ?? '').toLowerCase();
    const satuan = (layanan?.satuan ?? '').toLowerCase();

    if (nama.includes('sepatu') || satuan === 'pasang') {
        return {
            sectionTitle: 'Rincian Sepatu / Alas Kaki yang Diterima',
            sectionSubtitle:
                'Catat rincian fisik sepatu (merk, model, warna) untuk identifikasi pencucian dan perlindungan klaim insiden.',
            itemLabel: 'Merk / Jenis Sepatu',
            itemPlaceholder: 'mis. Sepatu Sneakers Nike Putih / Pantofel Hitam',
            qtyLabel: 'Jumlah (pasang)',
            unitLabel: 'pasang',
            defaultJenis: 'Sepatu',
        };
    }

    if (
        nama.includes('sprei') ||
        nama.includes('selimut') ||
        nama.includes('bed cover') ||
        nama.includes('gorden') ||
        satuan === 'lembar'
    ) {
        return {
            sectionTitle: 'Rincian Barang / Bedding yang Diterima',
            sectionSubtitle:
                'Catat rincian fisik sprei, selimut, atau gorden untuk identifikasi saat proses laundry.',
            itemLabel: 'Jenis Barang / Motif',
            itemPlaceholder: 'mis. Sprei King Size Motif Floral / Bed Cover Tebal',
            qtyLabel: 'Jumlah (lembar)',
            unitLabel: 'lembar',
            defaultJenis: 'Sprei / Bedding',
        };
    }

    if (nama.includes('jas') || nama.includes('kebaya') || satuan === 'stel') {
        return {
            sectionTitle: 'Rincian Setelan yang Diterima',
            sectionSubtitle:
                'Catat rincian fisik setelan jas, seragam, atau kebaya lengkap.',
            itemLabel: 'Jenis Setelan',
            itemPlaceholder: 'mis. Jas Formal Hitam + Celana / Kebaya Setelan',
            qtyLabel: 'Jumlah (stel)',
            unitLabel: 'stel',
            defaultJenis: 'Setelan',
        };
    }

    return {
        sectionTitle: 'Rincian Item Pakaian Cucian (DetailPakaian)',
        sectionSubtitle:
            'Minimal 1 baris item untuk identifikasi saat produksi maupun laporan insiden.',
        itemLabel: 'Jenis Pakaian / Barang',
        itemPlaceholder: 'mis. Kemeja Putih, Kaos Katun, Celana Jeans',
        qtyLabel: 'Jumlah (potong)',
        unitLabel: 'potong',
        defaultJenis: 'Pakaian',
    };
}
