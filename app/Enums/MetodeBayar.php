<?php

namespace App\Enums;

use App\Enums\Concerns\HasValues;

enum MetodeBayar: string
{
    use HasValues;

    case TUNAI_LOKET = 'TUNAI_LOKET';
    case TUNAI_COD = 'TUNAI_COD';
    case QRIS = 'QRIS';
    case TRANSFER_BANK = 'TRANSFER_BANK';
}
