<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ConsignorSettlement;
use App\Models\GovVatLedger;
use App\Models\OperatingOverhead;
use App\Models\OurAccountLedger;
use App\Models\PettyCashEntry;
use App\Services\AccountingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountingController extends Controller
{
    protected AccountingService $accountingService;

    public function __construct(AccountingService $accountingService)
    {
        $this->accountingService = $accountingService;
    }

    /**
     * Get the 4 main KPI Cards for the Dual Accounting Hub.
     */
    public function dashboardKpis(Request $request): JsonResponse
    {
        $kpis = $this->accountingService->getDashboardKpis(
            $request->query('start_date'),
            $request->query('end_date')
        );

        return response()->json([
            'success' => true,
            'data' => $kpis
        ]);
    }

    /**
     * Tab 1: Our Account (Internal P&L Ledger).
     */
    public function ourAccountLedger(Request $request): JsonResponse
    {
        $activeFilter = function ($q) {
            $q->whereRaw("LOWER(COALESCE(status, 'completed')) != 'cancelled'")
              ->whereRaw("LOWER(COALESCE(payment_status, '')) != 'cancelled'");
        };

        $baseQuery = OurAccountLedger::whereHas('sale', $activeFilter);
        $query = OurAccountLedger::with(['sale.vehicle', 'sale.customer'])
            ->whereHas('sale', $activeFilter)
            ->orderBy('transaction_date', 'desc')
            ->orderBy('id', 'desc');

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('transaction_date', [$request->start_date, $request->end_date]);
        }

        $entries = $query->paginate($request->input('per_page', 25));

        $totalProfit = (float) (clone $baseQuery)->sum('net_profit');
        $totalRevenue = (float) (clone $baseQuery)->sum('gross_sold_price');

        return response()->json([
            'success' => true,
            'data' => $entries->items(),
            'summary' => [
                'total_revenue' => round($totalRevenue, 3),
                'total_realized_profit' => round($totalProfit, 3),
                'profit_margin_percent' => $totalRevenue > 0 ? round(($totalProfit / $totalRevenue) * 100, 2) : 0,
            ],
            'pagination' => [
                'total' => $entries->total(),
                'per_page' => $entries->perPage(),
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
            ]
        ]);
    }

    /**
     * Tab 2: Government VAT Account (NBR Margin Scheme).
     */
    public function govVatLedger(Request $request): JsonResponse
    {
        $activeFilter = function ($q) {
            $q->whereRaw("LOWER(COALESCE(status, 'completed')) != 'cancelled'")
              ->whereRaw("LOWER(COALESCE(payment_status, '')) != 'cancelled'");
        };

        $baseQuery = GovVatLedger::whereHas('sale', $activeFilter);
        $query = GovVatLedger::with(['sale.vehicle', 'sale.customer'])
            ->whereHas('sale', $activeFilter)
            ->orderBy('transaction_date', 'desc');

        if ($request->filled('nbr_filing_status')) {
            $query->where('nbr_filing_status', $request->nbr_filing_status);
        }

        $entries = $query->paginate($request->input('per_page', 25));

        $totalTaxableMargin = (float) (clone $baseQuery)->sum('taxable_margin');
        $totalVatOutput = (float) (clone $baseQuery)->sum('vat_amount');

        return response()->json([
            'success' => true,
            'data' => $entries->items(),
            'summary' => [
                'total_taxable_margin' => round($totalTaxableMargin, 3),
                'total_vat_output' => round($totalVatOutput, 3),
            ],
            'pagination' => [
                'total' => $entries->total(),
                'per_page' => $entries->perPage(),
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
            ]
        ]);
    }

    /**
     * Tab 3: Consignor Settlements (Park & Sale liabilities).
     */
    public function consignorSettlements(Request $request): JsonResponse
    {
        $activeFilter = function ($q) {
            $q->whereRaw("LOWER(COALESCE(status, 'completed')) != 'cancelled'")
              ->whereRaw("LOWER(COALESCE(payment_status, '')) != 'cancelled'");
        };

        $baseQuery = ConsignorSettlement::whereHas('sale', $activeFilter);
        $query = ConsignorSettlement::with(['sale.vehicle', 'sale.customer'])
            ->whereHas('sale', $activeFilter)
            ->orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('settlement_status', $request->status);
        }

        $settlements = $query->paginate($request->input('per_page', 25));

        $pendingAmount = (float) (clone $baseQuery)->where('settlement_status', 'Pending')->sum('balance_due');
        $settledAmount = (float) (clone $baseQuery)->where('settlement_status', 'Settled')->sum('amount_paid');

        return response()->json([
            'success' => true,
            'data' => $settlements->items(),
            'summary' => [
                'pending_payouts' => round($pendingAmount, 3),
                'settled_payouts' => round($settledAmount, 3),
            ],
            'pagination' => [
                'total' => $settlements->total(),
                'per_page' => $settlements->perPage(),
                'current_page' => $settlements->currentPage(),
                'last_page' => $settlements->lastPage(),
            ]
        ]);
    }

    /**
     * Disburse payment to car consignor.
     */
    public function settleConsignor(Request $request, int $id): JsonResponse
    {
        $settlement = $this->accountingService->settleConsignor($id, $request->all());

        return response()->json([
            'success' => true,
            'message' => "Consignor settlement #{$settlement->settlement_id} marked as Settled.",
            'data' => $settlement
        ]);
    }

    /**
     * Tab 4: Petty Cash transactions & running till balance.
     */
    public function pettyCashList(Request $request): JsonResponse
    {
        $entries = PettyCashEntry::orderBy('entry_date', 'desc')
            ->orderBy('id', 'desc')
            ->paginate($request->input('per_page', 30));

        $latest = PettyCashEntry::orderBy('id', 'desc')->first();
        $balance = $latest ? (float) $latest->running_balance : 0.000;

        $totalIn = (float) PettyCashEntry::where('type', 'in')->sum('amount');
        $totalOut = (float) PettyCashEntry::where('type', 'out')->sum('amount');

        return response()->json([
            'success' => true,
            'data' => $entries->items(),
            'summary' => [
                'running_balance' => round($balance, 3),
                'total_inflow' => round($totalIn, 3),
                'total_outflow' => round($totalOut, 3),
            ],
            'pagination' => [
                'total' => $entries->total(),
                'per_page' => $entries->perPage(),
                'current_page' => $entries->currentPage(),
                'last_page' => $entries->lastPage(),
            ]
        ]);
    }

    /**
     * Add a Petty Cash entry.
     */
    public function recordPettyCash(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'entry_date' => 'nullable|date',
            'type' => 'required|in:in,out',
            'amount' => 'required|numeric|min:0.001',
            'purpose' => 'required|string|max:255',
            'person_name' => 'nullable|string|max:120',
        ]);

        $entry = $this->accountingService->recordPettyCash($validated);

        return response()->json([
            'success' => true,
            'message' => 'Petty cash entry recorded successfully.',
            'data' => $entry
        ], 201);
    }

    /**
     * Operating Overheads list.
     */
    public function overheadsList(Request $request): JsonResponse
    {
        $query = OperatingOverhead::orderBy('month', 'desc');

        if ($request->filled('month')) {
            $query->where('month', $request->month);
        }

        return response()->json([
            'success' => true,
            'data' => $query->get()
        ]);
    }

    /**
     * Record Operating Overhead / Expense.
     */
    public function recordOverhead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => 'required|string|max:7',
            'expense_name' => 'required|string|max:120',
            'budgeted_amount' => 'nullable|numeric|min:0',
            'actual_paid' => 'required|numeric|min:0',
            'status' => 'nullable|string|max:30',
        ]);

        $overhead = OperatingOverhead::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Operating overhead recorded successfully.',
            'data' => $overhead
        ], 201);
    }
}
