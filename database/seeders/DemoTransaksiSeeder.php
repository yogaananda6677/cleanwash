<?php

namespace Database\Seeders;

use App\Enums\JenisBayar;
use App\Enums\JenisInsiden;
use App\Enums\MetodeBayar;
use App\Enums\StatusItemPengantaran;
use App\Enums\StatusPembayaran;
use App\Enums\StatusPengantaran;
use App\Enums\StatusSetoranKas;
use App\Enums\StatusTransaksi;
use App\Enums\TahapProduksi;
use App\Enums\TingkatKecepatan;
use App\Enums\UserRole;
use App\Enums\VoucherStatus;
use App\Models\AuditLog;
use App\Models\DetailPakaian;
use App\Models\ItemPengantaran;
use App\Models\JenisLayanan;
use App\Models\LaporanKerusakanKehilangan;
use App\Models\Pegawai;
use App\Models\Pelanggan;
use App\Models\Pembayaran;
use App\Models\Pengantaran;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\RiwayatStatusProduksi;
use App\Models\Transaksi;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Database\Seeder;

class DemoTransaksiSeeder extends Seeder
{
    /**
     * Inject realistic multi-scenario transaction, payment (Tunai, QRIS, Transfer, COD),
     * delivery, incident/refund, cancellation, and audit data for financial reporting demos.
     */
    public function run(): void
    {
        $this->call(CleanWashSeeder::class);

        $petugasUser = User::where('email', 'petugas@cleanwash.local')->firstOrFail();
        $pegawaiUser = User::where('email', 'pegawai@cleanwash.local')->firstOrFail();
        $kurirUser = User::where('email', 'kurir@cleanwash.local')->firstOrFail();

        $petugas = Petugas::where('user_id', $petugasUser->id)->firstOrFail();
        $pegawai = Pegawai::where('user_id', $pegawaiUser->id)->firstOrFail();
        $kurir = PetugasPengantaran::where('user_id', $kurirUser->id)->firstOrFail();

        $siti = Pelanggan::where('no_telepon', '081234567801')->firstOrFail();
        $hendra = Pelanggan::where('no_telepon', '081234567802')->firstOrFail();
        $dewi = Pelanggan::where('no_telepon', '081234567803')->firstOrFail();

        $cuciKering = JenisLayanan::where('nama_layanan', 'Cuci Kering')->firstOrFail();
        $cuciSetrikaReg = JenisLayanan::where('nama_layanan', 'Cuci Setrika')
            ->where('tingkat_kecepatan', TingkatKecepatan::REGULER)->firstOrFail();
        $cuciSetrikaExp = JenisLayanan::where('nama_layanan', 'Cuci Setrika')
            ->where('tingkat_kecepatan', TingkatKecepatan::EXPRESS)->firstOrFail();
        $bedCover = JenisLayanan::where('nama_layanan', 'Cuci Bed Cover')->firstOrFail();
        $sepatuExp = JenisLayanan::where('nama_layanan', 'Cuci Sepatu')
            ->where('tingkat_kecepatan', TingkatKecepatan::EXPRESS)->firstOrFail();
        $karpet = JenisLayanan::where('nama_layanan', 'Cuci Karpet')->firstOrFail();

        $now = now('Asia/Jakarta');

        // 1. CW-20261201-0001 — Cuci Setrika Reguler, DIAMBIL & LUNAS (Tunai Loket: DP + Pelunasan)
        if (! Transaksi::where('nomor_nota', 'CW-20261201-0001')->exists()) {
            $t1Date = $now->copy()->subDays(2)->setTime(9, 15);
            $t1 = Transaksi::create([
                'nomor_nota' => 'CW-20261201-0001',
                'id_pelanggan' => $siti->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $cuciSetrikaReg->id_layanan,
                'tanggal_penerimaan' => $t1Date,
                'estimasi_selesai' => $t1Date->copy()->addHours(72),
                'berat_atau_jumlah' => '3.50',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'AMBIL_SENDIRI',
                'harga_satuan_snapshot' => '8000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '0.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '28000.00',
                'status_pembayaran' => StatusPembayaran::LUNAS,
                'status_transaksi' => StatusTransaksi::DIAMBIL,
                'diambil_pada' => $t1Date->copy()->addHours(30),
            ]);
            DetailPakaian::create(['nomor_nota' => $t1->nomor_nota, 'jenis_pakaian' => 'Kemeja & Kaos', 'jumlah_potong' => 9, 'kondisi_pakaian' => 'Baik']);
            foreach ([TahapProduksi::DITERIMA, TahapProduksi::DICUCI, TahapProduksi::DIKERINGKAN, TahapProduksi::DISETRIKA, TahapProduksi::SELESAI] as $i => $tahap) {
                RiwayatStatusProduksi::create([
                    'nomor_nota' => $t1->nomor_nota,
                    'id_pegawai' => $i === 0 ? null : $pegawai->id_pegawai,
                    'tahap_status' => $tahap,
                    'waktu_update' => $t1Date->copy()->addHours($i * 5),
                ]);
            }
            Pembayaran::create([
                'nomor_nota' => $t1->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t1Date,
                'jenis_bayar' => JenisBayar::DP,
                'metode_bayar' => MetodeBayar::TUNAI_LOKET,
                'nominal_bayar' => '10000.00',
            ]);
            Pembayaran::create([
                'nomor_nota' => $t1->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t1Date->copy()->addHours(30),
                'jenis_bayar' => JenisBayar::PELUNASAN,
                'metode_bayar' => MetodeBayar::TUNAI_LOKET,
                'nominal_bayar' => '18000.00',
            ]);
            AuditLog::create([
                'user_id' => $petugasUser->id,
                'actor_role' => UserRole::PETUGAS->value,
                'action' => 'TRANSAKSI_CREATED',
                'subject_type' => Transaksi::class,
                'subject_id' => $t1->nomor_nota,
                'payload_after' => ['total_harga' => '28000.00', 'metode_pengambilan' => 'AMBIL_SENDIRI'],
                'created_at' => $t1Date,
            ]);
        }

        // 2. CW-20261201-0002 — Cuci Setrika Express + DIANTAR + Voucher HEMAT10K, LUNAS via QRIS
        if (! Transaksi::where('nomor_nota', 'CW-20261201-0002')->exists()) {
            $t2Date = $now->copy()->subDays(2)->setTime(13, 30);
            $voucher = Voucher::where('nomor_voucher', 'HEMAT10K')->first();
            if ($voucher && $voucher->status_penggunaan === VoucherStatus::TERSEDIA) {
                $voucher->update(['status_penggunaan' => VoucherStatus::SUDAH_DIGUNAKAN, 'digunakan_pada' => $t2Date]);
            }
            // 4.25 * 14000 = 59500 - 10000 voucher + 7640 ongkir = 57140
            $t2 = Transaksi::create([
                'nomor_nota' => 'CW-20261201-0002',
                'id_pelanggan' => $dewi->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $cuciSetrikaExp->id_layanan,
                'nomor_voucher' => $voucher?->nomor_voucher,
                'tanggal_penerimaan' => $t2Date,
                'estimasi_selesai' => $t2Date->copy()->addHours(24),
                'berat_atau_jumlah' => '4.25',
                'metode_penerimaan' => 'DIJEMPUT_KURIR',
                'metode_pengambilan' => 'DIANTAR',
                'harga_satuan_snapshot' => '14000.00',
                'nilai_voucher_snapshot' => '10000.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '7640.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '57140.00',
                'status_pembayaran' => StatusPembayaran::LUNAS,
                'status_transaksi' => StatusTransaksi::DIAMBIL,
                'diambil_pada' => $t2Date->copy()->addHours(20),
            ]);
            DetailPakaian::create(['nomor_nota' => $t2->nomor_nota, 'jenis_pakaian' => 'Blouse & Celana Bahan', 'jumlah_potong' => 11, 'kondisi_pakaian' => 'Baik']);
            foreach ([TahapProduksi::DITERIMA, TahapProduksi::DICUCI, TahapProduksi::DIKERINGKAN, TahapProduksi::DISETRIKA, TahapProduksi::SELESAI] as $i => $tahap) {
                RiwayatStatusProduksi::create([
                    'nomor_nota' => $t2->nomor_nota,
                    'id_pegawai' => $i === 0 ? null : $pegawai->id_pegawai,
                    'tahap_status' => $tahap,
                    'waktu_update' => $t2Date->copy()->addHours($i * 4),
                ]);
            }
            Pembayaran::create([
                'nomor_nota' => $t2->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t2Date,
                'jenis_bayar' => JenisBayar::PELUNASAN,
                'metode_bayar' => MetodeBayar::QRIS,
                'nominal_bayar' => '57140.00',
            ]);
        }

        // 3. CW-20261202-0001 — Cuci Sepatu Express (2 pasang, tanpa setrika), SELESAI, DP Transfer Bank
        if (! Transaksi::where('nomor_nota', 'CW-20261202-0001')->exists()) {
            $t3Date = $now->copy()->subDay()->setTime(10, 0);
            // 2 * 40000 = 80000 + 6000 ongkir = 86000
            $t3 = Transaksi::create([
                'nomor_nota' => 'CW-20261202-0001',
                'id_pelanggan' => $siti->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $sepatuExp->id_layanan,
                'tanggal_penerimaan' => $t3Date,
                'estimasi_selesai' => $t3Date->copy()->addHours(24),
                'berat_atau_jumlah' => '2.00',
                'metode_penerimaan' => 'DIJEMPUT_KURIR',
                'metode_pengambilan' => 'DIANTAR',
                'harga_satuan_snapshot' => '40000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '6000.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '86000.00',
                'status_pembayaran' => StatusPembayaran::DP,
                'status_transaksi' => StatusTransaksi::SELESAI,
            ]);
            DetailPakaian::create(['nomor_nota' => $t3->nomor_nota, 'jenis_pakaian' => 'Sneakers Nike Putih', 'jumlah_potong' => 1, 'kondisi_pakaian' => 'Noda lumpur']);
            DetailPakaian::create(['nomor_nota' => $t3->nomor_nota, 'jenis_pakaian' => 'Sepatu Running Adidas', 'jumlah_potong' => 1, 'kondisi_pakaian' => 'Baik']);
            foreach ([TahapProduksi::DITERIMA, TahapProduksi::DICUCI, TahapProduksi::DIKERINGKAN, TahapProduksi::SELESAI] as $i => $tahap) {
                RiwayatStatusProduksi::create([
                    'nomor_nota' => $t3->nomor_nota,
                    'id_pegawai' => $i === 0 ? null : $pegawai->id_pegawai,
                    'tahap_status' => $tahap,
                    'waktu_update' => $t3Date->copy()->addHours($i * 4),
                ]);
            }
            Pembayaran::create([
                'nomor_nota' => $t3->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t3Date,
                'jenis_bayar' => JenisBayar::DP,
                'metode_bayar' => MetodeBayar::TRANSFER_BANK,
                'nominal_bayar' => '40000.00',
            ]);
        }

        // 4. CW-20261202-0002 — Cuci Bed Cover (2 lembar) + DIANTAR + COD Kurir & Setoran Kas Tervalidasi
        if (! Transaksi::where('nomor_nota', 'CW-20261202-0002')->exists()) {
            $t4Date = $now->copy()->subDay()->setTime(11, 20);
            // 2 * 30000 = 60000 + 8500 ongkir = 68500
            $t4 = Transaksi::create([
                'nomor_nota' => 'CW-20261202-0002',
                'id_pelanggan' => $hendra->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $bedCover->id_layanan,
                'tanggal_penerimaan' => $t4Date,
                'estimasi_selesai' => $t4Date->copy()->addHours(72),
                'berat_atau_jumlah' => '2.00',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'DIANTAR',
                'harga_satuan_snapshot' => '30000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '8500.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '68500.00',
                'status_pembayaran' => StatusPembayaran::LUNAS,
                'status_transaksi' => StatusTransaksi::DIAMBIL,
                'diambil_pada' => $t4Date->copy()->addHours(18),
            ]);
            DetailPakaian::create(['nomor_nota' => $t4->nomor_nota, 'jenis_pakaian' => 'Bed Cover King Size', 'jumlah_potong' => 2, 'kondisi_pakaian' => 'Baik']);
            foreach ([TahapProduksi::DITERIMA, TahapProduksi::DICUCI, TahapProduksi::DIKERINGKAN, TahapProduksi::SELESAI] as $i => $tahap) {
                RiwayatStatusProduksi::create([
                    'nomor_nota' => $t4->nomor_nota,
                    'id_pegawai' => $i === 0 ? null : $pegawai->id_pegawai,
                    'tahap_status' => $tahap,
                    'waktu_update' => $t4Date->copy()->addHours($i * 3),
                ]);
            }
            $pengantaran = Pengantaran::create([
                'id_petugas_antar' => $kurir->id_petugas_antar,
                'tanggal_pengantaran' => $t4Date->copy()->addHours(18)->toDateString(),
                'status_pengantaran' => StatusPengantaran::SELESAI,
                'total_kas_diterima' => '68500.00',
                'status_setoran_kas' => StatusSetoranKas::TERVALIDASI_KASIR,
                'id_petugas_kasir_verifikasi' => $petugas->id_petugas,
                'waktu_setor_kas' => $t4Date->copy()->addHours(20),
                'catatan_setoran' => 'Setoran COD Bed Cover sesuai.',
            ]);
            ItemPengantaran::create([
                'id_pengantaran' => $pengantaran->id_pengantaran,
                'nomor_nota' => $t4->nomor_nota,
                'status_terima_pelanggan' => StatusItemPengantaran::DITERIMA,
                'waktu_update' => $t4Date->copy()->addHours(18),
            ]);
            Pembayaran::create([
                'nomor_nota' => $t4->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'id_petugas_antar' => $kurir->id_petugas_antar,
                'id_pengantaran' => $pengantaran->id_pengantaran,
                'tanggal_bayar' => $t4Date->copy()->addHours(18),
                'jenis_bayar' => JenisBayar::PELUNASAN,
                'metode_bayar' => MetodeBayar::TUNAI_COD,
                'nominal_bayar' => '68500.00',
            ]);
            AuditLog::create([
                'user_id' => $kurirUser->id,
                'actor_role' => UserRole::PENGANTAR->value,
                'action' => 'COD_PAYMENT_AND_HANDOVER',
                'subject_type' => Transaksi::class,
                'subject_id' => $t4->nomor_nota,
                'payload_after' => ['nominal_bayar' => '68500.00', 'metode_bayar' => 'TUNAI_COD'],
                'created_at' => $t4Date->copy()->addHours(18),
            ]);
        }

        // 5. CW-20261202-0003 — Cuci Karpet (2 pcs), DIAMBIL & BELUM_LUNAS (Piutang KK-06 Hendra)
        if (! Transaksi::where('nomor_nota', 'CW-20261202-0003')->exists()) {
            $t5Date = $now->copy()->subDay()->setTime(15, 0);
            $t5 = Transaksi::create([
                'nomor_nota' => 'CW-20261202-0003',
                'id_pelanggan' => $hendra->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $karpet->id_layanan,
                'tanggal_penerimaan' => $t5Date,
                'estimasi_selesai' => $t5Date->copy()->addHours(72),
                'berat_atau_jumlah' => '2.00',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'AMBIL_SENDIRI',
                'harga_satuan_snapshot' => '35000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '0.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '70000.00',
                'status_pembayaran' => StatusPembayaran::BELUM_LUNAS,
                'status_transaksi' => StatusTransaksi::DIAMBIL,
                'diambil_pada' => $t5Date->copy()->addHours(12),
            ]);
            DetailPakaian::create(['nomor_nota' => $t5->nomor_nota, 'jenis_pakaian' => 'Karpet Ruang Tamu Tebal', 'jumlah_potong' => 2, 'kondisi_pakaian' => 'Berdebu']);
            Pembayaran::create([
                'nomor_nota' => $t5->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t5Date,
                'jenis_bayar' => JenisBayar::DP,
                'metode_bayar' => MetodeBayar::TUNAI_LOKET,
                'nominal_bayar' => '25000.00',
            ]);
        }

        // 6. CW-20261203-0001 — Cuci Setrika Reguler (5.00 kg), AKTIF (DICUCI) & DP Tunai
        if (! Transaksi::where('nomor_nota', 'CW-20261203-0001')->exists()) {
            $t6Date = $now->copy()->setTime(8, 45);
            $t6 = Transaksi::create([
                'nomor_nota' => 'CW-20261203-0001',
                'id_pelanggan' => $dewi->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $cuciSetrikaReg->id_layanan,
                'tanggal_penerimaan' => $t6Date,
                'estimasi_selesai' => $t6Date->copy()->addHours(72),
                'berat_atau_jumlah' => '5.00',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'AMBIL_SENDIRI',
                'harga_satuan_snapshot' => '8000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '0.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '40000.00',
                'status_pembayaran' => StatusPembayaran::DP,
                'status_transaksi' => StatusTransaksi::AKTIF,
            ]);
            DetailPakaian::create(['nomor_nota' => $t6->nomor_nota, 'jenis_pakaian' => 'Pakaian Harian Keluarga', 'jumlah_potong' => 16, 'kondisi_pakaian' => 'Baik']);
            RiwayatStatusProduksi::create(['nomor_nota' => $t6->nomor_nota, 'id_pegawai' => null, 'tahap_status' => TahapProduksi::DITERIMA, 'waktu_update' => $t6Date]);
            RiwayatStatusProduksi::create(['nomor_nota' => $t6->nomor_nota, 'id_pegawai' => $pegawai->id_pegawai, 'tahap_status' => TahapProduksi::DICUCI, 'waktu_update' => $t6Date->copy()->addHour()]);
            Pembayaran::create([
                'nomor_nota' => $t6->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t6Date,
                'jenis_bayar' => JenisBayar::DP,
                'metode_bayar' => MetodeBayar::TUNAI_LOKET,
                'nominal_bayar' => '20000.00',
            ]);
        }

        // 7. CW-20261203-0002 — Cuci Kering (3.00 kg), SELESAI & LUNAS QRIS + Insiden RUSAK + Refund Dicairkan
        if (! Transaksi::where('nomor_nota', 'CW-20261203-0002')->exists()) {
            $t7Date = $now->copy()->setTime(9, 30);
            // 3 * 6000 = 18000, kompensasi 6000 -> total_harga 12000, paid 18000 QRIS -> refund 6000 dicairkan
            $t7 = Transaksi::create([
                'nomor_nota' => 'CW-20261203-0002',
                'id_pelanggan' => $siti->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $cuciKering->id_layanan,
                'tanggal_penerimaan' => $t7Date,
                'estimasi_selesai' => $t7Date->copy()->addHours(72),
                'berat_atau_jumlah' => '3.00',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'AMBIL_SENDIRI',
                'harga_satuan_snapshot' => '6000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '6000.00',
                'biaya_pembatalan' => '0.00',
                'biaya_ongkir' => '0.00',
                'dana_dikembalikan' => '6000.00',
                'waktu_pengembalian_dana' => $t7Date->copy()->addHours(4),
                'total_harga' => '12000.00',
                'status_pembayaran' => StatusPembayaran::LUNAS,
                'status_transaksi' => StatusTransaksi::SELESAI,
            ]);
            $detail7 = DetailPakaian::create(['nomor_nota' => $t7->nomor_nota, 'jenis_pakaian' => 'Kaos Katun Putih', 'jumlah_potong' => 6, 'kondisi_pakaian' => 'Baik']);
            LaporanKerusakanKehilangan::create([
                'nomor_nota' => $t7->nomor_nota,
                'id_detail' => $detail7->id_detail,
                'id_petugas' => $petugas->id_petugas,
                'id_pegawai_pelapor' => $pegawai->id_pegawai,
                'jenis_insiden' => JenisInsiden::RUSAK,
                'keterangan' => '1 kaos sedikit luntur di bagian kerah.',
                'nilai_kompensasi' => '6000.00',
                'kelebihan_ganti_rugi' => '0.00',
            ]);
            Pembayaran::create([
                'nomor_nota' => $t7->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t7Date,
                'jenis_bayar' => JenisBayar::PELUNASAN,
                'metode_bayar' => MetodeBayar::QRIS,
                'nominal_bayar' => '18000.00',
            ]);
            AuditLog::create([
                'user_id' => $petugasUser->id,
                'actor_role' => UserRole::PETUGAS->value,
                'action' => 'REFUND_DISBURSED',
                'subject_type' => Transaksi::class,
                'subject_id' => $t7->nomor_nota,
                'payload_after' => ['nominal_dicairkan' => '6000.00', 'dana_dikembalikan' => '6000.00'],
                'created_at' => $t7Date->copy()->addHours(4),
            ]);
        }

        // 8. CW-20261203-0003 — Cuci Setrika Express, DIBATALKAN pasca cuci (Biaya Batal Rp 10.000)
        if (! Transaksi::where('nomor_nota', 'CW-20261203-0003')->exists()) {
            $t8Date = $now->copy()->setTime(11, 0);
            $t8 = Transaksi::create([
                'nomor_nota' => 'CW-20261203-0003',
                'id_pelanggan' => $dewi->id_pelanggan,
                'id_petugas' => $petugas->id_petugas,
                'id_layanan' => $cuciSetrikaExp->id_layanan,
                'tanggal_penerimaan' => $t8Date,
                'estimasi_selesai' => $t8Date->copy()->addHours(24),
                'berat_atau_jumlah' => '2.50',
                'metode_penerimaan' => 'DATANG_LANGSUNG',
                'metode_pengambilan' => 'AMBIL_SENDIRI',
                'harga_satuan_snapshot' => '14000.00',
                'nilai_voucher_snapshot' => '0.00',
                'total_kompensasi' => '0.00',
                'biaya_pembatalan' => '10000.00',
                'biaya_ongkir' => '0.00',
                'dana_dikembalikan' => '0.00',
                'total_harga' => '10000.00',
                'status_pembayaran' => StatusPembayaran::LUNAS,
                'status_transaksi' => StatusTransaksi::DIBATALKAN,
            ]);
            DetailPakaian::create(['nomor_nota' => $t8->nomor_nota, 'jenis_pakaian' => 'Jaket Denim', 'jumlah_potong' => 2, 'kondisi_pakaian' => 'Baik']);
            Pembayaran::create([
                'nomor_nota' => $t8->nomor_nota,
                'id_petugas' => $petugas->id_petugas,
                'tanggal_bayar' => $t8Date->copy()->addHour(),
                'jenis_bayar' => JenisBayar::PELUNASAN,
                'metode_bayar' => MetodeBayar::TUNAI_LOKET,
                'nominal_bayar' => '10000.00',
            ]);
        }
    }
}
