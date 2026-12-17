<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Pegawai;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\StaffInvitation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class StaffInvitationService
{
    /**
     * @param  array{nama: string, email: string, no_whatsapp: string, role: string}  $data
     */
    public function createInvitation(array $data, ?User $creator = null): StaffInvitation
    {
        $email = strtolower(trim($data['email']));

        // Check if user with this email already exists
        if (User::where('email', $email)->exists()) {
            throw ValidationException::withMessages([
                'email' => 'Alamat email ini sudah terdaftar sebagai pengguna aktif di sistem.',
            ]);
        }

        // Check if there is already a pending invitation for this email
        $existing = StaffInvitation::where('email', $email)
            ->where('status', 'MENUNGGU_AKTIVASI')
            ->first();

        if ($existing && ! $existing->isExpired()) {
            throw ValidationException::withMessages([
                'email' => 'Sudah ada undangan aktif yang menunggu aktivasi untuk email ini.',
            ]);
        }

        $noWhatsapp = $this->normalizePhoneNumber($data['no_whatsapp']);
        $token = bin2hex(random_bytes(32)); // 64 chars

        return StaffInvitation::create([
            'nama' => trim($data['nama']),
            'email' => $email,
            'no_whatsapp' => $noWhatsapp,
            'role' => $data['role'],
            'token' => $token,
            'status' => 'MENUNGGU_AKTIVASI',
            'expires_at' => now()->addHours(48),
            'created_by_user_id' => $creator?->id,
        ]);
    }

    public function generateWhatsAppUrl(StaffInvitation $invitation, ?string $appUrl = null): string
    {
        $baseUrl = $appUrl ?: config('app.url');
        $activationUrl = rtrim($baseUrl, '/').'/aktivasi/'.$invitation->token;

        $roleLabel = match ($invitation->role) {
            UserRole::PETUGAS->value => 'Petugas Loket / Kasir',
            UserRole::PEGAWAI->value => 'Pegawai Produksi Laundry',
            UserRole::PENGANTAR->value => 'Petugas Pengantaran / Kurir',
            default => $invitation->role,
        };

        $pesan = "Halo {$invitation->nama},\n\n"
            ."Anda telah diundang untuk bergabung ke sistem operasional CleanWash sebagai *{$roleLabel}*.\n\n"
            ."Silakan klik tautan berikut untuk membuat kata sandi dan mengaktifkan akun Anda:\n"
            ."{$activationUrl}\n\n"
            ."Catatan: Tautan aktivasi ini berlaku selama 48 jam.\n"
            ."Terima kasih!\n— Tim Operasional CleanWash";

        return 'https://wa.me/'.$invitation->no_whatsapp.'?text='.urlencode($pesan);
    }

    public function validateToken(string $token): StaffInvitation
    {
        $invitation = StaffInvitation::where('token', $token)->first();

        if (! $invitation) {
            throw ValidationException::withMessages([
                'token' => 'Tautan aktivasi tidak valid atau tidak ditemukan.',
            ]);
        }

        if ($invitation->status === 'SUDAH_AKTIF') {
            throw ValidationException::withMessages([
                'token' => 'Akun ini sudah berhasil diaktifkan sebelumnya. Silakan langsung masuk ke sistem.',
            ]);
        }

        if ($invitation->status === 'DIBATALKAN') {
            throw ValidationException::withMessages([
                'token' => 'Undangan aktivasi ini telah dibatalkan oleh pihak manajemen CleanWash.',
            ]);
        }

        if ($invitation->isExpired()) {
            $invitation->update(['status' => 'KEDALUWARSA']);

            throw ValidationException::withMessages([
                'token' => 'Tautan aktivasi ini telah kedaluwarsa (masa berlaku 48 jam telah lewat). Silakan hubungi kasir untuk dikirimkan tautan baru.',
            ]);
        }

        return $invitation;
    }

    public function activateStaff(StaffInvitation $invitation, string $password): User
    {
        return DB::transaction(function () use ($invitation, $password) {
            // Re-validate inside transaction lock
            $fresh = StaffInvitation::where('id', $invitation->id)->lockForUpdate()->firstOrFail();

            if ($fresh->status !== 'MENUNGGU_AKTIVASI' || $fresh->isExpired()) {
                throw ValidationException::withMessages([
                    'token' => 'Undangan tidak valid atau sudah kedaluwarsa.',
                ]);
            }

            // 1. Create User
            $user = User::create([
                'name' => $fresh->nama,
                'email' => $fresh->email,
                'password' => Hash::make($password),
                'role' => $fresh->role,
                'is_active' => true,
            ]);

            // 2. Create Profile record based on role
            if ($fresh->role === UserRole::PETUGAS->value) {
                Petugas::create([
                    'user_id' => $user->id,
                    'nama_petugas' => $user->name,
                ]);
            } elseif ($fresh->role === UserRole::PEGAWAI->value) {
                Pegawai::create([
                    'user_id' => $user->id,
                    'nama_pegawai' => $user->name,
                ]);
            } elseif ($fresh->role === UserRole::PENGANTAR->value) {
                PetugasPengantaran::create([
                    'user_id' => $user->id,
                    'nama_petugas_antar' => $user->name,
                ]);
            }

            // 3. Mark Invitation as SUDAH_AKTIF
            $fresh->update([
                'status' => 'SUDAH_AKTIF',
                'activated_at' => now(),
            ]);

            return $user;
        });
    }

    public function resendInvitation(StaffInvitation $invitation): StaffInvitation
    {
        $newToken = bin2hex(random_bytes(32));

        $invitation->update([
            'token' => $newToken,
            'status' => 'MENUNGGU_AKTIVASI',
            'expires_at' => now()->addHours(48),
        ]);

        return $invitation->fresh();
    }

    public function cancelInvitation(StaffInvitation $invitation): void
    {
        $invitation->update([
            'status' => 'DIBATALKAN',
        ]);
    }

    /**
     * Normalize Indonesian phone number to international 628xxx format for WhatsApp.
     */
    public function normalizePhoneNumber(string $phone): string
    {
        // Strip non-digits
        $cleaned = preg_replace('/[^0-9]/', '', $phone) ?? '';

        if (str_starts_with($cleaned, '0')) {
            return '62'.substr($cleaned, 1);
        }

        if (str_starts_with($cleaned, '62')) {
            return $cleaned;
        }

        return '62'.$cleaned;
    }
}
