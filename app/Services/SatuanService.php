<?php

namespace App\Services;

use App\Models\JenisLayanan;
use App\Models\Satuan;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SatuanService
{
    /**
     * @return Collection<int, Satuan>
     */
    public function listAll(): Collection
    {
        return Satuan::query()
            ->withCount('jenisLayanan')
            ->orderBy('metode_hitung')
            ->orderBy('nama_satuan')
            ->get();
    }

    /**
     * @return Collection<int, Satuan>
     */
    public function listActive(?string $metodeHitung = null): Collection
    {
        return Satuan::query()
            ->where('is_active', true)
            ->when($metodeHitung !== null, fn ($q) => $q->where('metode_hitung', $metodeHitung))
            ->orderBy('nama_satuan')
            ->get();
    }

    /**
     * @param  array{kode_satuan: string, nama_satuan: string, metode_hitung: string, keterangan?: ?string, is_active?: bool}  $data
     */
    public function create(array $data): Satuan
    {
        return DB::transaction(function () use ($data): Satuan {
            return Satuan::create([
                'kode_satuan' => strtolower(trim($data['kode_satuan'])),
                'nama_satuan' => trim($data['nama_satuan']),
                'metode_hitung' => strtoupper(trim($data['metode_hitung'])),
                'keterangan' => isset($data['keterangan']) && trim($data['keterangan']) !== '' ? trim($data['keterangan']) : null,
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
            ]);
        });
    }

    /**
     * @param  array{kode_satuan: string, nama_satuan: string, metode_hitung: string, keterangan?: ?string, is_active?: bool}  $data
     */
    public function update(Satuan $satuan, array $data): Satuan
    {
        return DB::transaction(function () use ($satuan, $data): Satuan {
            $newCode = strtolower(trim($data['kode_satuan']));

            // If the unit code changed, update existing service references
            if ($newCode !== $satuan->kode_satuan) {
                JenisLayanan::where('satuan', $satuan->kode_satuan)->update(['satuan' => $newCode]);
            }

            $satuan->update([
                'kode_satuan' => $newCode,
                'nama_satuan' => trim($data['nama_satuan']),
                'metode_hitung' => strtoupper(trim($data['metode_hitung'])),
                'keterangan' => isset($data['keterangan']) && trim($data['keterangan']) !== '' ? trim($data['keterangan']) : null,
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $satuan->is_active,
            ]);

            return $satuan->refresh();
        });
    }

    /**
     * @throws ValidationException
     */
    public function delete(Satuan $satuan): void
    {
        DB::transaction(function () use ($satuan): void {
            if ($satuan->kode_satuan === 'kg' || $satuan->kode_satuan === 'pcs') {
                throw ValidationException::withMessages([
                    'satuan' => "Satuan dasar sistem [{$satuan->kode_satuan}] tidak boleh dihapus.",
                ]);
            }

            if (JenisLayanan::where('satuan', $satuan->kode_satuan)->exists()) {
                throw ValidationException::withMessages([
                    'satuan' => "Satuan [{$satuan->nama_satuan}] tidak dapat dihapus karena masih digunakan oleh jenis layanan.",
                ]);
            }

            $satuan->delete();
        });
    }
}
