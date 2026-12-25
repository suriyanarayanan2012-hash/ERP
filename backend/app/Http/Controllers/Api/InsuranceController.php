<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InsurancePolicy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InsuranceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = InsurancePolicy::with(['vehicle', 'customer'])->orderBy('expiry_date', 'asc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('company')) {
            $query->where('insurance_company', $request->company);
        }

        $policies = $query->paginate($request->input('per_page', 50));

        return response()->json([
            'success' => true,
            'data' => $policies->items(),
            'pagination' => [
                'total' => $policies->total(),
                'per_page' => $policies->perPage(),
                'current_page' => $policies->currentPage(),
                'last_page' => $policies->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (!$request->filled('insurance_company') && $request->filled('insurance_co')) {
            $request->merge(['insurance_company' => $request->input('insurance_co')]);
        }
        if (!$request->filled('expiry_date') && $request->filled('end_date')) {
            $request->merge(['expiry_date' => $request->input('end_date')]);
        }
        if (!$request->filled('commission_earned') && $request->filled('commission')) {
            $request->merge(['commission_earned' => $request->input('commission')]);
        }
        if (!$request->filled('insurance_type') && $request->filled('type_of_cover')) {
            $request->merge(['insurance_type' => $request->input('type_of_cover')]);
        }
        if (!$request->filled('policy_number') && $request->filled('insurance_id')) {
            $request->merge(['policy_number' => $request->input('insurance_id')]);
        }

        $validated = $request->validate([
            'policy_number' => 'nullable|string|max:80|unique:insurance_policies,policy_number',
            'vehicle_id' => 'nullable|exists:vehicles,id',
            'customer_id' => 'nullable|exists:customers,id',
            'customer_name' => 'nullable|string|max:120',
            'cpr_number' => 'nullable|string|max:30',
            'contact_number' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'make' => 'nullable|string|max:60',
            'model' => 'nullable|string|max:60',
            'year' => 'nullable|integer',
            'reg_number' => 'nullable|string|max:40',
            'chassis_number' => 'nullable|string|max:50',
            'engine_size' => 'nullable|string|max:30',
            'seat_capacity' => 'nullable|integer',
            'vehicle_value' => 'nullable|numeric|min:0',
            'insurance_company' => 'required|string|max:100',
            'insurance_type' => 'nullable|string|max:50',
            'premium_amount' => 'required|numeric|min:0',
            'commission_earned' => 'nullable|numeric|min:0',
            'net_amount' => 'nullable|numeric|min:0',
            'start_date' => 'required|date',
            'expiry_date' => 'required|date',
            'passing_expiry_date' => 'nullable|date',
            'status' => 'nullable|string|max:30',
            'notify_90' => 'nullable|boolean',
            'notify_30' => 'nullable|boolean',
            'notify_10' => 'nullable|boolean',
            'policy_document_filename' => 'nullable|string|max:255',
            'policy_document_url' => 'nullable|string|max:500',
        ]);

        if (empty($validated['policy_number'])) {
            $validated['policy_number'] = 'POL-' . date('Ymd') . '-' . rand(1000, 9999);
        }

        $policy = InsurancePolicy::create($validated);

        return response()->json([
            'success' => true,
            'message' => "Insurance policy {$policy->policy_number} recorded successfully.",
            'data' => $policy
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $policy = InsurancePolicy::with(['vehicle', 'customer'])->findOrFail($id);
        return response()->json(['success' => true, 'data' => $policy]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $policy = InsurancePolicy::findOrFail($id);
        if (!$request->filled('insurance_company') && $request->filled('insurance_co')) {
            $request->merge(['insurance_company' => $request->input('insurance_co')]);
        }
        if (!$request->filled('expiry_date') && $request->filled('end_date')) {
            $request->merge(['expiry_date' => $request->input('end_date')]);
        }
        if (!$request->filled('commission_earned') && $request->filled('commission')) {
            $request->merge(['commission_earned' => $request->input('commission')]);
        }
        if (!$request->filled('insurance_type') && $request->filled('type_of_cover')) {
            $request->merge(['insurance_type' => $request->input('type_of_cover')]);
        }
        $validated = $request->validate([
            'policy_number' => 'sometimes|string|max:80|unique:insurance_policies,policy_number,' . $policy->id,
            'vehicle_id' => 'nullable|exists:vehicles,id',
            'customer_id' => 'nullable|exists:customers,id',
            'customer_name' => 'nullable|string|max:120',
            'cpr_number' => 'nullable|string|max:30',
            'contact_number' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'make' => 'nullable|string|max:60',
            'model' => 'nullable|string|max:60',
            'year' => 'nullable|integer',
            'reg_number' => 'nullable|string|max:40',
            'chassis_number' => 'nullable|string|max:50',
            'engine_size' => 'nullable|string|max:30',
            'seat_capacity' => 'nullable|integer',
            'vehicle_value' => 'nullable|numeric|min:0',
            'insurance_company' => 'sometimes|string|max:100',
            'insurance_type' => 'nullable|string|max:50',
            'premium_amount' => 'sometimes|numeric|min:0',
            'commission_earned' => 'nullable|numeric|min:0',
            'net_amount' => 'nullable|numeric|min:0',
            'start_date' => 'sometimes|date',
            'expiry_date' => 'sometimes|date',
            'passing_expiry_date' => 'nullable|date',
            'status' => 'sometimes|string|max:30',
            'notify_90' => 'nullable|boolean',
            'notify_30' => 'nullable|boolean',
            'notify_10' => 'nullable|boolean',
            'policy_document_filename' => 'nullable|string|max:255',
            'policy_document_url' => 'nullable|string|max:500',
        ]);

        $policy->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Insurance policy {$policy->policy_number} updated successfully.",
            'data' => $policy
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $policy = InsurancePolicy::findOrFail($id);
        $policy->delete();

        return response()->json([
            'success' => true,
            'message' => "Insurance policy deleted successfully."
        ]);
    }
}
