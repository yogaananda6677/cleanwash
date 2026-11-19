<?php

namespace Tests\Feature;

use App\Enums\MetodeHitung;
use App\Enums\TingkatKecepatan;
use App\Models\JenisLayanan;
use App\Models\Petugas;
use App\Models\Satuan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterSatuanTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function createPetugasUser(): User
    {
        $user = User::factory()->petugas()->create();
        Petugas::create([
            'user_id' => $user->id,
            'nama_petugas' => $user->name,
        ]);

        return $user;
    }

    public function test_guest_and_non_petugas_cannot_access_satuan_endpoints(): void
    {
        $satuan = Satuan::where('kode_satuan', 'pasang')->firstOrFail();

        $this->post('/satuan', [])->assertRedirect('/login');
        $this->put("/satuan/{$satuan->id_satuan}", [])->assertRedirect('/login');
        $this->delete("/satuan/{$satuan->id_satuan}")->assertRedirect('/login');

        $pegawai = User::factory()->pegawai()->create();
        $pengantar = User::factory()->pengantar()->create();

        foreach ([$pegawai, $pengantar] as $user) {
            $this->actingAs($user)->post('/satuan', [
                'kode_satuan' => 'box',
                'nama_satuan' => 'Box',
                'metode_hitung' => 'JUMLAH',
            ])->assertForbidden();

            $this->actingAs($user)->put("/satuan/{$satuan->id_satuan}", [
                'kode_satuan' => 'pasang',
                'nama_satuan' => 'Pasang Edit',
                'metode_hitung' => 'JUMLAH',
            ])->assertForbidden();

            $this->actingAs($user)->delete("/satuan/{$satuan->id_satuan}")->assertForbidden();
        }
    }

    public function test_petugas_can_create_new_satuan(): void
    {
        $petugas = $this->createPetugasUser();

        $response = $this->actingAs($petugas)
            ->from('/layanan')
            ->post('/satuan', [
                'kode_satuan' => 'lusin',
                'nama_satuan' => 'Lusin',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Satuan untuk 12 buah pakaian.',
                'is_active' => true,
            ]);

        $response->assertRedirect('/layanan');
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('satuan', [
            'kode_satuan' => 'lusin',
            'nama_satuan' => 'Lusin',
            'metode_hitung' => 'JUMLAH',
            'is_active' => 1,
        ]);
    }

    public function test_cannot_create_duplicate_kode_satuan(): void
    {
        $petugas = $this->createPetugasUser();

        $response = $this->actingAs($petugas)
            ->postJson('/satuan', [
                'kode_satuan' => 'pasang',
                'nama_satuan' => 'Pasangan Lain',
                'metode_hitung' => 'JUMLAH',
            ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['kode_satuan']);
    }

    public function test_petugas_can_update_satuan(): void
    {
        $petugas = $this->createPetugasUser();
        $satuan = Satuan::where('kode_satuan', 'stel')->firstOrFail();

        $response = $this->actingAs($petugas)
            ->from('/layanan')
            ->put("/satuan/{$satuan->id_satuan}", [
                'kode_satuan' => 'stel',
                'nama_satuan' => 'Setelan Lengkap (Stel)',
                'metode_hitung' => 'JUMLAH',
                'keterangan' => 'Pakaian setelan jas / seragam.',
                'is_active' => true,
            ]);

        $response->assertRedirect('/layanan');
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('satuan', [
            'id_satuan' => $satuan->id_satuan,
            'nama_satuan' => 'Setelan Lengkap (Stel)',
        ]);
    }

    public function test_cannot_delete_system_default_satuan_kg_and_pcs(): void
    {
        $petugas = $this->createPetugasUser();

        $kg = Satuan::where('kode_satuan', 'kg')->firstOrFail();
        $pcs = Satuan::where('kode_satuan', 'pcs')->firstOrFail();

        $this->actingAs($petugas)
            ->delete("/satuan/{$kg->id_satuan}")
            ->assertSessionHasErrors(['satuan']);

        $this->actingAs($petugas)
            ->delete("/satuan/{$pcs->id_satuan}")
            ->assertSessionHasErrors(['satuan']);

        $this->assertDatabaseHas('satuan', ['kode_satuan' => 'kg']);
        $this->assertDatabaseHas('satuan', ['kode_satuan' => 'pcs']);
    }

    public function test_cannot_delete_satuan_used_by_jenis_layanan(): void
    {
        $petugas = $this->createPetugasUser();

        JenisLayanan::create([
            'nama_layanan' => 'Cuci Sepatu Premium',
            'tingkat_kecepatan' => TingkatKecepatan::REGULER,
            'metode_hitung' => MetodeHitung::JUMLAH,
            'satuan' => 'pasang',
            'harga_satuan' => '30000.00',
            'perlu_setrika' => false,
            'is_active' => true,
        ]);

        $pasang = Satuan::where('kode_satuan', 'pasang')->firstOrFail();

        $response = $this->actingAs($petugas)
            ->delete("/satuan/{$pasang->id_satuan}");

        $response->assertSessionHasErrors(['satuan']);
        $this->assertDatabaseHas('satuan', ['kode_satuan' => 'pasang']);
    }

    public function test_petugas_can_delete_unused_custom_satuan(): void
    {
        $petugas = $this->createPetugasUser();

        $custom = Satuan::create([
            'kode_satuan' => 'karung',
            'nama_satuan' => 'Karung',
            'metode_hitung' => 'JUMLAH',
            'is_active' => true,
        ]);

        $response = $this->actingAs($petugas)
            ->from('/layanan')
            ->delete("/satuan/{$custom->id_satuan}");

        $response->assertRedirect('/layanan');
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('satuan', ['kode_satuan' => 'karung']);
    }

    public function test_service_can_be_created_and_updated_with_custom_satuan_pasang(): void
    {
        $petugas = $this->createPetugasUser();

        $response = $this->actingAs($petugas)
            ->post('/layanan', [
                'nama_layanan' => 'Cuci Sepatu Sneaker',
                'tingkat_kecepatan' => 'REGULER',
                'metode_hitung' => 'JUMLAH',
                'satuan' => 'pasang',
                'harga_satuan' => '25000.00',
                'perlu_setrika' => false,
                'is_active' => true,
            ]);

        $response->assertRedirect('/layanan');
        $response->assertSessionHas('success');

        $layanan = JenisLayanan::where('nama_layanan', 'Cuci Sepatu Sneaker')->firstOrFail();
        $this->assertSame('pasang', $layanan->satuan instanceof \BackedEnum ? $layanan->satuan->value : (string) $layanan->satuan);
        $this->assertSame(MetodeHitung::JUMLAH, $layanan->metode_hitung);

        // Update with custom unit lembar
        $this->actingAs($petugas)
            ->put("/layanan/{$layanan->id_layanan}", [
                'nama_layanan' => 'Cuci Sepatu Sneaker',
                'tingkat_kecepatan' => 'REGULER',
                'metode_hitung' => 'JUMLAH',
                'satuan' => 'lembar',
                'harga_satuan' => '27000.00',
                'perlu_setrika' => false,
                'is_active' => true,
            ])
            ->assertRedirect('/layanan');

        $fresh = $layanan->fresh();
        $this->assertSame('lembar', $fresh->satuan instanceof \BackedEnum ? $fresh->satuan->value : (string) $fresh->satuan);
    }
}
