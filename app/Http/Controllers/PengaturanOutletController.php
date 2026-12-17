<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Services\PengaturanOutletService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PengaturanOutletController extends Controller
{
    public function __construct(
        private readonly PengaturanOutletService $outletService
    ) {}

    public function edit(Request $request): Response
    {
        $user = $request->user();
        if ($user?->role !== UserRole::PETUGAS) {
            abort(403, 'Hanya Petugas Kasir yang memiliki wewenang mengelola pengaturan outlet.');
        }

        return Inertia::render('Pengaturan/Outlet', [
            'outletSetting' => $this->outletService->getSetting(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user?->role !== UserRole::PETUGAS) {
            abort(403, 'Hanya Petugas Kasir yang memiliki wewenang mengelola pengaturan outlet.');
        }

        $validated = $request->validate([
            'nama_outlet' => ['required', 'string', 'max:150'],
            'alamat_lengkap' => ['required', 'string', 'max:500'],
            'no_telepon' => ['required', 'string', 'max:20'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_bebas_ongkir_km' => ['required', 'numeric', 'gte:0', 'max:100'],
            'tarif_ongkir_dasar' => ['required', 'numeric', 'gte:0', 'max:9999999.99'],
            'tarif_ongkir_per_km' => ['required', 'numeric', 'gte:0', 'max:9999999.99'],
            'is_ongkir_aktif' => ['required', 'boolean'],
        ]);

        $this->outletService->updateSetting($validated);

        return redirect()
            ->route('pengaturan-outlet.edit')
            ->with('success', 'Pengaturan lokasi outlet dan tarif ongkos kirim berhasil disimpan.');
    }
}
