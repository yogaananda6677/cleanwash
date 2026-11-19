<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum StatusSetoranKas: string
{
    use HasValues;

    case TIDAK_ADA_KAS = 'TIDAK_ADA_KAS';
    case BELUM_DISETOR = 'BELUM_DISETOR';
    case MENUNGGU_VALIDASI = 'MENUNGGU_VALIDASI';
    case TERVALIDASI_KASIR = 'TERVALIDASI_KASIR';
}
