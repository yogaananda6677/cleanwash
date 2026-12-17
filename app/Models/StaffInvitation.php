<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffInvitation extends Model
{
    protected $table = 'staff_invitations';

    protected $fillable = [
        'nama',
        'no_whatsapp',
        'email',
        'role',
        'token',
        'status',
        'expires_at',
        'activated_at',
        'created_by_user_id',
    ];

    protected $guarded = ['*'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'activated_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function isExpired(): bool
    {
        return now()->isAfter($this->expires_at);
    }

    public function isPending(): bool
    {
        return $this->status === 'MENUNGGU_AKTIVASI' && ! $this->isExpired();
    }
}
