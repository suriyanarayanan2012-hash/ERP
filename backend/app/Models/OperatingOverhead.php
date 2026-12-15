<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OperatingOverhead extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'budgeted_amount' => 'decimal:3',
        'actual_paid' => 'decimal:3',
    ];
}
