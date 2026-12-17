<?php

namespace Tests\Feature;

use App\Enums\MetodeHitung;
use App\Enums\StatusPembayaran;
use App\Enums\StatusTransaksi;
use App\Enums\TingkatKecepatan;
use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\JenisLayanan;
use App\Models\Pegawai;
use App\Models\Pelanggan;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\Transaksi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SuperadminAndStaffHierarchyTest extends TestCase
{
    use RefreshDatabase;

    public function test_superadmin_can_monitor_system_health_and_non_superadmin_is_blocked(): void
    {
        $superadmin = User::factory()->superadmin()->create(['name' => 'Super Admin']);
        $petugas = User::factory()->petugas()->create(['name' => 'Rina Kasir']);
        $pegawai = User::factory()->pegawai()->create();

        $this->actingAs($petugas)->get('/kesehatan-sistem')->assertStatus(403);
        $this->actingAs($pegawai)->get('/kesehatan-sistem')->assertStatus(403);

        $this->actingAs($superadmin)
            ->get('/kesehatan-sistem')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Sistem/Kesehatan')
                ->where('health.database.connected', true)
                ->where('health.accounts.total', 3)
                ->has('health.runtime.php_version')
                ->has('health.storage.writable')
            );

        $this->actingAs($superadmin)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard/Index')
                ->where('summary.role', UserRole::SUPERADMIN->value)
            );
    }

    public function test_superadmin_audit_view_redacts_customer_pii_while_petugas_sees_operational_details(): void
    {
        $superadmin = User::factory()->superadmin()->create(['name' => 'Super Admin']);
        $petugasUser = User::factory()->petugas()->create(['name' => 'Rina Kasir']);
        $petugas = Petugas::create([
            'user_id' => $petugasUser->id,
            'nama_petugas' => 'Rina Kasir',
            'no_telepon' => '081234567890',
        ]);

        $pelanggan = Pelanggan::create([
            'nama' => 'Siti Aminah',
            'no_telepon' => '081234567801',
            'alamat' => 'Jl. Rahasia No. 99',
            'boleh_bayar_akhir' => true,
        ]);

        $layanan = JenisLayanan::create([
            'nama_layanan' => 'Cuci Setrika',
            'tingkat_kecepatan' => TingkatKecepatan::REGULER,
            'metode_hitung' => MetodeHitung::BERAT,
            'satuan' => 'kg',
            'harga_satuan' => 8000,
            'perlu_setrika' => true,
            'is_active' => true,
        ]);

        Transaksi::create([
            'nomor_nota' => 'CW-20261203-0001',
            'id_pelanggan' => $pelanggan->id_pelanggan,
            'id_petugas' => $petugas->id_petugas,
            'id_layanan' => $layanan->id_layanan,
            'tanggal_penerimaan' => now('Asia/Jakarta'),
            'berat_atau_jumlah' => '2.00',
            'metode_pengambilan' => 'AMBIL_SENDIRI',
            'harga_satuan_snapshot' => '8000.00',
            'nilai_voucher_snapshot' => '0.00',
            'total_kompensasi' => '0.00',
            'biaya_pembatalan' => '0.00',
            'biaya_ongkir' => '0.00',
            'total_harga' => '16000.00',
            'status_pembayaran' => StatusPembayaran::BELUM_LUNAS,
            'status_transaksi' => StatusTransaksi::DIAMBIL,
            'diambil_pada' => now('Asia/Jakarta'),
        ]);

        AuditLog::create([
            'user_id' => $petugasUser->id,
            'actor_role' => UserRole::PETUGAS->value,
            'action' => 'TRANSAKSI_CREATED',
            'subject_type' => Transaksi::class,
            'subject_id' => 'CW-20261203-0001',
            'payload_before' => null,
            'payload_after' => [
                'nama_pelanggan' => 'Siti Aminah',
                'no_telepon' => '081234567801',
                'alamat' => 'Jl. Rahasia No. 99',
            ],
            'created_at' => now('Asia/Jakarta'),
        ]);

        // Superadmin sees redacted PII + privacyMode = true
        $this->actingAs($superadmin)
            ->get('/audit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Audit/Index')
                ->where('privacyMode', true)
                ->where('piutangSummary.items.0.pelanggan.nama', 'S*** A****')
                ->where('piutangSummary.items.0.pelanggan.no_telepon', '0812*****801')
                ->where('logs.data.0.payload_after.alamat', '[DISAMARKAN UNTUK PRIVASI]')
                ->where('logs.data.0.payload_after.nama_pelanggan', 'S*** A****')
            );

        // Petugas sees operational customer info + privacyMode = false
        $this->actingAs($petugasUser)
            ->get('/audit')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('privacyMode', false)
                ->where('piutangSummary.items.0.pelanggan.nama', 'Siti Aminah')
            );
    }

    public function test_role_hierarchy_for_direct_add_and_invite(): void
    {
        $superadmin = User::factory()->superadmin()->create(['name' => 'Super Admin']);
        $petugas = User::factory()->petugas()->create(['name' => 'Rina Kasir']);

        // Superadmin CAN create PETUGAS directly
        $this->actingAs($superadmin)
            ->post('/staf/direct', [
                'nama' => 'Kasir Baru',
                'email' => 'kasir.baru@cleanwash.local',
                'role' => UserRole::PETUGAS->value,
                'password' => 'PasswordKuat123!',
                'password_confirmation' => 'PasswordKuat123!',
            ])
            ->assertRedirect('/staf')
            ->assertSessionHas('success');

        $newKasir = User::where('email', 'kasir.baru@cleanwash.local')->firstOrFail();
        $this->assertSame(UserRole::PETUGAS, $newKasir->role);
        $this->assertNotNull(Petugas::where('user_id', $newKasir->id)->first());

        // Petugas CANNOT create another PETUGAS or SUPERADMIN
        $this->actingAs($petugas)
            ->post('/staf/direct', [
                'nama' => 'Kasir Ilegal',
                'email' => 'kasir.ilegal@cleanwash.local',
                'role' => UserRole::PETUGAS->value,
                'password' => 'PasswordKuat123!',
                'password_confirmation' => 'PasswordKuat123!',
            ])
            ->assertSessionHasErrors('role');

        $this->actingAs($petugas)
            ->post('/staf/invite', [
                'nama' => 'Superadmin Ilegal',
                'email' => 'sa.ilegal@cleanwash.local',
                'no_whatsapp' => '081234567890',
                'role' => UserRole::SUPERADMIN->value,
            ])
            ->assertSessionHasErrors('role');

        // Petugas CANNOT deactivate Superadmin or another Petugas
        $this->actingAs($petugas)
            ->patch("/staf/{$superadmin->id}/toggle-active")
            ->assertStatus(403);
        $this->actingAs($petugas)
            ->patch("/staf/{$newKasir->id}/toggle-active")
            ->assertStatus(403);

        // Petugas CAN create PEGAWAI & PENGANTAR directly
        $this->actingAs($petugas)
            ->post('/staf/direct', [
                'nama' => 'Pegawai Baru',
                'email' => 'pegawai.baru@cleanwash.local',
                'role' => UserRole::PEGAWAI->value,
                'password' => 'PasswordKuat123!',
                'password_confirmation' => 'PasswordKuat123!',
            ])
            ->assertRedirect('/staf')
            ->assertSessionHas('success');
        $this->assertNotNull(Pegawai::where('nama_pegawai', 'Pegawai Baru')->first());

        $this->actingAs($petugas)
            ->post('/staf/direct', [
                'nama' => 'Kurir Baru',
                'email' => 'kurir.baru@cleanwash.local',
                'role' => UserRole::PENGANTAR->value,
                'password' => 'PasswordKuat123!',
                'password_confirmation' => 'PasswordKuat123!',
            ])
            ->assertRedirect('/staf')
            ->assertSessionHas('success');
        $this->assertNotNull(PetugasPengantaran::where('nama_petugas_antar', 'Kurir Baru')->first());
    }
}
