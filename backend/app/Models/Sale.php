<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Sale extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'sale_date' => 'date',
        'sold_price' => 'decimal:3',
        'taxable_amount' => 'decimal:3',
        'vat_rate' => 'decimal:2',
        'vat_amount' => 'decimal:3',
        'ownership_transfer_fee' => 'decimal:3',
        'total_amount' => 'decimal:3',
        'purchase_cost' => 'decimal:3',
        'agreed_owner_reserve' => 'decimal:3',
        'vehicle_expenses' => 'decimal:3',
        'advance_received' => 'decimal:3',
        'balance_due' => 'decimal:3',
        'has_trade_in' => 'boolean',
        'trade_in_allowance' => 'decimal:3',
        'finance_down_payment' => 'decimal:3',
        'finance_monthly_emi' => 'decimal:3',
        'delivery_date' => 'date',
        'policy_expiry_date' => 'date',
        'checklist' => 'array',
        'payment_history' => 'array',
    ];

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function salesperson(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'salesperson_id');
    }

    public function ourAccountLedger(): HasOne
    {
        return $this->hasOne(OurAccountLedger::class);
    }

    public function govVatLedger(): HasOne
    {
        return $this->hasOne(GovVatLedger::class);
    }

    public function consignorSettlement(): HasOne
    {
        return $this->hasOne(ConsignorSettlement::class);
    }
}
