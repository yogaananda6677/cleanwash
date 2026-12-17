<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\StaffInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StaffInvitationAndActivationTest extends TestCase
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

    public function test_petugas_can_invite_courier_and_candidate_can_self_activate(): void
    {
        $petugas = $this->createPetugas();

        $this->actingAs($petugas)->get('/staf')->assertOk();

        $inviteRes = $this->actingAs($petugas)->post('/staf/invite', [
            'nama' => 'Dedi Kurir Baru',
            'email' => 'dedi.baru@cleanwash.test',
            'no_whatsapp' => '081999888777',
            'role' => UserRole::PENGANTAR->value,
        ]);
        $inviteRes->assertRedirect();

        $invitation = StaffInvitation::where('email', 'dedi.baru@cleanwash.test')->firstOrFail();
        $this->assertSame(UserRole::PENGANTAR->value, (string) ($invitation->role instanceof \BackedEnum ? $invitation->role->value : $invitation->role));
        $this->assertNull($invitation->activated_at);

        // Resend refreshes token
        $oldToken = $invitation->token;
        $this->actingAs($petugas)->post("/staf/invite/{$invitation->id}/resend")->assertRedirect();
        $invitation->refresh();
        $this->assertNotSame($oldToken, $invitation->token);

        // Guest visits activation link
        auth()->logout();
        $this->get("/aktivasi/{$invitation->token}")->assertOk();

        // Candidate submits password
        $activateRes = $this->post("/aktivasi/{$invitation->token}", [
            'password' => 'PasswordKuat123!',
            'password_confirmation' => 'PasswordKuat123!',
        ]);
        $activateRes->assertRedirect('/dashboard');

        $newUser = User::where('email', 'dedi.baru@cleanwash.test')->firstOrFail();
        $this->assertSame(UserRole::PENGANTAR, $newUser->role);
        $this->assertNotNull(PetugasPengantaran::where('user_id', $newUser->id)->first());

        $invitation->refresh();
        $this->assertNotNull($invitation->activated_at);

        // Reusing accepted token fails
        auth()->logout();
        $this->get("/aktivasi/{$invitation->token}")->assertRedirect('/login');
        $this->post("/aktivasi/{$invitation->token}", [
            'password' => 'PasswordKuat123!',
            'password_confirmation' => 'PasswordKuat123!',
        ])->assertSessionHasErrors('token');
    }
}
