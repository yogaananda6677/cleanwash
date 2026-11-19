<?php

namespace App\Http\Controllers;

use App\Http\Requests\Master\StoreSatuanRequest;
use App\Http\Requests\Master\UpdateSatuanRequest;
use App\Models\Satuan;
use App\Services\SatuanService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SatuanController extends Controller
{
    public function __construct(
        private readonly SatuanService $satuanService
    ) {}

    public function store(StoreSatuanRequest $request): RedirectResponse
    {
        $satuan = $this->satuanService->create($request->validated());

        return redirect()
            ->back()
            ->with('success', "Satuan [{$satuan->nama_satuan}] berhasil ditambahkan.");
    }

    public function update(UpdateSatuanRequest $request, Satuan $satuan): RedirectResponse
    {
        return $this->executeWithFlashRedirect(
            $request,
            fn () => $this->satuanService->update($satuan, $request->validated()),
            'layanan.index',
            "Satuan [{$satuan->nama_satuan}] berhasil diperbarui."
        );
    }

    public function destroy(Request $request, Satuan $satuan): RedirectResponse
    {
        return $this->executeWithFlashRedirect(
            $request,
            fn () => $this->satuanService->delete($satuan),
            'layanan.index',
            "Satuan [{$satuan->nama_satuan}] berhasil dihapus."
        );
    }
}
