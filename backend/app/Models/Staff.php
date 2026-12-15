<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Staff extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'joining_date' => 'date',
        'rp_expiry_date' => 'date',
        'basic_salary' => 'decimal:3',
        'monthly_allowances' => 'decimal:3',
        'sio_deduction' => 'decimal:3',
        'commission_value' => 'decimal:3',
        'tier1_rate' => 'decimal:3',
        'tier2_rate' => 'decimal:3',
        'tier3_rate' => 'decimal:3',
        'is_active' => 'boolean',
    ];

    public function salaryRecords(): HasMany
    {
        return $this->hasMany(SalaryRecord::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class, 'salesperson_id');
    }

    /**
     * Auto-generate sequential Staff ID / Code with duplicate protection.
     * Format: STF-1001 to STF-1010+
     * Secures against duplicate entries.
     */
    public static function generateNextStaffCode(): string
    {
        $prefix = 'STF-';
        $existing = static::pluck('staff_code');

        $maxSeq = 1000;
        foreach ($existing as $code) {
            if (preg_match('/(?:STF-|STAFF-|STF)?(\d+)$/i', (string) $code, $matches)) {
                $num = (int) $matches[1];
                if ($num > $maxSeq) {
                    $maxSeq = $num;
                }
            }
        }

        $nextSeq = $maxSeq + 1;
        $candidate = $prefix . $nextSeq;

        // Collision safety guard against duplicate entries
        while (static::where('staff_code', $candidate)->exists()) {
            $nextSeq++;
            $candidate = $prefix . $nextSeq;
        }

        return $candidate;
    }
}
