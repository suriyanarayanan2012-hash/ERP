<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Lead extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'budget_limit' => 'decimal:3',
        'expected_price' => 'decimal:3',
        'followup_date' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'assigned_staff_id');
    }

    /**
     * Auto-generate sequential Lead ID with duplicate protection.
     * Format: LD-DDMMYYYY-{sequence} (e.g. LD-19112026-1)
     */
    public static function generateNextLeadId(?string $dateStr = null): string
    {
        $date = $dateStr ? Carbon::parse($dateStr) : Carbon::now();
        $day = $date->format('d');
        $month = $date->format('m');
        $year = $date->format('Y');
        $prefix = "LD-{$day}{$month}{$year}-";

        $existing = static::where('lead_id', 'like', "{$prefix}%")->pluck('lead_id');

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
        while (static::where('lead_id', $candidate)->exists()) {
            $nextSeq++;
            $candidate = $prefix . $nextSeq;
        }

        return $candidate;
    }
}
