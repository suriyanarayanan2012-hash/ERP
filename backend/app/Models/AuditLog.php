<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_id',
        'user_id',
        'username',
        'user_role',
        'module',
        'action',
        'record_ref',
        'details',
        'ip_address',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'details' => 'array',
        ];
    }
}
