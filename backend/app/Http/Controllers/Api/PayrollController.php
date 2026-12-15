<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryRecord;
use App\Services\PayrollWpsService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PayrollController extends Controller
{
    protected PayrollWpsService $wpsService;

    public function __construct(PayrollWpsService $wpsService)
    {
        $this->wpsService = $wpsService;
    }

    /**
     * Get payroll sheet for a month. Auto-computes commissions based on sold vehicles.
     */
    public function index(Request $request): JsonResponse
    {
        $month = $request->query('month', date('Y-m'));

        $records = SalaryRecord::with('staff')
            ->where('payroll_month', $month)
            ->get();

        // If not generated yet, preview or generate
        if ($records->isEmpty()) {
            $records = $this->wpsService->generateMonthlyPayroll($month);
        }

        $totalBasic = (float) $records->sum('basic_salary');
        $totalCommission = (float) $records->sum('commission_earned');
        $totalAllowances = (float) $records->sum('allowances');
        $totalDeductions = (float) $records->sum(function ($r) {
            return (float) $r->other_deductions;
        });
        $totalNet = (float) $records->sum('net_salary');

        return response()->json([
            'success' => true,
            'month' => $month,
            'data' => $records,
            'summary' => [
                'total_employees' => $records->count(),
                'total_basic' => round($totalBasic, 3),
                'total_commission' => round($totalCommission, 3),
                'total_allowances' => round($totalAllowances, 3),
                'total_deductions' => round($totalDeductions, 3),
                'total_net_payroll' => round($totalNet, 3),
            ]
        ]);
    }

    /**
     * Recalculate and persist monthly payroll.
     */
    public function generate(Request $request): JsonResponse
    {
        $request->validate(['month' => 'required|date_format:Y-m']);
        $month = $request->input('month');

        $records = $this->wpsService->generateMonthlyPayroll($month);

        return response()->json([
            'success' => true,
            'message' => "Payroll for {$month} calculated successfully.",
            'data' => $records
        ]);
    }

    /**
     * Disburse an individual employee's salary.
     */
    public function disburse(Request $request, int $id): JsonResponse
    {
        $record = SalaryRecord::with('staff')->findOrFail($id);

        $record->update([
            'is_paid' => true,
            'payment_date' => $request->input('payment_date', Carbon::today()->toDateString()),
            'payment_method' => $request->input('payment_method', 'WPS Bank Transfer'),
            'voucher_number' => $request->input('voucher_number', $request->input('payment_reference', 'WPS-TXN-' . time())),
        ]);

        $staffName = $record->staff?->full_name ?? 'Staff';

        return response()->json([
            'success' => true,
            'message' => "Salary disbursed to {$staffName}.",
            'data' => $record
        ]);
    }

    /**
     * Batch disburse all salaries for a month.
     */
    public function disburseBatch(Request $request): JsonResponse
    {
        $request->validate(['month' => 'required|date_format:Y-m']);
        $month = $request->input('month');

        SalaryRecord::where('payroll_month', $month)->update([
            'is_paid' => true,
            'payment_date' => $request->input('payment_date', Carbon::today()->toDateString()),
            'payment_method' => $request->input('payment_method', 'WPS Bank Transfer'),
            'voucher_number' => $request->input('voucher_number', 'WPS-BATCH-' . date('Ymd-His')),
        ]);

        return response()->json([
            'success' => true,
            'message' => "All staff salaries for {$month} marked as disbursed."
        ]);
    }

    /**
     * Export Bahrain Central Bank WPS SIF file.
     */
    public function exportWpsSif(Request $request): Response
    {
        $month = $request->query('month', date('Y-m'));
        $sifContent = $this->wpsService->generateBahrainWpsSif($month);

        $fileName = "WPS_SIF_SAHARA_{$month}.csv";

        return response($sifContent, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ]);
    }
}
