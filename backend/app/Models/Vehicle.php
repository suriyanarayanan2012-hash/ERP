<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vehicle extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'purchase_price' => 'decimal:3',
        'agreed_owner_reserve' => 'decimal:3',
        'target_selling_price' => 'decimal:3',
        'min_selling_price' => 'decimal:3',
        'total_expenses' => 'decimal:3',
        'vat_percentage' => 'decimal:2',
        'vat_amount' => 'decimal:3',
        'commission_value' => 'decimal:3',
        'features' => 'array',
        'documents' => 'array',
        'entry_date' => 'date',
        'passing_date' => 'date',
        'passing_expiry_date' => 'date',
        'insurance_expiry_date' => 'date',
        'purchase_date' => 'date',
    ];

    public function expenses(): HasMany
    {
        return $this->hasMany(VehicleExpense::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    /**
     * Auto-generate sequential Vehicle ID containing date, month, year, and sequence starting with 1.
     * Format: VEH-DDMMYYYY-{sequence} (e.g. VEH-19112026-1 to VEH-19112026-10)
     * Secures against duplicate entries.
     */
    public static function generateNextVehicleId(?string $dateStr = null): string
    {
        $date = $dateStr ? Carbon::parse($dateStr) : Carbon::now();
        $day = $date->format('d');
        $month = $date->format('m');
        $year = $date->format('Y');
        $prefix = "VEH-{$day}{$month}{$year}-";

        // Query all existing vehicle_ids matching this day's prefix
        $existing = static::where('vehicle_id', 'like', "{$prefix}%")
            ->pluck('vehicle_id');

        $maxSeq = 0;
        foreach ($existing as $id) {
            if (preg_match('/^' . preg_quote($prefix, '/') . '(\d+)$/', $id, $matches)) {
                $num = (int) $matches[1];
                if ($num > $maxSeq) {
                    $maxSeq = $num;
                }
            }
        }

        $nextSeq = $maxSeq + 1;
        $candidate = $prefix . $nextSeq;

        // Collision safety guard against duplicate entries
        while (static::where('vehicle_id', $candidate)->exists()) {
            $nextSeq++;
            $candidate = $prefix . $nextSeq;
        }

        return $candidate;
    }
}
