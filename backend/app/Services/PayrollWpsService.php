<?php

namespace App\Services;

use App\Models\SalaryRecord;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class PayrollWpsService
{
    protected CommissionService $commissionService;

    public function __construct(CommissionService $commissionService)
    {
        $this->commissionService = $commissionService;
    }

    /**
     * Compute and generate or retrieve monthly salary records for all active staff for a given month (YYYY-MM).
     */
    public function generateMonthlyPayroll(string $month): Collection
    {
        $staffMembers = Staff::where('is_active', true)->get();
        $records = collect();

        foreach ($staffMembers as $staff) {
            $commData = $this->commissionService->calculateForStaff($staff, $month);
            $commissionEarned = $commData['commission_total'];
            $carsSoldCount = $commData['cars_sold'];

            $basic = (float) $staff->basic_salary;
            $allowances = (float) $staff->monthly_allowances;
            $sio = (float) $staff->sio_deduction;
            $otherDeductions = 0.000;

            // SIO is company-paid for staff and NOT deducted from employee take-home pay
            $netSalary = ($basic + $allowances + $commissionEarned) - $otherDeductions;
            $salaryId = 'SAL-' . str_replace('-', '', $month) . '-' . $staff->staff_code;

            $record = SalaryRecord::updateOrCreate(
                [
                    'staff_id' => $staff->id,
                    'payroll_month' => $month,
                ],
                [
                    'salary_id' => $salaryId,
                    'cars_sold_count' => $carsSoldCount,
                    'basic_salary' => $basic,
                    'commission_earned' => $commissionEarned,
                    'allowances' => $allowances,
                    'sio_deductions' => $sio,
                    'other_deductions' => $otherDeductions,
                    'net_salary' => round($netSalary, 3),
                    'payment_method' => 'WPS Bank Transfer',
                    'voucher_number' => 'WPS-' . rand(100000, 999999),
                ]
            );

            $record->setRelation('staff', $staff);
            $records->push($record);
        }

        return $records;
    }

    /**
     * Export SIF (Salary Information File) format for Bahrain CBB Wages Protection System.
     */
    public function generateBahrainWpsSif(string $month, array $companyConfig = []): string
    {
        $records = SalaryRecord::with('staff')
            ->where('payroll_month', $month)
            ->get();

        if ($records->isEmpty()) {
            $records = $this->generateMonthlyPayroll($month);
        }

        $employerCr = $companyConfig['cr_number'] ?? '99841-1';
        $employerIban = $companyConfig['employer_iban'] ?? 'BH67NBB000000012345678';
        $employerName = $companyConfig['employer_name'] ?? 'SAHARA MOTORS W.L.L';
        $valueDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth()->format('Ymd');
        $creationDate = Carbon::now()->format('Ymd');
        $creationTime = Carbon::now()->format('His');

        $totalEmployees = $records->count();
        $totalSalaries = $records->sum('net_salary');

        // SCR Header Record (Salary Control Record)
        $lines = [];
        $lines[] = implode(',', [
            'SCR',
            $employerCr,
            $employerIban,
            $employerName,
            $creationDate,
            $creationTime,
            $valueDate,
            $totalEmployees,
            number_format($totalSalaries, 3, '.', ''),
            'BHD',
            "SALARY-FOR-{$month}"
        ]);

        // EDR Lines (Employee Detail Record)
        foreach ($records as $index => $rec) {
            $staff = $rec->staff;
            $lines[] = implode(',', [
                'EDR',
                str_pad($index + 1, 4, '0', STR_PAD_LEFT),
                $staff->cpr ?: 'CPR99999999',
                strtoupper(str_replace(',', ' ', $staff->full_name)),
                $staff->iban ?: 'BH00NBB000000000000000',
                number_format($rec->net_salary, 3, '.', ''),
                number_format($rec->basic_salary, 3, '.', ''),
                number_format($rec->allowances, 3, '.', ''),
                number_format($rec->commission_earned, 3, '.', ''),
                number_format($rec->other_deductions, 3, '.', ''),
                $rec->voucher_number ?: "SAL-{$month}-{$staff->staff_code}"
            ]);
        }

        return implode("\r\n", $lines);
    }
}
