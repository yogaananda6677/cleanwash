<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Pegawai;
use App\Models\Petugas;
use App\Models\PetugasPengantaran;
use App\Models\StaffInvitation;
use App\Models\User;
use App\Services\StaffInvitationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffManagementController extends Controller
{
    public function __construct(
        private readonly StaffInvitationService $invitationService
    ) {}

    public function index(Request $request): Response
    {
        $actor = $this->requireManager($request);
        $allowedRoles = $this->allowedTargetRoles($actor);

        $activeStaff = User::query()
            ->with(['petugas', 'pegawai', 'petugasPengantaran'])
            ->orderBy('role')
            ->orderBy('name')
            ->get()
            ->map(function (User $staff) use ($actor, $allowedRoles): array {
                $roleValue = $staff->role instanceof UserRole ? $staff->role->value : (string) $staff->role;

                return [
                    'id' => $staff->id,
                    'name' => $staff->name,
                    'email' => $staff->email,
                    'role' => $roleValue,
                    'is_active' => (bool) $staff->is_active,
                    'can_manage' => $staff->id !== $actor->id && in_array($roleValue, $allowedRoles, true),
                    'created_at' => $staff->created_at?->toISOString(),
                ];
            });

        $pendingInvitations = StaffInvitation::query()
            ->with(['creator:id,name'])
            ->whereIn('status', ['MENUNGGU_AKTIVASI', 'KEDALUWARSA'])
            ->when(
                $actor->role !== UserRole::SUPERADMIN,
                fn ($q) => $q->whereIn('role', $allowedRoles)
            )
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (StaffInvitation $invitation): array => [
                'id' => $invitation->id,
                'nama' => $invitation->nama,
                'email' => $invitation->email,
                'no_whatsapp' => $invitation->no_whatsapp,
                'role' => $invitation->role,
                'token' => $invitation->token,
                'status' => $invitation->isExpired() ? 'KEDALUWARSA' : $invitation->status,
                'expires_at' => $invitation->expires_at?->toISOString(),
                'whatsapp_url' => $this->invitationService->generateWhatsAppUrl($invitation),
                'creator_nama' => $invitation->creator?->name ?? 'Manajemen',
                'created_at' => $invitation->created_at?->toISOString(),
            ]);

        return Inertia::render('Staf/Index', [
            'activeStaff' => $activeStaff,
            'pendingInvitations' => $pendingInvitations,
            'roleOptions' => $this->roleOptionsFor($actor),
            'canManageAllRoles' => $actor->role === UserRole::SUPERADMIN,
        ]);
    }

    /**
     * Direct account creation (with immediate password) respecting role hierarchy.
     */
    public function storeDirect(Request $request): RedirectResponse
    {
        $actor = $this->requireManager($request);
        $allowedRoles = $this->allowedTargetRoles($actor);

        $validated = $request->validate([
            'nama' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'no_telepon' => ['nullable', 'string', 'max:25'],
        ], [
            'role.in' => 'Anda tidak memiliki wewenang menambahkan akun dengan peran tersebut.',
            'email.unique' => 'Alamat email sudah terdaftar pada akun lain.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $createdUser = DB::transaction(function () use ($validated, $actor): User {
            $roleEnum = UserRole::from($validated['role']);
            $newUser = User::create([
                'name' => trim($validated['nama']),
                'email' => strtolower(trim($validated['email'])),
                'password' => Hash::make($validated['password']),
                'role' => $roleEnum,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);

            if ($roleEnum === UserRole::PETUGAS) {
                Petugas::create([
                    'user_id' => $newUser->id,
                    'nama_petugas' => $newUser->name,
                    'no_telepon' => trim((string) ($validated['no_telepon'] ?? '')),
                ]);
            } elseif ($roleEnum === UserRole::PEGAWAI) {
                Pegawai::create([
                    'user_id' => $newUser->id,
                    'nama_pegawai' => $newUser->name,
                ]);
            } elseif ($roleEnum === UserRole::PENGANTAR) {
                PetugasPengantaran::create([
                    'user_id' => $newUser->id,
                    'nama_petugas_antar' => $newUser->name,
                ]);
            }

            AuditLog::create([
                'user_id' => $actor->id,
                'actor_role' => $actor->role instanceof UserRole ? $actor->role->value : (string) $actor->role,
                'action' => 'STAFF_CREATED_DIRECTLY',
                'subject_type' => User::class,
                'subject_id' => (string) $newUser->id,
                'payload_before' => null,
                'payload_after' => [
                    'staff_name' => $newUser->name,
                    'staff_email' => $newUser->email,
                    'role' => $roleEnum->value,
                ],
                'created_at' => now('Asia/Jakarta'),
            ]);

            return $newUser;
        });

        return redirect()
            ->route('staf.index')
            ->with('success', "Akun {$createdUser->name} ({$createdUser->role->value}) berhasil ditambahkan dan langsung aktif.");
    }

    /**
     * WhatsApp invitation creation respecting role hierarchy.
     */
    public function store(Request $request): RedirectResponse
    {
        $actor = $this->requireManager($request);
        $allowedRoles = $this->allowedTargetRoles($actor);

        $validated = $request->validate([
            'nama' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150'],
            'no_whatsapp' => ['required', 'string', 'min:9', 'max:20'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
        ], [
            'role.in' => 'Anda tidak memiliki wewenang mengundang akun dengan peran tersebut.',
        ]);

        $invitation = $this->invitationService->createInvitation($validated, $actor);
        $waUrl = $this->invitationService->generateWhatsAppUrl($invitation);

        return redirect()
            ->route('staf.index')
            ->with('success', "Undangan aktivasi akun untuk {$invitation->nama} berhasil dibuat. Silakan kirimkan tautan ke calon staf via WhatsApp.")
            ->with('whatsapp_url', $waUrl);
    }

    public function resend(Request $request, int $id): RedirectResponse
    {
        $actor = $this->requireManager($request);
        $invitation = StaffInvitation::findOrFail($id);

        if (! in_array($invitation->role, $this->allowedTargetRoles($actor), true)) {
            abort(403, 'Anda tidak memiliki wewenang mengelola undangan untuk peran ini.');
        }

        $refreshed = $this->invitationService->resendInvitation($invitation);
        $waUrl = $this->invitationService->generateWhatsAppUrl($refreshed);

        return redirect()
            ->route('staf.index')
            ->with('success', "Tautan aktivasi untuk {$refreshed->nama} berhasil diperbarui (berlaku 48 jam ke depan).")
            ->with('whatsapp_url', $waUrl);
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $actor = $this->requireManager($request);
        $invitation = StaffInvitation::findOrFail($id);

        if (! in_array($invitation->role, $this->allowedTargetRoles($actor), true)) {
            abort(403, 'Anda tidak memiliki wewenang membatalkan undangan untuk peran ini.');
        }

        $this->invitationService->cancelInvitation($invitation);

        return redirect()
            ->route('staf.index')
            ->with('success', "Undangan untuk {$invitation->nama} telah dibatalkan.");
    }

    public function toggleActive(Request $request, int $id): RedirectResponse
    {
        $actor = $this->requireManager($request);
        $target = User::findOrFail($id);

        if ($target->id === $actor->id) {
            return redirect()
                ->route('staf.index')
                ->with('error', 'Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif.');
        }

        $targetRole = $target->role instanceof UserRole ? $target->role->value : (string) $target->role;
        if (! in_array($targetRole, $this->allowedTargetRoles($actor), true)) {
            abort(403, 'Anda tidak memiliki wewenang mengubah status akun dengan peran tersebut.');
        }

        $before = ['is_active' => (bool) $target->is_active];
        $newStatus = ! (bool) $target->is_active;
        $target->update(['is_active' => $newStatus]);

        AuditLog::create([
            'user_id' => $actor->id,
            'actor_role' => $actor->role instanceof UserRole ? $actor->role->value : (string) $actor->role,
            'action' => 'STAFF_STATUS_TOGGLED',
            'subject_type' => User::class,
            'subject_id' => (string) $target->id,
            'payload_before' => $before,
            'payload_after' => [
                'is_active' => $newStatus,
                'staff_name' => $target->name,
                'staff_email' => $target->email,
            ],
            'created_at' => now('Asia/Jakarta'),
        ]);

        $statusText = $newStatus ? 'diaktifkan kembali' : 'dinonaktifkan';

        return redirect()
            ->route('staf.index')
            ->with('success', "Akun staf {$target->name} berhasil {$statusText}.");
    }

    private function requireManager(Request $request): User
    {
        $actor = $request->user();
        if ($actor === null || ! in_array($actor->role, [UserRole::SUPERADMIN, UserRole::PETUGAS], true)) {
            abort(403, 'Hanya Superadmin atau Petugas Kasir yang memiliki wewenang mengelola akun staf.');
        }

        return $actor;
    }

    /**
     * @return list<string>
     */
    private function allowedTargetRoles(User $actor): array
    {
        if ($actor->role === UserRole::SUPERADMIN) {
            return [
                UserRole::SUPERADMIN->value,
                UserRole::PETUGAS->value,
                UserRole::PEGAWAI->value,
                UserRole::PENGANTAR->value,
            ];
        }

        // Petugas Kasir may only manage Pegawai Produksi & Kurir Pengantaran
        return [
            UserRole::PEGAWAI->value,
            UserRole::PENGANTAR->value,
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function roleOptionsFor(User $actor): array
    {
        if ($actor->role === UserRole::SUPERADMIN) {
            return [
                ['value' => UserRole::PETUGAS->value, 'label' => 'Petugas Loket / Kasir'],
                ['value' => UserRole::PEGAWAI->value, 'label' => 'Pegawai Produksi Laundry'],
                ['value' => UserRole::PENGANTAR->value, 'label' => 'Petugas Pengantaran / Kurir'],
                ['value' => UserRole::SUPERADMIN->value, 'label' => 'Superadmin Sistem'],
            ];
        }

        return [
            ['value' => UserRole::PEGAWAI->value, 'label' => 'Pegawai Produksi Laundry'],
            ['value' => UserRole::PENGANTAR->value, 'label' => 'Petugas Pengantaran / Kurir'],
        ];
    }
}
