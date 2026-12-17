<?php

namespace Tests\Feature;

use App\Enums\MetodeBayar;
use App\Enums\MetodeHitung;
use App\Enums\StatusPembayaran;
use App\Enums\StatusTransaksi;
use App\Enums\TingkatKecepatan;
use App\Models\AuditLog;
use App\Models\JenisLayanan;
use App\Models\Pelanggan;
use App\Models\Petugas;
use App\Models\Transaksi;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EngineeringEnhancementsTest extends TestCase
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

    public function test_petugas_can_toggle_other_staff_active_status_but_cannot_deactivate_self(): void
    {
        $petugas = $this->createPetugas();
        $kurir = User::factory()->pengantar()->create(['name' => 'Kurir A', 'is_active' => true]);

        // Cannot deactivate self
        $this->actingAs($petugas)
            ->patch("/staf/{$petugas->id}/toggle-active")
            ->assertRedirect('/staf')
            ->assertSessionHas('error');
        $this->assertTrue((bool) $petugas->fresh()->is_active);

        // Deactivate another staff member
        $this->actingAs($petugas)
            ->patch("/staf/{$kurir->id}/toggle-active")
            ->assertRedirect('/staf')
            ->assertSessionHas('success');
        $this->assertFalse((bool) $kurir->fresh()->is_active);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'STAFF_STATUS_TOGGLED',
            'subject_id' => (string) $kurir->id,
        ]);

        // Reactivate
        $this->actingAs($petugas)
            ->patch("/staf/{$kurir->id}/toggle-active")
            ->assertRedirect('/staf');
        $this->assertTrue((bool) $kurir->fresh()->is_active);
    }

    public function test_non_cash_payments_pickup_origin_sla_and_refund_payout_integrate_with_laporan_keuangan(): void
    {
        $petugas = $this->createPetugas();

        $pelanggan = Pelanggan::create([
            'nama' => 'Budi NonCash',
            'no_telepon' => '081299990001',
            'alamat' => 'Jl. Kaliurang KM 5',
            'boleh_bayar_akhir' => false,
        ]);

        $layananExpress = JenisLayanan::create([
            'nama_layanan' => 'Cuci Setrika Express',
            'tingkat_kecepatan' => TingkatKecepatan::EXPRESS,
            'metode_hitung' => MetodeHitung::BERAT,
            'satuan' => 'kg',
            'harga_satuan' => 10000,
            'perlu_setrika' => true,
            'is_active' => true,
        ]);

        // Create transaction via DIJEMPUT_KURIR with QRIS DP Rp 30.000
        $this->actingAs($petugas)->post('/transaksi', [
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_layanan' => $layananExpress->id_layanan,
            'berat_atau_jumlah' => '3.00',
            'metode_penerimaan' => 'DIJEMPUT_KURIR',
            'metode_pengambilan' => 'AMBIL_SENDIRI',
            'metode_bayar' => MetodeBayar::QRIS->value,
            'nominal_dp' => '30000',
            'detail_pakaian' => [
                ['jenis_pakaian' => 'Kemeja', 'jumlah_potong' => 4, 'kondisi_pakaian' => 'Baik'],
            ],
        ])->assertRedirect();

        $transaksi = Transaksi::firstOrFail();
        $this->assertSame('DIJEMPUT_KURIR', $transaksi->metode_penerimaan);
        $this->assertNotNull($transaksi->estimasi_selesai);
        $this->assertEquals(
            24,
            (int) round($transaksi->tanggal_penerimaan->diffInHours($transaksi->estimasi_selesai))
        );

        // Simulate weight drop reducing total_harga from 30000 to 20000 -> overpayment refund 10000
        $transaksi->update([
            'berat_atau_jumlah' => '2.00',
            'total_harga' => '20000.00',
            'status_pembayaran' => StatusPembayaran::LUNAS,
            'status_transaksi' => StatusTransaksi::AKTIF,
        ]);

        // Disburse refund of 10000
        $this->actingAs($petugas)
            ->post("/transaksi/{$transaksi->nomor_nota}/pengembalian-dana")
            ->assertRedirect("/transaksi/{$transaksi->nomor_nota}")
            ->assertSessionHas('success');

        $transaksi->refresh();
        $this->assertSame('10000.00', (string) $transaksi->dana_dikembalikan);
        $this->assertNotNull($transaksi->waktu_pengembalian_dana);

        // Duplicate refund disbursement is rejected
        $this->actingAs($petugas)
            ->post("/transaksi/{$transaksi->nomor_nota}/pengembalian-dana")
            ->assertSessionHasErrors('dana_dikembalikan');

        // Verify Laporan Keuangan reflects QRIS inflow (30000), refund outflow (10000), and net cash (20000)
        $this->actingAs($petugas)
            ->get('/laporan-keuangan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('LaporanKeuangan/Index')
                ->where('report.summary.total_kas_qris', '30000.00')
                ->where('report.summary.total_kas_non_tunai', '30000.00')
                ->where('report.summary.total_kas_masuk', '30000.00')
                ->where('report.summary.total_refund_dicairkan', '10000.00')
                ->where('report.summary.total_refund_belum_dicairkan', '0.00')
                ->where('report.summary.saldo_kas_bersih', '20000.00')
            );

        // Verify filter metode_pengambilan on /transaksi
        $this->actingAs($petugas)
            ->get('/transaksi?metode_pengambilan=AMBIL_SENDIRI')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.metode_pengambilan', 'AMBIL_SENDIRI')
                ->has('transaksi.data', 1)
            );

        $this->actingAs($petugas)
            ->get('/transaksi?metode_pengambilan=DIANTAR')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.metode_pengambilan', 'DIANTAR')
                ->has('transaksi.data', 0)
            );
    }

    public function test_audit_log_service_exposes_all_domain_actions(): void
    {
        $actions = app(AuditLogService::class)->getAvailableActions();

        foreach ([
            'METODE_PENGAMBILAN_CHANGED',
            'COD_PAYMENT_AND_HANDOVER',
            'CASH_SETTLEMENT_SUBMITTED',
            'CASH_RECONCILIATION_VALIDATED',
            'STAFF_STATUS_TOGGLED',
            'REFUND_DISBURSED',
        ] as $expected) {
            $this->assertContains($expected, $actions);
        }

        $this->assertInstanceOf(AuditLog::class, new AuditLog);
    }
}
