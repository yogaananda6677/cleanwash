<?php

namespace Tests\Feature;

use App\Enums\MetodeBayar;
use App\Enums\MetodeHitung;
use App\Enums\SatuanLayanan;
use App\Enums\StatusItemPengantaran;
use App\Enums\StatusPembayaran;
use App\Enums\StatusPengantaran;
use App\Enums\StatusSetoranKas;
use App\Enums\StatusTransaksi;
use App\Enums\TahapProduksi;
use App\Enums\TingkatKecepatan;
use App\Models\AuditLog;
use App\Models\ItemPengantaran;
use App\Models\JenisLayanan;
use App\Models\Pegawai;
use App\Models\Pelanggan;
use App\Models\Pembayaran;
use App\Models\Pengantaran;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\Transaksi;
use App\Models\User;
use App\Services\JenisLayananService;
use App\Services\PengantaranService;
use App\Services\ProduksiService;
use App\Services\TransaksiService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PengantaranCodAndCashSettlementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function createPetugasUser(string $name = 'Kasir Rina'): User
    {
        $user = User::factory()->petugas()->create(['name' => $name]);
        Petugas::create([
            'user_id' => $user->id,
            'nama_petugas' => $user->name,
        ]);

        return $user;
    }

    private function createPegawaiUser(string $name = 'Pegawai Budi'): User
    {
        $user = User::factory()->pegawai()->create(['name' => $name]);
        Pegawai::create([
            'user_id' => $user->id,
            'nama_pegawai' => $user->name,
        ]);

        return $user;
    }

    private function createPengantarUser(string $name = 'Kurir Andi'): User
    {
        $user = User::factory()->pengantar()->create(['name' => $name]);
        PetugasPengantaran::create([
            'user_id' => $user->id,
            'nama_petugas_antar' => $user->name,
        ]);

        return $user;
    }

    private function createPelanggan(string $nama, string $phone, bool $bolehBayarAkhir = false, ?float $lat = -7.77123, ?float $lng = 110.37812): Pelanggan
    {
        return Pelanggan::create([
            'nama' => $nama,
            'no_telepon' => $phone,
            'alamat' => 'Jl. Kaliurang KM 5 No. 12',
            'latitude' => $lat,
            'longitude' => $lng,
            'boleh_bayar_akhir' => $bolehBayarAkhir,
        ]);
    }

    private function createLayanan(): JenisLayanan
    {
        return app(JenisLayananService::class)->create([
            'nama_layanan' => 'Cuci Setrika Reguler',
            'tingkat_kecepatan' => TingkatKecepatan::REGULER->value,
            'metode_hitung' => MetodeHitung::BERAT->value,
            'satuan' => SatuanLayanan::KG->value,
            'harga_satuan' => '10000.00',
            'perlu_setrika' => true,
            'is_active' => true,
        ]);
    }

    private function createSelesaiTransaksi(
        Petugas $petugas,
        Pegawai $pegawai,
        Pelanggan $pelanggan,
        JenisLayanan $layanan,
        string $qty = '2.00',
        string $dp = '5000.00' // Total 20.000, DP 5.000, Sisa 15.000
    ): Transaksi {
        $trx = app(TransaksiService::class)->buatTransaksi($petugas, [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_layanan' => $layanan->id_layanan,
            'berat_atau_jumlah' => $qty,
            'nominal_dp' => $dp,
            'detail_pakaian' => [
                ['jenis_pakaian' => 'Kemeja', 'jumlah_potong' => 2, 'kondisi_pakaian' => 'Baik'],
            ],
        ]);

        foreach ([
            TahapProduksi::DICUCI->value,
            TahapProduksi::DIKERINGKAN->value,
            TahapProduksi::DISETRIKA->value,
            TahapProduksi::SELESAI->value,
        ] as $tahap) {
            $trx = app(ProduksiService::class)->ubahStatusProduksi($trx->nomor_nota, $pegawai, [
                'tahap_status' => $tahap,
            ]);
        }

        return $trx;
    }

    public function test_ac_cod_02_and_03_courier_receives_cod_payment_atomically_satisfies_kk06(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 11, 19, 10, 0, 0, 'Asia/Jakarta'));

        $petugasUser = $this->createPetugasUser();
        $pegawaiUser = $this->createPegawaiUser();
        $kurirUser = $this->createPengantarUser();

        $petugas = $petugasUser->petugas;
        $pegawai = $pegawaiUser->pegawai;
        $kurir = $kurirUser->petugasPengantaran;

        $layanan = $this->createLayanan();
        $pelanggan = $this->createPelanggan('Pak Joko', '081299990001', false);

        // Transaction with Total 20.000, DP 5.000, Sisa 15.000
        $trx = $this->createSelesaiTransaksi($petugas, $pegawai, $pelanggan, $layanan, '2.00', '5000.00');

        $pengantaran = app(PengantaranService::class)->buatJadwal($petugas, [
            'id_petugas_antar' => $kurir->id_petugas_antar,
            'tanggal_pengantaran' => '2026-11-19',
            'nomor_nota_list' => [$trx->nomor_nota],
        ], $petugasUser);

        $item = $pengantaran->itemPengantaran()->firstOrFail();

        // Start delivery
        $this->actingAs($kurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/mulai");
        // Advance item: MENUNGGU -> DIAMBIL -> DALAM_PERJALANAN
        $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/status", [
            'status_terima_pelanggan' => StatusItemPengantaran::DIAMBIL->value,
        ]);
        $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/status", [
            'status_terima_pelanggan' => StatusItemPengantaran::DALAM_PERJALANAN->value,
        ]);

        $item->refresh();
        $this->assertEquals(StatusItemPengantaran::DALAM_PERJALANAN, $item->status_terima_pelanggan);

        // 1. Regular customer pays insufficient cash (Rp 10.000 < sisa Rp 15.000) -> Rejected
        $responseInsufficient = $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/terima-cod", [
            'nominal_tunai_diterima' => '10000',
        ]);
        $responseInsufficient->assertSessionHasErrors('nominal_tunai_diterima');

        // Verify transaction is still SELESAI and not lunas
        $trx->refresh();
        $this->assertEquals(StatusTransaksi::SELESAI, $trx->status_transaksi);
        $this->assertEquals(StatusPembayaran::DP, $trx->status_pembayaran);

        // 2. Customer pays Rp 20.000 (sisa Rp 15.000, kembalian Rp 5.000) -> Success!
        $responseSuccess = $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/terima-cod", [
            'nominal_tunai_diterima' => '20000',
        ]);
        $responseSuccess->assertRedirect(route('pengantaran.show', ['pengantaran' => $pengantaran->id_pengantaran]));
        $responseSuccess->assertSessionHas('success');

        // Check Pembayaran record
        $pembayaran = Pembayaran::where('nomor_nota', $trx->nomor_nota)
            ->where('metode_bayar', MetodeBayar::TUNAI_COD)
            ->first();
        $this->assertNotNull($pembayaran);
        $this->assertEquals('15000.00', (string) $pembayaran->nominal_bayar);
        $this->assertEquals($kurir->id_petugas_antar, $pembayaran->id_petugas_antar);
        $this->assertEquals($pengantaran->id_pengantaran, $pembayaran->id_pengantaran);

        // Check Transaksi status updated to LUNAS and DIAMBIL
        $trx->refresh();
        $this->assertEquals(StatusPembayaran::LUNAS, $trx->status_pembayaran);
        $this->assertEquals(StatusTransaksi::DIAMBIL, $trx->status_transaksi);
        $this->assertNotNull($trx->diambil_pada);

        // Check ItemPengantaran updated to DITERIMA
        $item->refresh();
        $this->assertEquals(StatusItemPengantaran::DITERIMA, $item->status_terima_pelanggan);

        // Check Pengantaran total_kas_diterima & status_setoran_kas
        $pengantaran->refresh();
        $this->assertEquals('15000.00', (string) $pengantaran->total_kas_diterima);
        $this->assertEquals(StatusSetoranKas::BELUM_DISETOR, $pengantaran->status_setoran_kas);
        $this->assertEquals(StatusPengantaran::SELESAI, $pengantaran->status_pengantaran);

        // Check AuditLog
        $log = AuditLog::where('action', 'COD_PAYMENT_AND_HANDOVER')
            ->where('subject_id', $trx->nomor_nota)
            ->first();
        $this->assertNotNull($log);
        $this->assertEquals('20000.00', $log->payload_after['nominal_tunai_diterima']);
        $this->assertEquals('15000.00', $log->payload_after['nominal_bayar']);
        $this->assertEquals('5000.00', $log->payload_after['kembalian']);
    }

    public function test_ac_cod_05_and_06_cash_reconciliation_workflow(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 11, 19, 11, 0, 0, 'Asia/Jakarta'));

        $petugasUser = $this->createPetugasUser();
        $pegawaiUser = $this->createPegawaiUser();
        $kurirUser = $this->createPengantarUser('Kurir Andi');
        $otherKurirUser = $this->createPengantarUser('Kurir Lain');

        $petugas = $petugasUser->petugas;
        $pegawai = $pegawaiUser->pegawai;
        $kurir = $kurirUser->petugasPengantaran;

        $layanan = $this->createLayanan();
        $pelanggan = $this->createPelanggan('Bu Rini', '081299990002');

        $trx = $this->createSelesaiTransaksi($petugas, $pegawai, $pelanggan, $layanan, '2.00', '10000.00'); // Sisa 10.000

        $pengantaran = app(PengantaranService::class)->buatJadwal($petugas, [
            'id_petugas_antar' => $kurir->id_petugas_antar,
            'tanggal_pengantaran' => '2026-11-19',
            'nomor_nota_list' => [$trx->nomor_nota],
        ], $petugasUser);

        $item = $pengantaran->itemPengantaran()->firstOrFail();

        // 1. Courier tries to submit cash before delivery is completed -> Rejected
        $resEarly = $this->actingAs($kurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/ajukan-setoran");
        $resEarly->assertSessionHasErrors('status_setoran_kas');

        // Advance to DALAM_PERJALANAN and accept COD
        $this->actingAs($kurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/mulai");
        $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/status", [
            'status_terima_pelanggan' => StatusItemPengantaran::DIAMBIL->value,
        ]);
        $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/status", [
            'status_terima_pelanggan' => StatusItemPengantaran::DALAM_PERJALANAN->value,
        ]);
        $this->actingAs($kurirUser)->post("/pengantaran/item/{$item->id_item_antar}/terima-cod", [
            'nominal_tunai_diterima' => '10000',
        ]);

        $pengantaran->refresh();
        $this->assertEquals(StatusPengantaran::SELESAI, $pengantaran->status_pengantaran);
        $this->assertEquals(StatusSetoranKas::BELUM_DISETOR, $pengantaran->status_setoran_kas);

        // 2. Other courier cannot submit this session's cash -> 403
        $resForbidden = $this->actingAs($otherKurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/ajukan-setoran");
        $resForbidden->assertStatus(403);

        // 3. Assigned courier submits cash -> Success
        $resSubmit = $this->actingAs($kurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/ajukan-setoran");
        $resSubmit->assertRedirect(route('pengantaran.show', ['pengantaran' => $pengantaran->id_pengantaran]));
        $resSubmit->assertSessionHas('success');

        $pengantaran->refresh();
        $this->assertEquals(StatusSetoranKas::MENUNGGU_VALIDASI, $pengantaran->status_setoran_kas);

        $logSubmit = AuditLog::where('action', 'CASH_SETTLEMENT_SUBMITTED')->first();
        $this->assertNotNull($logSubmit);

        // 4. Courier cannot validate own cash -> 403 (role:PETUGAS required)
        $resCourierValidate = $this->actingAs($kurirUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/validasi-setoran", [
            'catatan_setoran' => 'Coba validasi sendiri',
        ]);
        $resCourierValidate->assertStatus(403);

        // 5. Cashier validates physical cash -> Success!
        $resValidate = $this->actingAs($petugasUser)->post("/pengantaran/{$pengantaran->id_pengantaran}/validasi-setoran", [
            'catatan_setoran' => 'Fisik uang pas Rp 10.000 telah dihitung dan disimpan di kas kasir.',
        ]);
        $resValidate->assertRedirect(route('pengantaran.show', ['pengantaran' => $pengantaran->id_pengantaran]));
        $resValidate->assertSessionHas('success');

        $pengantaran->refresh();
        $this->assertEquals(StatusSetoranKas::TERVALIDASI_KASIR, $pengantaran->status_setoran_kas);
        $this->assertEquals($petugas->id_petugas, $pengantaran->id_petugas_kasir_verifikasi);
        $this->assertNotNull($pengantaran->waktu_setor_kas);
        $this->assertEquals('Fisik uang pas Rp 10.000 telah dihitung dan disimpan di kas kasir.', $pengantaran->catatan_setoran);

        $logValidate = AuditLog::where('action', 'CASH_RECONCILIATION_VALIDATED')->first();
        $this->assertNotNull($logValidate);
    }

    public function test_ac_cod_01_detail_view_provides_coordinates_and_cash_summary(): void
    {
        $petugasUser = $this->createPetugasUser();
        $pegawaiUser = $this->createPegawaiUser();
        $kurirUser = $this->createPengantarUser();

        $petugas = $petugasUser->petugas;
        $pegawai = $pegawaiUser->pegawai;
        $kurir = $kurirUser->petugasPengantaran;

        $layanan = $this->createLayanan();
        $pelanggan = $this->createPelanggan('Pak Bambang', '081299990003', false, -7.77800, 110.38500);

        $trx = $this->createSelesaiTransaksi($petugas, $pegawai, $pelanggan, $layanan, '2.00', '20000.00');

        $pengantaran = app(PengantaranService::class)->buatJadwal($petugas, [
            'id_petugas_antar' => $kurir->id_petugas_antar,
            'tanggal_pengantaran' => now('Asia/Jakarta')->toDateString(),
            'nomor_nota_list' => [$trx->nomor_nota],
        ], $petugasUser);

        $response = $this->actingAs($kurirUser)->get("/pengantaran/{$pengantaran->id_pengantaran}");
        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Pengantaran/Show')
            ->has('outletLocation', fn (Assert $outlet) => $outlet
                ->where('latitude', -7.78287)
                ->where('longitude', 110.36708)
                ->etc()
            )
            ->has('pengantaran', fn (Assert $p) => $p
                ->where('id_pengantaran', $pengantaran->id_pengantaran)
                ->where('total_kas_diterima', '0.00')
                ->where('status_setoran_kas', StatusSetoranKas::TIDAK_ADA_KAS->value)
                ->where('total_transaksi_cod', 0)
                ->has('items.0.transaksi.pelanggan', fn (Assert $pel) => $pel
                    ->where('nama', 'Pak Bambang')
                    ->where('latitude', -7.77800)
                    ->where('longitude', 110.38500)
                    ->etc()
                )
                ->etc()
            )
        );
    }
}
