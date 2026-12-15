<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OurAccountLedger extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'transaction_date' => 'date',
        'gross_sold_price' => 'decimal:3',
        'for_owner_or_cost' => 'decimal:3',
        'expenses' => 'decimal:3',
        'transfer_fee' => 'decimal:3',
        'vat_amount' => 'decimal:3',
        'net_profit' => 'decimal:3',
        'net_profit_incl_vat' => 'decimal:3',
    ];

    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }
}
