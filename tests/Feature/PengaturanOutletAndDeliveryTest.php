<?php

namespace Tests\Feature;

use App\Enums\MetodeHitung;
use App\Enums\StatusPembayaran;
use App\Enums\StatusTransaksi;
use App\Enums\TingkatKecepatan;
use App\Models\JenisLayanan;
use App\Models\Pelanggan;
use App\Models\PengaturanOutlet;
use App\Models\Petugas;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PengaturanOutletAndDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private function createPetugas(): User
    {
        $user = User::factory()->petugas()->create(['name' => 'Rina Kasir']);
        Petugas::create([
            'user_id' => $user->id,
            'nama_petugas' => 'Rina Kasir',
            'no_telepon' => '081234567890',
        ]);

        return $user;
    }

    public function test_petugas_can_view_and_update_pengaturan_outlet_with_decimal_radius(): void
    {
        $petugas = $this->createPetugas();
        $pegawai = User::factory()->pegawai()->create();

        $this->actingAs($pegawai)->get('/pengaturan-outlet')->assertStatus(403);

        $this->actingAs($petugas)->get('/pengaturan-outlet')->assertOk();

        $response = $this->actingAs($petugas)->put('/pengaturan-outlet', [
            'nama_outlet' => 'CleanWash Pusat Test',
            'alamat_lengkap' => 'Jl. Malioboro No. 1, Yogyakarta',
            'no_telepon' => '0274123456',
            'latitude' => -7.795580,
            'longitude' => 110.369490,
            'radius_bebas_ongkir_km' => 1.50,
            'tarif_ongkir_dasar' => 5000,
            'tarif_ongkir_per_km' => 2500,
            'is_ongkir_aktif' => true,
        ]);

        $response->assertRedirect();
        $setting = PengaturanOutlet::firstOrFail();
        $this->assertSame('CleanWash Pusat Test', $setting->nama_outlet);
        $this->assertSame('1.50', (string) $setting->radius_bebas_ongkir_km);
    }

    public function test_delivery_method_calculates_ongkir_and_allows_switching_before_handover(): void
    {
        $petugas = $this->createPetugas();

        PengaturanOutlet::create([
            'nama_outlet' => 'CleanWash Pusat',
            'alamat_lengkap' => 'Jl. Pusat',
            'no_telepon' => '0274000111',
            'latitude' => -7.800000,
            'longitude' => 110.370000,
            'radius_bebas_ongkir_km' => 1.00,
            'tarif_ongkir_dasar' => 5000,
            'tarif_ongkir_per_km' => 2000,
            'is_ongkir_aktif' => true,
        ]);

        // Customer ~5 km away from outlet
        $pelanggan = Pelanggan::create([
            'nama' => 'Budi Santoso',
            'no_telepon' => '081122334455',
            'alamat' => 'Jl. Kaliurang KM 5',
            'latitude' => -7.755000,
            'longitude' => 110.375000,
            'boleh_bayar_akhir' => false,
        ]);

        $layanan = JenisLayanan::create([
            'nama_layanan' => 'Cuci Komplit Reguler',
            'tingkat_kecepatan' => TingkatKecepatan::REGULER,
            'metode_hitung' => MetodeHitung::BERAT,
            'satuan' => 'kg',
            'harga_satuan' => 7000,
            'perlu_setrika' => true,
            'is_active' => true,
        ]);

        // Create transaction with DIANTAR
        $createRes = $this->actingAs($petugas)->post('/transaksi', [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_layanan' => $layanan->id_layanan,
            'berat_atau_jumlah' => '2.50',
            'metode_pengambilan' => 'DIANTAR',
            'nominal_dp' => 0,
            'detail_pakaian' => [
                ['jenis_pakaian' => 'Kemeja', 'jumlah_potong' => 3, 'kondisi_pakaian' => 'Baik'],
            ],
        ]);

        $createRes->assertRedirect();
        $transaksi = Transaksi::firstOrFail();
        $this->assertSame('DIANTAR', $transaksi->metode_pengambilan);
        $this->assertGreaterThan(0, (float) $transaksi->biaya_ongkir);

        $expectedSubtotal = 2.5 * 7000; // 17500
        $expectedTotalWithOngkir = $expectedSubtotal + (float) $transaksi->biaya_ongkir;
        $this->assertEqualsWithDelta($expectedTotalWithOngkir, (float) $transaksi->total_harga, 0.01);

        // Switch from DIANTAR -> AMBIL_SENDIRI
        $switchRes = $this->actingAs($petugas)->put("/transaksi/{$transaksi->nomor_nota}/metode-pengambilan", [
            'metode_pengambilan' => 'AMBIL_SENDIRI',
        ]);
        $switchRes->assertRedirect();
        $transaksi->refresh();
        $this->assertSame('AMBIL_SENDIRI', $transaksi->metode_pengambilan);
        $this->assertSame('0.00', (string) $transaksi->biaya_ongkir);
        $this->assertSame('17500.00', (string) $transaksi->total_harga);

        // Switch back AMBIL_SENDIRI -> DIANTAR
        $this->actingAs($petugas)->put("/transaksi/{$transaksi->nomor_nota}/metode-pengambilan", [
            'metode_pengambilan' => 'DIANTAR',
        ])->assertRedirect();
        $transaksi->refresh();
        $this->assertSame('DIANTAR', $transaksi->metode_pengambilan);
        $this->assertGreaterThan(0, (float) $transaksi->biaya_ongkir);

        // Block switching when already DIAMBIL
        $transaksi->update([
            'status_transaksi' => StatusTransaksi::DIAMBIL,
            'status_pembayaran' => StatusPembayaran::LUNAS,
        ]);
        $blockedRes = $this->actingAs($petugas)->put("/transaksi/{$transaksi->nomor_nota}/metode-pengambilan", [
            'metode_pengambilan' => 'AMBIL_SENDIRI',
        ]);
        $blockedRes->assertSessionHasErrors('metode_pengambilan');
    }
}
