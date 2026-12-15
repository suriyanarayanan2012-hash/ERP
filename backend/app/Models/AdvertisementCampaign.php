<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdvertisementCampaign extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'budget' => 'decimal:3',
        'actual_spend' => 'decimal:3',
        'start_date' => 'date',
        'end_date' => 'date',
        'leads_generated' => 'integer',
    ];
}
