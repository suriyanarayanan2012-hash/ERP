<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConsignorSettlement extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'agreed_reserve_price' => 'decimal:3',
        'expenses_deducted' => 'decimal:3',
        'net_payable' => 'decimal:3',
        'amount_paid' => 'decimal:3',
        'balance_due' => 'decimal:3',
        'settled_at' => 'date',
    ];

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }
}
