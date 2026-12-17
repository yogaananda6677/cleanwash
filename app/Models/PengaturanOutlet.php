<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PengaturanOutlet extends Model
{
    protected $table = 'pengaturan_outlet';

    protected $fillable = [
        'nama_outlet',
        'alamat_lengkap',
        'no_telepon',
        'latitude',
        'longitude',
        'radius_bebas_ongkir_km',
        'tarif_ongkir_dasar',
        'tarif_ongkir_per_km',
        'is_ongkir_aktif',
    ];

    protected $guarded = ['*'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'radius_bebas_ongkir_km' => 'decimal:2',
            'tarif_ongkir_dasar' => 'decimal:2',
            'tarif_ongkir_per_km' => 'decimal:2',
            'is_ongkir_aktif' => 'boolean',
        ];
    }
}
