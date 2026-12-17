<?php

namespace App\Policies;

use App\Models\Transaksi;
use App\Models\User;
use App\Policies\Concerns\ChecksPetugasRole;

class TransaksiPolicy
{
    use ChecksPetugasRole;

    public function viewAny(User $user): bool
    {
        return $this->isActivePetugas($user);
    }

    public function view(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }

    public function create(User $user): bool
    {
        return $this->isActivePetugas($user);
    }

    public function update(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }

    public function ubahLayanan(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }

    public function batalkan(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }

    public function pelunasan(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }

    public function serahTerima(User $user, Transaksi $transaksi): bool
    {
        return $this->isActivePetugas($user);
    }
}
