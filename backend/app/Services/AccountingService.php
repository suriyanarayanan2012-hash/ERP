<?php

namespace App\Services;

use App\Models\ConsignorSettlement;
use App\Models\GovVatLedger;
use App\Models\OurAccountLedger;
use App\Models\PettyCashEntry;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AccountingService
{
    /**
     * Get 4 key KPI cards for the Executive Accounting Hub:
     * 1. Realized Internal Profit (BHD)
     * 2. Statutory NBR 10% VAT Output (BHD)
     * 3. Consignor Liabilities Outstanding (BHD)
     * 4. Running Petty Cash in Till (BHD)
     */
    public function getDashboardKpis(?string $startDate = null, ?string $endDate = null): array
    {
        $activeFilter = function ($q) {
            $q->whereRaw("LOWER(COALESCE(status, 'completed')) != 'cancelled'")
              ->whereRaw("LOWER(COALESCE(payment_status, '')) != 'cancelled'");
        };

        $ourAccountQuery = OurAccountLedger::whereHas('sale', $activeFilter);
        $govVatQuery = GovVatLedger::whereHas('sale', $activeFilter);

        if ($startDate && $endDate) {
            $ourAccountQuery->whereBetween('transaction_date', [$startDate, $endDate]);
            $govVatQuery->whereBetween('transaction_date', [$startDate, $endDate]);
        }

        $realizedProfit = (float) $ourAccountQuery->sum('net_profit');
        $vatOutput = (float) $govVatQuery->sum('vat_amount');
        
        $pendingConsignorLiabilities = (float) ConsignorSettlement::whereHas('sale', $activeFilter)
            ->where('settlement_status', 'Pending')
            ->sum('balance_due');

        $latestPettyCash = PettyCashEntry::orderBy('id', 'desc')->first();
        $pettyCashBalance = $latestPettyCash ? (float) $latestPettyCash->running_balance : 0.000;

        return [
            'realized_profit' => round($realizedProfit, 3),
            'statutory_vat_output' => round($vatOutput, 3),
            'consignor_liabilities' => round($pendingConsignorLiabilities, 3),
            'petty_cash_balance' => round($pettyCashBalance, 3),
            'currency' => 'BHD',
            'counts' => [
                'our_account_entries' => OurAccountLedger::whereHas('sale', $activeFilter)->count(),
                'vat_filing_entries' => GovVatLedger::whereHas('sale', $activeFilter)->count(),
                'consignor_pending' => ConsignorSettlement::whereHas('sale', $activeFilter)->where('settlement_status', 'Pending')->count(),
                'consignor_total' => ConsignorSettlement::whereHas('sale', $activeFilter)->count(),
                'petty_cash_entries' => PettyCashEntry::count(),
            ]
        ];
    }

    /**
     * Record a new petty cash inflow or disbursement, automatically updating running balance.
     */
    public function recordPettyCash(array $data): PettyCashEntry
    {
        return DB::transaction(function () use ($data) {
            $latest = PettyCashEntry::lockForUpdate()->orderBy('id', 'desc')->first();
            $currentBalance = $latest ? (float) $latest->running_balance : 0.000;

            $type = strtolower($data['type'] ?? 'out');
            $amount = (float) $data['amount'];

            $newBalance = ($type === 'in') 
                ? ($currentBalance + $amount) 
                : ($currentBalance - $amount);

            $entryId = 'PC-' . strtoupper(substr(uniqid(), -6));

            return PettyCashEntry::create([
                'entry_id' => $entryId,
                'entry_date' => $data['entry_date'] ?? Carbon::today()->toDateString(),
                'type' => $type,
                'amount' => $amount,
                'purpose' => $data['purpose'],
                'person_name' => $data['person_name'] ?? null,
                'running_balance' => round($newBalance, 3),
            ]);
        });
    }

    /**
     * Settle a consignor liability payout (Park & Sale).
     */
    public function settleConsignor(int $settlementId, array $payoutData = []): ConsignorSettlement
    {
        $settlement = ConsignorSettlement::findOrFail($settlementId);

        $settlement->update([
            'amount_paid' => $settlement->net_payable,
            'balance_due' => 0.000,
            'settlement_status' => 'Settled',
            'settled_at' => Carbon::now(),
        ]);

        return $settlement;
    }
}
