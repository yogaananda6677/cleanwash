<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Satuan extends Model
{
    protected $table = 'satuan';

    protected $primaryKey = 'id_satuan';

    protected $fillable = [
        'kode_satuan',
        'nama_satuan',
        'metode_hitung',
        'keterangan',
        'is_active',
    ];

    protected $guarded = ['*'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function jenisLayanan(): HasMany
    {
        return $this->hasMany(JenisLayanan::class, 'satuan', 'kode_satuan');
    }
}
