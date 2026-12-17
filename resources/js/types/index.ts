export type UserRole = 'SUPERADMIN' | 'PETUGAS' | 'PEGAWAI' | 'PENGANTAR';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    is_active: boolean;
    actor_id: number | null;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    warning?: string | null;
}

export interface SharedPageProps {
    [key: string]: unknown;
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    errors: Record<string, string>;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from?: number | null;
    to?: number | null;
    links: PaginationLink[];
}

export interface DashboardPetugasSummary {
    role: 'PETUGAS';
    total_pelanggan: number;
    total_layanan_aktif: number;
    total_voucher_tersedia: number;
    transaksi_aktif: number;
    transaksi_belum_lunas: number;
    insiden_menunggu_konfirmasi: number;
    transaksi_selesai_siap_ambil: number;
    pengantaran_aktif: number;
    piutang_belum_lunas: number;
    piutang_nominal_total: string;
}

export interface DashboardPegawaiSummary {
    role: 'PEGAWAI';
    antrean_aktif: number;
    laporan_insiden_saya: number;
    perlu_timbang_ulang: number;
    siap_proses_berikutnya: number;
}

export interface DashboardPengantarSummary {
    role: 'PENGANTAR';
    jadwal_pengantaran_aktif: number;
    item_pengantaran_aktif: number;
    item_terkirim_hari_ini: number;
    item_gagal_perlu_tindak_lanjut: number;
}

export interface DashboardSuperadminSummary {
    role: 'SUPERADMIN';
    system_status: 'HEALTHY' | 'DEGRADED';
    db_latency_ms: number;
    total_users: number;
    active_users: number;
    inactive_users: number;
    pending_invitations: number;
    audit_last_24h: number;
    failed_jobs: number;
    storage_used_percent: number;
}

export type DashboardSummary =
    | DashboardSuperadminSummary
    | DashboardPetugasSummary
    | DashboardPegawaiSummary
    | DashboardPengantarSummary;

export interface DashboardIndexProps extends SharedPageProps {
    summary: DashboardSummary;
}

export type StatusSetoranKas =
    | 'TIDAK_ADA_KAS'
    | 'BELUM_DISETOR'
    | 'MENUNGGU_VALIDASI'
    | 'TERVALIDASI_KASIR';

export interface PelangganItem {
    id_pelanggan: number;
    nama: string;
    no_telepon: string;
    alamat: string;
    latitude?: number | null;
    longitude?: number | null;
    boleh_bayar_akhir: boolean;
    transaksi_count?: number;
    created_at: string;
    updated_at: string;
}

export interface PelangganIndexProps extends SharedPageProps {
    pelanggan: Paginated<PelangganItem>;
    filters: {
        search: string;
    };
}

export type TingkatKecepatan = 'REGULER' | 'EXPRESS';
export type MetodeHitung = 'BERAT' | 'JUMLAH';
export type SatuanLayanan = string;

export interface SatuanItem {
    id_satuan: number;
    kode_satuan: string;
    nama_satuan: string;
    metode_hitung: 'JUMLAH' | 'BERAT';
    keterangan?: string | null;
    is_active: boolean;
    jenis_layanan_count?: number;
    created_at?: string;
    updated_at?: string;
}

export type TahapProduksiCode =
    | 'DITERIMA'
    | 'DICUCI'
    | 'DIKERINGKAN'
    | 'DISETRIKA'
    | 'SELESAI';

export interface TahapLayananItem {
    id_tahap: number;
    id_layanan: number;
    nama_tahap: TahapProduksiCode;
    urutan: number;
}

export interface JenisLayananItem {
    id_layanan: number;
    nama_layanan: string;
    tingkat_kecepatan: TingkatKecepatan;
    metode_hitung: MetodeHitung;
    satuan: SatuanLayanan;
    harga_satuan: string;
    perlu_setrika: boolean;
    is_active: boolean;
    transaksi_count?: number;
    tahap_layanan: TahapLayananItem[];
}

export interface LayananIndexProps extends SharedPageProps {
    layanan: Paginated<JenisLayananItem>;
    satuanOptions: SatuanItem[];
    filters: {
        search: string;
    };
}

export type VoucherStatus = 'TERSEDIA' | 'SUDAH_DIGUNAKAN' | 'KEDALUWARSA';

export interface VoucherItem {
    nomor_voucher: string;
    nilai: string;
    masa_berlaku: string;
    status_penggunaan: VoucherStatus;
    effective_status: VoucherStatus;
    digunakan_pada: string | null;
}

export interface VoucherValidateResponse {
    valid: boolean;
    nomor_voucher?: string;
    nilai?: string;
    masa_berlaku?: string;
    status_penggunaan?: VoucherStatus;
    reason?: 'NOT_FOUND' | 'EXPIRED' | 'ALREADY_USED';
    message: string;
    errors?: Record<string, string[]>;
}

export interface VoucherIndexProps extends SharedPageProps {
    voucher: Paginated<VoucherItem>;
    filters: {
        search: string;
        status?: VoucherStatus | '';
    };
}

export type StatusPembayaran =
    | 'BELUM_BAYAR'
    | 'DP'
    | 'LUNAS'
    | 'BELUM_LUNAS';
export type StatusTransaksi = 'AKTIF' | 'SELESAI' | 'DIAMBIL' | 'DIBATALKAN';
export type JenisBayar = 'DP' | 'PELUNASAN';
export type JenisInsiden = 'RUSAK' | 'HILANG';
export type StatusKonfirmasiInsiden = 'MENUNGGU_KONFIRMASI' | 'TERKONFIRMASI';

export interface DetailPakaianItem {
    id_detail: number;
    nomor_nota: string;
    jenis_pakaian: string;
    jumlah_potong: number;
    kondisi_pakaian: string;
}

export interface PembayaranItem {
    id_pembayaran: number;
    nomor_nota: string;
    id_petugas: number;
    tanggal_bayar: string;
    jenis_bayar: JenisBayar;
    metode_bayar?: MetodeBayar;
    nominal_bayar: string;
    petugas?: {
        id_petugas: number;
        nama_petugas: string;
    } | null;
}

export interface RiwayatStatusProduksiItem {
    id_status_produksi: number;
    nomor_nota: string;
    id_pegawai: number | null;
    tahap_status: TahapProduksiCode;
    waktu_update: string;
    catatan: string | null;
    pegawai?: {
        id_pegawai: number;
        nama_pegawai: string;
    } | null;
}

export interface LaporanInsidenItem {
    id_laporan: number;
    nomor_nota: string;
    id_detail: number;
    id_petugas: number | null;
    id_pegawai_pelapor: number | null;
    jenis_insiden: JenisInsiden;
    keterangan: string;
    nilai_kompensasi: string;
    kelebihan_ganti_rugi: string;
    estimasi_kompensasi: string;
    status_konfirmasi: StatusKonfirmasiInsiden;
    created_at: string;
    updated_at: string;
    detail_pakaian: DetailPakaianItem;
    petugas?: {
        id_petugas: number;
        nama_petugas: string;
    } | null;
    pegawai_pelapor?: {
        id_pegawai: number;
        nama_pegawai: string;
    } | null;
}

export interface LaporanInsidenDetailItem extends LaporanInsidenItem {
    transaksi: {
        nomor_nota: string;
        status_transaksi: StatusTransaksi;
        status_pembayaran: StatusPembayaran;
        subtotal_layanan: string;
        total_harga: string;
        total_dibayar: string;
        sisa_tagihan: string;
        pelanggan: Pick<PelangganItem, 'id_pelanggan' | 'nama' | 'no_telepon'>;
        layanan: Pick<
            JenisLayananItem,
            | 'id_layanan'
            | 'nama_layanan'
            | 'tingkat_kecepatan'
            | 'metode_hitung'
            | 'satuan'
        >;
    };
}

export interface AuditLogItem {
    id: number;
    user_id: number | null;
    actor_role: UserRole;
    action: string;
    subject_type: string;
    subject_id: string;
    payload_before: Record<string, unknown> | null;
    payload_after: Record<string, unknown> | null;
    created_at: string;
    user?: {
        id: number;
        name: string;
    } | null;
}

export type MetodePengambilan = 'AMBIL_SENDIRI' | 'DIANTAR';
export type MetodePenerimaan = 'DATANG_LANGSUNG' | 'DIJEMPUT_KURIR';
export type MetodeBayar = 'TUNAI_LOKET' | 'TUNAI_COD' | 'QRIS' | 'TRANSFER_BANK';

export interface PengaturanOutlet {
    id?: number;
    nama_outlet: string;
    alamat_lengkap: string;
    no_telepon: string;
    latitude: number;
    longitude: number;
    radius_bebas_ongkir_km: number | string;
    tarif_ongkir_dasar: number | string;
    tarif_ongkir_per_km: number | string;
    is_ongkir_aktif: boolean;
}

export interface PengaturanOutletProps extends SharedPageProps {
    outletSetting: PengaturanOutlet;
}

export interface StaffInvitationItem {
    id: number;
    nama: string;
    email: string;
    no_whatsapp: string;
    role: UserRole;
    token: string;
    status: 'MENUNGGU_AKTIVASI' | 'SUDAH_AKTIF' | 'KEDALUWARSA' | 'DIBATALKAN';
    expires_at: string;
    whatsapp_url: string;
    creator_nama: string;
    created_at: string;
}

export interface StaffMemberItem {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    is_active: boolean;
    can_manage?: boolean;
    created_at: string;
}

export interface StaffIndexProps extends SharedPageProps {
    activeStaff: StaffMemberItem[];
    pendingInvitations: StaffInvitationItem[];
    roleOptions: { value: UserRole; label: string }[];
    canManageAllRoles?: boolean;
}

export interface StaffAktivasiProps extends SharedPageProps {
    token: string;
    invitation: {
        nama: string;
        email: string;
        no_whatsapp: string;
        role: UserRole;
        role_label: string;
        expires_at: string;
    };
}

export interface TransaksiDetailPhase3Additions {
    bisa_pelunasan: boolean;
    bisa_serah_terima_loket: boolean;
    sedang_diantar_kurir: boolean;
    pengantaran_aktif: ItemPengantaranSummary | null;
    riwayat_pengantaran: ItemPengantaranSummary[];
}

export interface TransaksiDetail extends TransaksiDetailPhase3Additions {
    nomor_nota: string;
    tanggal_penerimaan: string;
    estimasi_selesai?: string | null;
    is_terlambat?: boolean;
    berat_atau_jumlah: string;
    catatan_khusus: string | null;
    metode_penerimaan?: MetodePenerimaan;
    metode_pengambilan: MetodePengambilan;
    biaya_ongkir: string;
    dana_dikembalikan?: string;
    waktu_pengembalian_dana?: string | null;
    sisa_pengembalian_pelanggan?: string;
    bisa_catat_pengembalian_dana?: boolean;
    harga_satuan_snapshot: string;
    nilai_voucher_snapshot: string;
    total_kompensasi: string;
    biaya_pembatalan: string;
    subtotal_layanan: string;
    total_harga: string;
    total_dibayar: string;
    sisa_tagihan: string;
    kelebihan_bayar_tunai: string;
    total_kelebihan_ganti_rugi: string;
    total_pengembalian_pelanggan: string;
    status_pembayaran: StatusPembayaran;
    status_transaksi: StatusTransaksi;
    diambil_pada: string | null;
    tahap_produksi_terakhir: TahapProduksiCode | null;
    tahap_produksi_berikutnya: TahapProduksiCode | null;
    bisa_timbang_ulang: boolean;
    bisa_ubah_layanan: boolean;
    bisa_ubah_metode_pengambilan?: boolean;
    bisa_batalkan: boolean;
    perlu_biaya_pembatalan: boolean;
    estimasi_biaya_pembatalan: string;
    insiden_pending_count: number;
    pelanggan: PelangganItem;
    petugas: {
        id_petugas: number;
        nama_petugas: string;
    };
    layanan: JenisLayananItem;
    voucher: VoucherItem | null;
    detail_pakaian: DetailPakaianItem[];
    pembayaran: PembayaranItem[];
    riwayat_status_produksi: RiwayatStatusProduksiItem[];
    laporan_insiden: LaporanInsidenItem[];
}

export type PelangganOption = Pick<
    PelangganItem,
    | 'id_pelanggan'
    | 'nama'
    | 'no_telepon'
    | 'alamat'
    | 'latitude'
    | 'longitude'
    | 'boleh_bayar_akhir'
>;

export interface TransaksiCreateProps extends SharedPageProps {
    pelangganOptions: PelangganOption[];
    layananOptions: JenisLayananItem[];
    outletSetting: PengaturanOutlet;
}

export interface TransaksiIndexProps extends SharedPageProps {
    transaksi: Paginated<TransaksiDetail>;
    filters: {
        search: string;
        status_pembayaran?: StatusPembayaran | '';
        status_transaksi: StatusTransaksi | '';
        metode_pengambilan?: MetodePengambilan | '';
    };
}

export interface TransaksiShowProps extends SharedPageProps {
    transaksi: TransaksiDetail;
    layananOptions: JenisLayananItem[];
    auditLogs: AuditLogItem[];
}

export interface TransaksiNotaProps extends SharedPageProps {
    transaksi: TransaksiDetail;
    isPublicView?: boolean;
}

export interface ProduksiIndexProps extends SharedPageProps {
    transaksi: Paginated<TransaksiDetail>;
    filters: {
        search: string;
        tahap_status: TahapProduksiCode | '';
        status_transaksi: 'AKTIF' | 'SELESAI' | 'ALL';
    };
    stageCounts: Record<TahapProduksiCode, number>;
}

export interface EligibleInsidenTransaksiOption {
    nomor_nota: string;
    status_transaksi: StatusTransaksi;
    pelanggan_nama: string;
    layanan_nama: string;
    subtotal_layanan: string;
    total_potong: number;
    detail_pakaian: DetailPakaianItem[];
}

export interface InsidenIndexProps extends SharedPageProps {
    laporan: Paginated<LaporanInsidenDetailItem>;
    filters: {
        search: string;
        jenis_insiden: JenisInsiden | '';
        status_konfirmasi: StatusKonfirmasiInsiden | '';
    };
    pendingCount: number;
    eligibleTransaksiOptions: EligibleInsidenTransaksiOption[];
}

export type StatusPengantaran = 'DIJADWALKAN' | 'BERJALAN' | 'SELESAI';
export type StatusItemPengantaran =
    | 'MENUNGGU'
    | 'DIAMBIL'
    | 'DALAM_PERJALANAN'
    | 'DITERIMA'
    | 'GAGAL';

export interface KurirOption {
    id_petugas_antar: number;
    nama_petugas_antar: string;
    is_active: boolean;
}

export interface ItemPengantaranSummary {
    id_item_antar: number;
    id_pengantaran: number;
    nomor_nota: string;
    status_terima_pelanggan: StatusItemPengantaran;
    alasan_gagal: string | null;
    waktu_update: string | null;
    pengantaran?: {
        id_pengantaran: number;
        id_petugas_antar: number;
        tanggal_pengantaran: string;
        status_pengantaran: StatusPengantaran;
        nama_petugas_antar: string;
    } | null;
}

export interface ItemPengantaranDetail extends ItemPengantaranSummary {
    bisa_jadwalkan_ulang: boolean;
    status_berikutnya: StatusItemPengantaran[];
    transaksi: {
        nomor_nota: string;
        status_transaksi: StatusTransaksi;
        status_pembayaran: StatusPembayaran;
        total_harga: string;
        total_dibayar: string;
        sisa_tagihan: string;
        diambil_pada: string | null;
        pelanggan: Pick<
            PelangganItem,
            'id_pelanggan' | 'nama' | 'no_telepon' | 'alamat' | 'latitude' | 'longitude' | 'boleh_bayar_akhir'
        >;
        layanan: Pick<
            JenisLayananItem,
            'id_layanan' | 'nama_layanan' | 'tingkat_kecepatan' | 'satuan'
        >;
        berat_atau_jumlah: string;
        detail_pakaian_count: number;
    };
}

export interface PengantaranSummary {
    id_pengantaran: number;
    id_petugas_antar: number;
    tanggal_pengantaran: string;
    status_pengantaran: StatusPengantaran;
    total_kas_diterima: string;
    status_setoran_kas: StatusSetoranKas;
    total_transaksi_cod: number;
    id_petugas_kasir_verifikasi: number | null;
    nama_kasir_verifikasi?: string | null;
    waktu_setor_kas: string | null;
    catatan_setoran: string | null;
    created_at: string;
    updated_at: string;
    petugas_pengantaran: {
        id_petugas_antar: number;
        nama_petugas_antar: string;
    };
    total_item: number;
    item_selesai_count: number;
    item_gagal_count: number;
    items: ItemPengantaranDetail[];
}

export interface EligiblePengantaranTransaksiOption {
    nomor_nota: string;
    tanggal_penerimaan: string;
    total_harga: string;
    total_dibayar: string;
    sisa_tagihan: string;
    status_pembayaran: StatusPembayaran;
    insiden_pending_count: number;
    has_previous_failed_delivery: boolean;
    pelanggan: Pick<
        PelangganItem,
        'id_pelanggan' | 'nama' | 'no_telepon' | 'alamat' | 'latitude' | 'longitude' | 'boleh_bayar_akhir'
    >;
    layanan: Pick<
        JenisLayananItem,
        'id_layanan' | 'nama_layanan' | 'tingkat_kecepatan' | 'satuan'
    >;
    berat_atau_jumlah: string;
    metode_pengambilan?: MetodePengambilan;
    biaya_ongkir?: string;
}

export interface PengantaranIndexProps extends SharedPageProps {
    pengantaran: Paginated<PengantaranSummary>;
    filters: {
        search: string;
        status_pengantaran: StatusPengantaran | '';
        tanggal_pengantaran: string;
        id_petugas_antar: string;
    };
    kurirOptions: KurirOption[];
    eligibleTransaksiOptions: EligiblePengantaranTransaksiOption[];
    statusCounts: Record<StatusPengantaran, number>;
}

export interface OutletLocation {
    nama: string;
    alamat: string;
    latitude: number;
    longitude: number;
}

export interface PengantaranShowProps extends SharedPageProps {
    pengantaran: PengantaranSummary;
    kurirOptions: KurirOption[];
    outletLocation: OutletLocation;
}

export interface SerahTerimaIndexProps extends SharedPageProps {
    transaksi: Paginated<TransaksiDetail>;
    filters: {
        search: string;
        mode: 'SIAP_AMBIL' | 'PIUTANG' | 'RIWAYAT_DIAMBIL';
    };
    summary: {
        siap_ambil_count: number;
        sedang_diantar_count: number;
        piutang_count: number;
        total_piutang_nominal: string;
    };
}

export interface PiutangTransaksiItem {
    nomor_nota: string;
    diambil_pada: string;
    total_harga: string;
    total_dibayar: string;
    sisa_tagihan: string;
    status_pembayaran: StatusPembayaran;
    pelanggan: Pick<
        PelangganItem,
        'id_pelanggan' | 'nama' | 'no_telepon' | 'boleh_bayar_akhir'
    >;
    layanan: Pick<
        JenisLayananItem,
        'id_layanan' | 'nama_layanan' | 'tingkat_kecepatan'
    >;
}

export interface AuditIndexProps extends SharedPageProps {
    logs: Paginated<AuditLogItem>;
    filters: {
        search: string;
        action: string;
        actor_role: UserRole | '';
    };
    availableActions: string[];
    piutangSummary: {
        total_nota_piutang: number;
        total_nominal_piutang: string;
        items: PiutangTransaksiItem[];
    };
    privacyMode?: boolean;
}

export interface SystemHealthSnapshot {
    status: 'HEALTHY' | 'DEGRADED';
    checked_at: string;
    database: {
        connected: boolean;
        latency_ms: number;
        version: string;
        connection: string;
    };
    runtime: {
        php_version: string;
        laravel_version: string;
        app_env: string;
        app_debug: boolean;
        timezone: string;
        cache_driver: string;
        cache_ok: boolean;
        queue_connection: string;
    };
    storage: {
        writable: boolean;
        free_space_mb: number;
        total_space_mb: number;
        used_percent: number;
    };
    table_counts: {
        users: number;
        transaksi: number;
        audit_logs: number;
        staff_invitations: number;
        pending_jobs: number;
        failed_jobs: number;
    };
    accounts: {
        total: number;
        active: number;
        inactive: number;
        pending_invitations: number;
        expired_invitations: number;
        by_role: Record<UserRole, { total: number; active: number }>;
    };
    audit_activity: {
        last_24h_total: number;
        last_7d_total: number;
        top_actions_24h: { action: string; total: number }[];
    };
}

export interface SystemHealthProps extends SharedPageProps {
    health: SystemHealthSnapshot;
}

export interface LaporanKeuanganSummary {
    jumlah_transaksi_total: number;
    jumlah_transaksi_aktif: number;
    jumlah_transaksi_dibatalkan: number;
    jumlah_transaksi_diantar: number;
    jumlah_nota_piutang: number;
    pendapatan_layanan: string;
    pendapatan_ongkir: string;
    pendapatan_biaya_pembatalan: string;
    total_potongan_voucher: string;
    total_kompensasi_dipotong: string;
    total_kelebihan_ganti_rugi: string;
    total_tagihan_netto: string;
    total_kas_masuk: string;
    total_kas_dp: string;
    total_kas_pelunasan: string;
    total_kas_tunai_loket: string;
    total_kas_qris: string;
    total_kas_transfer_bank: string;
    total_kas_non_tunai: string;
    total_kas_cod_kurir: string;
    total_piutang_berjalan: string;
    total_piutang_paylater_diambil: string;
    total_pengembalian_pelanggan: string;
    total_refund_dicairkan: string;
    total_refund_belum_dicairkan: string;
    saldo_kas_bersih: string;
    setoran_cod: {
        tervalidasi: string;
        menunggu_validasi: string;
        belum_disetor: string;
    };
}

export interface LaporanKeuanganLayananBreakdown {
    id_layanan: number;
    nama_layanan: string;
    satuan: string;
    jumlah_transaksi: number;
    total_kuantitas: string;
    total_subtotal: string;
    total_netto: string;
}

export interface LaporanKeuanganItem {
    nomor_nota: string;
    tanggal_penerimaan: string | null;
    pelanggan_nama: string;
    boleh_bayar_akhir: boolean;
    layanan_nama: string;
    kuantitas: string;
    satuan: string;
    metode_pengambilan: MetodePengambilan;
    subtotal_layanan: string;
    biaya_ongkir: string;
    nilai_voucher: string;
    total_kompensasi: string;
    biaya_pembatalan: string;
    total_harga: string;
    total_dibayar: string;
    sisa_tagihan: string;
    total_pengembalian: string;
    status_pembayaran: StatusPembayaran;
    status_transaksi: StatusTransaksi;
}

export interface LaporanKeuanganProps extends SharedPageProps {
    report: {
        filters: {
            tanggal_dari: string;
            tanggal_sampai: string;
            status_pembayaran: StatusPembayaran | '';
        };
        summary: LaporanKeuanganSummary;
        breakdown_layanan: LaporanKeuanganLayananBreakdown[];
        items: LaporanKeuanganItem[];
    };
}
