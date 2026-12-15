<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryRecord extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'basic_salary' => 'decimal:3',
        'commission_earned' => 'decimal:3',
        'allowances' => 'decimal:3',
        'sio_deductions' => 'decimal:3',
        'other_deductions' => 'decimal:3',
        'net_salary' => 'decimal:3',
        'is_paid' => 'boolean',
        'payment_date' => 'date',
    ];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class);
    }
}
