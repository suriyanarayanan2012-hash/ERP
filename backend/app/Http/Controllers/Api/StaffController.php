<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Services\CommissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StaffController extends Controller
{
    protected CommissionService $commissionService;

    public function __construct(CommissionService $commissionService)
    {
        $this->commissionService = $commissionService;
    }

    public function nextStaffId(Request $request): JsonResponse
    {
        $nextId = Staff::generateNextStaffCode();

        return response()->json([
            'success' => true,
            'next_staff_id' => $nextId,
            'format' => 'STF-{sequence}',
            'timestamp' => now()->toIso8601String()
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Staff::withCount(['sales' => function ($q) {
            $q->where('payment_status', 'Full Payment')
              ->orWhere('payment_status', 'Paid');
        }])->orderBy('id', 'asc');

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $month = $request->query('month', date('Y-m'));

        $staffMembers = $query->get()->map(function ($staff) use ($month) {
            $commData = $this->commissionService->calculateForStaff($staff, $month);

            $staffArray = $staff->toArray();
            $staffArray['cars_sold_count'] = $staff->sales_count;
            $staffArray['current_month_commission'] = $commData['commission_total'];
            $staffArray['commission_breakdown'] = $commData['tier_breakdown'];
            return $staffArray;
        });

        return response()->json([
            'success' => true,
            'data' => $staffMembers
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (!$request->filled('staff_code')) {
            $request->merge(['staff_code' => Staff::generateNextStaffCode()]);
        }

        $validated = $request->validate([
            'staff_code' => 'required|string|unique:staff,staff_code',
            'full_name' => 'required|string|max:120',
            'role' => 'required|string|max:60',
            'cpr' => 'nullable|string|max:15|unique:staff,cpr',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'address' => 'nullable|string|max:255',
            'address_type' => 'nullable|string|max:30',
            'building_number' => 'nullable|string|max:40',
            'road_number' => 'nullable|string|max:40',
            'block_number' => 'nullable|string|max:40',
            'area' => 'nullable|string|max:100',
            'nationality' => 'nullable|string|max:50',
            'visa_number' => 'nullable|string|max:60',
            'rp_expiry_date' => 'nullable|date',
            'joining_date' => 'nullable|date',
            'salary_due_date' => 'nullable|string|max:20',
            'basic_salary' => 'required|numeric|min:0',
            'monthly_allowances' => 'nullable|numeric|min:0',
            'sio_deduction' => 'nullable|numeric|min:0',
            'commission_type' => 'required|in:fixed,tiered,profit_based',
            'tier1_rate' => 'nullable|numeric|min:0',
            'tier2_rate' => 'nullable|numeric|min:0',
            'tier3_rate' => 'nullable|numeric|min:0',
            'commission_value' => 'nullable|numeric|min:0',
            'iban' => 'nullable|string|max:34',
            'bank_name' => 'nullable|string|max:80',
            'status' => 'nullable|string|max:30',
            'is_active' => 'nullable|boolean',
        ]);

        if (isset($validated['status']) && !isset($validated['is_active'])) {
            $validated['is_active'] = strtolower($validated['status']) === 'active';
        }

        $staff = Staff::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Staff member registered successfully.',
            'data' => $staff
        ], 201);
    }

    protected function resolveStaff(string|int $id): Staff
    {
        if (is_numeric($id)) {
            $staff = Staff::find((int) $id);
            if ($staff) {
                return $staff;
            }
        }

        return Staff::where('staff_code', $id)
            ->firstOrFail();
    }

    public function show(string|int $id, Request $request): JsonResponse
    {
        $staff = $this->resolveStaff($id);
        $staff->load(['sales.vehicle', 'salaryRecords']);
        $month = $request->query('month', date('Y-m'));
        $commData = $this->commissionService->calculateForStaff($staff, $month);

        return response()->json([
            'success' => true,
            'data' => $staff,
            'commission_analysis' => $commData
        ]);
    }

    public function update(Request $request, string|int $id): JsonResponse
    {
        $staff = $this->resolveStaff($id);

        $validated = $request->validate([
            'full_name' => 'sometimes|string|max:120',
            'role' => 'sometimes|string|max:60',
            'cpr' => 'nullable|string|max:15|unique:staff,cpr,' . $staff->id,
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'address' => 'nullable|string|max:255',
            'address_type' => 'nullable|string|max:30',
            'building_number' => 'nullable|string|max:40',
            'road_number' => 'nullable|string|max:40',
            'block_number' => 'nullable|string|max:40',
            'area' => 'nullable|string|max:100',
            'nationality' => 'nullable|string|max:50',
            'visa_number' => 'nullable|string|max:60',
            'rp_expiry_date' => 'nullable|date',
            'joining_date' => 'nullable|date',
            'salary_due_date' => 'nullable|string|max:20',
            'basic_salary' => 'sometimes|numeric|min:0',
            'monthly_allowances' => 'nullable|numeric|min:0',
            'sio_deduction' => 'nullable|numeric|min:0',
            'commission_type' => 'sometimes|in:fixed,tiered,profit_based',
            'tier1_rate' => 'nullable|numeric|min:0',
            'tier2_rate' => 'nullable|numeric|min:0',
            'tier3_rate' => 'nullable|numeric|min:0',
            'commission_value' => 'nullable|numeric|min:0',
            'iban' => 'nullable|string|max:34',
            'bank_name' => 'nullable|string|max:80',
            'status' => 'nullable|string|max:30',
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($validated['status']) && !isset($validated['is_active'])) {
            $validated['is_active'] = strtolower($validated['status']) === 'active';
        }

        $staff->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Staff profile updated.',
            'data' => $staff
        ]);
    }

    public function destroy(string|int $id): JsonResponse
    {
        $staff = $this->resolveStaff($id);
        $staff->delete();

        return response()->json([
            'success' => true,
            'message' => 'Staff record deleted.'
        ]);
    }

    /**
     * Preview commission for any sales count and staff configuration.
     */
    public function commissionPreview(Request $request, int $id): JsonResponse
    {
        $staff = Staff::findOrFail($id);
        $month = $request->query('month', date('Y-m'));
        $analysis = $this->commissionService->calculateForStaff($staff, $month);

        return response()->json([
            'success' => true,
            'data' => $analysis
        ]);
    }
}
