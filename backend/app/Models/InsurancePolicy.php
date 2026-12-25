<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InsurancePolicy extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'premium_amount' => 'decimal:3',
        'commission_earned' => 'decimal:3',
        'start_date' => 'date',
        'expiry_date' => 'date',
        'passing_expiry_date' => 'date',
    ];

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
