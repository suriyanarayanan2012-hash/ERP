<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ApprovalRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'request_id',
        'action_type',
        'entity_type',
        'entity_id',
        'summary',
        'payload',
        'maker_id',
        'maker_username',
        'status',
        'reviewer_id',
        'reviewer_username',
        'review_notes',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'resolved_at' => 'datetime',
        ];
    }
}
