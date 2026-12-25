<?php

namespace App\Services;

use App\Models\Sale;
use App\Models\Staff;
use Carbon\Carbon;

class CommissionService
{
    /**
     * Calculate commission for a staff member for a specific month (YYYY-MM).
     * Slabs:
     * - Tier 1 (1 to 5 cars): e.g. 20.000 BHD per car
     * - Tier 2 (6 to 10 cars): e.g. 25.000 BHD per car
     * - Tier 3 (11+ cars): e.g. 30.000 BHD per car
     */
    public function calculateForStaff(Staff $staff, ?string $month = null): array
    {
        $query = Sale::where('salesperson_id', $staff->id)
            ->where(function ($q) {
                $q->whereNull('status')
                  ->orWhereRaw("LOWER(status) != 'cancelled'");
            })
            ->whereRaw("LOWER(COALESCE(payment_status, '')) != 'cancelled'")
            ->where(function ($q) {
                $q->where('payment_status', 'Full Payment')
                  ->orWhere('payment_status', 'Paid');
            });

        if ($month) {
            $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth()->toDateString();
            $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth()->toDateString();
            $query->whereBetween('sale_date', [$startDate, $endDate]);
        }

        $sales = $query->get();
        $carsSold = $sales->count();
        $commissionTotal = 0.000;
        $tierBreakdown = [];

        if ($staff->commission_type === 'tiered') {
            $t1Rate = (float) ($staff->tier1_rate ?: 20.000);
            $t2Rate = (float) ($staff->tier2_rate ?: 25.000);
            $t3Rate = (float) ($staff->tier3_rate ?: 30.000);

            if ($carsSold > 0) {
                // Tier 1: first 5 cars
                $t1Cars = min($carsSold, 5);
                $t1Total = $t1Cars * $t1Rate;
                $tierBreakdown['tier1'] = ['cars' => $t1Cars, 'rate' => $t1Rate, 'amount' => $t1Total];
                $commissionTotal += $t1Total;

                // Tier 2: cars 6 to 10
                if ($carsSold > 5) {
                    $t2Cars = min($carsSold - 5, 5);
                    $t2Total = $t2Cars * $t2Rate;
                    $tierBreakdown['tier2'] = ['cars' => $t2Cars, 'rate' => $t2Rate, 'amount' => $t2Total];
                    $commissionTotal += $t2Total;
                }

                // Tier 3: 11+ cars
                if ($carsSold > 10) {
                    $t3Cars = $carsSold - 10;
                    $t3Total = $t3Cars * $t3Rate;
                    $tierBreakdown['tier3'] = ['cars' => $t3Cars, 'rate' => $t3Rate, 'amount' => $t3Total];
                    $commissionTotal += $t3Total;
                }
            }
        } elseif ($staff->commission_type === 'profit_percentage' || $staff->commission_type === 'profit_based') {
            $rate = (float) ($staff->commission_value ?: 5.00);
            $totalProfit = 0.000;
            foreach ($sales as $sale) {
                $profit = (float) $sale->sold_price - (float) $sale->purchase_cost - (float) $sale->vehicle_expenses;
                if ($profit > 0) {
                    $totalProfit += $profit;
                }
            }
            $commissionTotal = ($totalProfit * $rate) / 100;
            $tierBreakdown['profit_pct'] = ['total_profit' => $totalProfit, 'rate_percent' => $rate, 'amount' => $commissionTotal];
        } else {
            // Flat rate
            $rate = (float) ($staff->commission_value ?: 20.000);
            $commissionTotal = $carsSold * $rate;
            $tierBreakdown['flat'] = ['cars' => $carsSold, 'rate' => $rate, 'amount' => $commissionTotal];
        }

        return [
            'staff_id' => $staff->id,
            'staff_code' => $staff->staff_code,
            'full_name' => $staff->full_name,
            'cars_sold' => $carsSold,
            'commission_type' => $staff->commission_type,
            'commission_total' => round($commissionTotal, 3),
            'tier_breakdown' => $tierBreakdown,
        ];
    }
}
