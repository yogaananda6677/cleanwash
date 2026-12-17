<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Services\StaffInvitationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StaffActivationController extends Controller
{
    public function __construct(
        private readonly StaffInvitationService $invitationService
    ) {}

    public function show(string $token): Response|RedirectResponse
    {
        try {
            $invitation = $this->invitationService->validateToken($token);
        } catch (ValidationException $exception) {
            $firstMessage = collect($exception->errors())->flatten()->first() ?? $exception->getMessage();

            return redirect()
                ->route('login')
                ->with('error', $firstMessage);
        }

        $roleLabel = match ($invitation->role) {
            UserRole::PETUGAS->value => 'Petugas Loket / Kasir',
            UserRole::PEGAWAI->value => 'Pegawai Produksi Laundry',
            UserRole::PENGANTAR->value => 'Petugas Pengantaran / Kurir',
            default => $invitation->role,
        };

        return Inertia::render('Auth/Aktivasi', [
            'token' => $token,
            'invitation' => [
                'nama' => $invitation->nama,
                'email' => $invitation->email,
                'no_whatsapp' => $invitation->no_whatsapp,
                'role' => $invitation->role,
                'role_label' => $roleLabel,
                'expires_at' => $invitation->expires_at?->toISOString(),
            ],
        ]);
    }

    public function store(Request $request, string $token): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'password.min' => 'Kata sandi minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        try {
            $invitation = $this->invitationService->validateToken($token);
            $user = $this->invitationService->activateStaff(
                $invitation,
                (string) $request->input('password')
            );
        } catch (ValidationException $exception) {
            $firstMessage = collect($exception->errors())->flatten()->first() ?? $exception->getMessage();

            return redirect()
                ->back()
                ->withInput()
                ->with('error', $firstMessage)
                ->withErrors($exception->errors());
        }

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()
            ->route('dashboard')
            ->with('success', "Selamat datang di CleanWash, {$user->name}! Akun Anda berhasil diaktifkan.");
    }
}
