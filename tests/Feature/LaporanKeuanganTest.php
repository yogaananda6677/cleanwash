<?php

namespace Tests\Feature;

use App\Enums\JenisBayar;
use App\Enums\MetodeBayar;
use App\Enums\MetodeHitung;
use App\Enums\StatusPembayaran;
use App\Enums\StatusTransaksi;
use App\Enums\TingkatKecepatan;
use App\Models\JenisLayanan;
use App\Models\Pelanggan;
use App\Models\Pembayaran;
use App\Models\Petugas;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LaporanKeuanganTest extends TestCase
{
    use RefreshDatabase;

    private function createPetugas(): array
    {
        $user = User::factory()->petugas()->create(['name' => 'Rina Kasir']);
        $petugas = Petugas::create([
            'user_id' => $user->id,
            'nama_petugas' => 'Rina Kasir',
            'no_telepon' => '081234567890',
        ]);

        return [$user, $petugas];
    }

    public function test_petugas_can_view_integrated_financial_report_and_export_csv(): void
    {
        [$user, $petugas] = $this->createPetugas();
        $pegawai = User::factory()->pegawai()->create();

        $this->actingAs($pegawai)->get('/laporan-keuangan')->assertStatus(403);

        $pelanggan = Pelanggan::create([
            'nama' => 'Siti Aminah',
            'no_telepon' => '081234500001',
            'alamat' => 'Jl. Kenanga No. 5',
            'boleh_bayar_akhir' => true,
        ]);

        $layanan = JenisLayanan::create([
            'nama_layanan' => 'Cuci Lipat Express',
            'tingkat_kecepatan' => TingkatKecepatan::EXPRESS,
            'metode_hitung' => MetodeHitung::BERAT,
            'satuan' => 'kg',
            'harga_satuan' => 10000,
            'perlu_setrika' => false,
            'is_active' => true,
        ]);

        $transaksi = Transaksi::create([
            'nomor_nota' => 'CW-20261202-0001',
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_petugas' => $petugas->id_petugas,
            'id_layanan' => $layanan->id_layanan,
            'tanggal_penerimaan' => now('Asia/Jakarta'),
            'berat_atau_jumlah' => '3.50',
            'metode_pengambilan' => 'DIANTAR',
            'harga_satuan_snapshot' => '10000.00',
            'nilai_voucher_snapshot' => '5000.00',
            'total_kompensasi' => '0.00',
            'biaya_pembatalan' => '0.00',
            'biaya_ongkir' => '7000.00',
            'total_harga' => '37000.00', // 35000 + 7000 - 5000
            'status_pembayaran' => StatusPembayaran::DP,
            'status_transaksi' => StatusTransaksi::AKTIF,
        ]);

        Pembayaran::create([
            'nomor_nota' => $transaksi->nomor_nota,
            'id_petugas' => $petugas->id_petugas,
            'tanggal_bayar' => now('Asia/Jakarta'),
            'jenis_bayar' => JenisBayar::DP,
            'metode_bayar' => MetodeBayar::TUNAI_LOKET,
            'nominal_bayar' => '15000.00',
        ]);

        $this->actingAs($user)
            ->get('/laporan-keuangan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('LaporanKeuangan/Index')
                ->where('report.summary.pendapatan_layanan', '35000.00')
                ->where('report.summary.pendapatan_ongkir', '7000.00')
                ->where('report.summary.total_potongan_voucher', '5000.00')
                ->where('report.summary.total_tagihan_netto', '37000.00')
                ->where('report.summary.total_kas_masuk', '15000.00')
                ->where('report.summary.total_piutang_berjalan', '22000.00')
                ->has('report.items', 1)
            );

        $csvRes = $this->actingAs($user)->get('/laporan-keuangan/export');
        $csvRes->assertOk();
        $csvRes->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('CW-20261202-0001', $csvRes->streamedContent());
    }
}
