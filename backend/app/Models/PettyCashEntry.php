<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PettyCashEntry extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'entry_date' => 'date',
        'amount' => 'decimal:3',
        'running_balance' => 'decimal:3',
    ];
}
