<?php

namespace App\Models;

use App\Enums\JenisBayar;
use App\Enums\MetodeBayar;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pembayaran extends Model
{
    protected $table = 'pembayaran';

    protected $primaryKey = 'id_pembayaran';

    protected $fillable = [
        'nomor_nota',
        'id_petugas',
        'id_petugas_antar',
        'id_pengantaran',
        'tanggal_bayar',
        'jenis_bayar',
        'metode_bayar',
        'nominal_bayar',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tanggal_bayar' => 'datetime',
            'jenis_bayar' => JenisBayar::class,
            'metode_bayar' => MetodeBayar::class,
            'nominal_bayar' => 'decimal:2',
        ];
    }

    public function transaksi(): BelongsTo
    {
        return $this->belongsTo(Transaksi::class, 'nomor_nota', 'nomor_nota');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(Petugas::class, 'id_petugas', 'id_petugas');
    }

    public function petugasPengantaran(): BelongsTo
    {
        return $this->belongsTo(PetugasPengantaran::class, 'id_petugas_antar', 'id_petugas_antar');
    }

    public function pengantaran(): BelongsTo
    {
        return $this->belongsTo(Pengantaran::class, 'id_pengantaran', 'id_pengantaran');
    }
}
