<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\VehicleExpense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VehicleController extends Controller
{
    public function nextVehicleId(Request $request): JsonResponse
    {
        $nextId = Vehicle::generateNextVehicleId($request->query('date'));
        return response()->json([
            'success' => true,
            'next_vehicle_id' => $nextId,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Vehicle::with('expenses')->orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('ownership_type')) {
            $query->where('ownership_type', $request->ownership_type);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('make', 'like', "%{$search}%")
                  ->orWhere('model', 'like', "%{$search}%")
                  ->orWhere('vin', 'like', "%{$search}%")
                  ->orWhere('registration_no', 'like', "%{$search}%")
                  ->orWhere('stock_no', 'like', "%{$search}%")
                  ->orWhere('vehicle_id', 'like', "%{$search}%");
            });
        }

        $vehicles = $query->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $vehicles->items(),
            'pagination' => [
                'total' => $vehicles->total(),
                'per_page' => $vehicles->perPage(),
                'current_page' => $vehicles->currentPage(),
                'last_page' => $vehicles->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        // Auto-generate vehicle_id if not provided, or ensure duplicate security
        $vehicleId = $request->input('vehicle_id');
        if (empty($vehicleId)) {
            $vehicleId = Vehicle::generateNextVehicleId($request->input('purchase_date'));
        }

        // Map alternate field names from frontend forms
        $stockNo = $request->input('stock_no');
        if (empty($stockNo)) {
            $stockNo = 'STK-' . $vehicleId;
        }

        $regNo = $request->input('registration_no') ?: $request->input('plate_number');
        $vin = $request->input('vin') ?: $request->input('chassis_no');
        $sellingPrice = $request->input('target_selling_price') !== null ? $request->input('target_selling_price') : $request->input('selling_price');

        $request->merge([
            'vehicle_id' => $vehicleId,
            'stock_no' => $stockNo,
            'registration_no' => $regNo,
            'vin' => $vin,
            'target_selling_price' => $sellingPrice,
        ]);

        $validated = $request->validate([
            'vehicle_id' => 'required|string|max:50|unique:vehicles,vehicle_id',
            'stock_no' => 'required|string|unique:vehicles,stock_no',
            'vin' => 'nullable|string|max:50|unique:vehicles,vin',
            'registration_no' => 'nullable|string|max:30',
            'engine_no' => 'nullable|string|max:60',
            'engine_size' => 'nullable|string|max:30',
            'make' => 'required|string|max:50',
            'model' => 'required|string|max:50',
            'variant' => 'nullable|string|max:60',
            'year' => 'required|integer|min:1900|max:2030',
            'color' => 'nullable|string|max:40',
            'mileage' => 'nullable|integer',
            'fuel_type' => 'nullable|string|max:30',
            'transmission' => 'nullable|string|max:30',
            'classification' => 'nullable|string|max:20',
            'condition_grade' => 'nullable|string|max:40',
            'keys_count' => 'nullable|integer|min:0|max:10',
            'entry_date' => 'nullable|date',
            'purchase_date' => 'nullable|date',
            'ownership_type' => 'required|in:own_inventory,park_and_sale',
            'purchase_price' => 'nullable|numeric|min:0',
            'vat_percentage' => 'nullable|numeric|min:0',
            'vat_amount' => 'nullable|numeric|min:0',
            'agreed_owner_reserve' => 'nullable|numeric|min:0',
            'target_selling_price' => 'required|numeric|min:0',
            'min_selling_price' => 'nullable|numeric|min:0',
            'location' => 'nullable|string|max:100',
            'assigned_staff' => 'nullable|string|max:100',
            'linked_customer_id' => 'nullable|string|max:60',
            'consignor_name' => 'nullable|string|max:120',
            'consignor_cpr' => 'nullable|string|max:15',
            'consignor_phone' => 'nullable|string|max:30',
            'commission_agreement' => 'nullable|string|max:60',
            'consignment_terms' => 'nullable|string',
            'commission_type' => 'nullable|string|max:20',
            'commission_value' => 'nullable|numeric|min:0',
            'passing_date' => 'nullable|date',
            'passing_expiry_date' => 'nullable|date',
            'insurance_provider' => 'nullable|string|max:100',
            'insurance_status' => 'nullable|string|max:30',
            'insurance_expiry_date' => 'nullable|date',
            'supplier_name' => 'nullable|string|max:120',
            'supplier_cr' => 'nullable|string|max:60',
            'supplier_phone' => 'nullable|string|max:30',
            'type_of_cover' => 'nullable|string|max:60',
            'purchase_payment_status' => 'nullable|string|max:20',
            'purchase_paid_amount' => 'nullable|numeric|min:0',
            'purchase_balance_due' => 'nullable|numeric|min:0',
            'status' => 'nullable|string|in:available,reserved,sold,returned,park_and_sell',
            'features' => 'nullable|array',
            'documents' => 'nullable|array',
            'notes' => 'nullable|string',
        ]);

        if (isset($validated['status']) && $validated['status'] === 'park_and_sell') {
            $validated['status'] = 'available';
            $validated['ownership_type'] = 'park_and_sale';
        }

        $vehicle = Vehicle::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vehicle registered successfully.',
            'data' => $vehicle
        ], 201);
    }

    protected function resolveVehicle(string|int $id): Vehicle
    {
        if (is_numeric($id)) {
            $vehicle = Vehicle::find((int) $id);
            if ($vehicle) {
                return $vehicle;
            }
        }

        return Vehicle::where('vehicle_id', $id)
            ->orWhere('stock_no', $id)
            ->firstOrFail();
    }

    public function show(string|int $id): JsonResponse
    {
        $vehicle = $this->resolveVehicle($id);
        $vehicle->load(['expenses', 'sales.customer', 'sales.salesperson']);

        return response()->json([
            'success' => true,
            'data' => $vehicle,
            'total_expenses' => round((float) $vehicle->expenses->sum('amount'), 3),
        ]);
    }

    public function update(Request $request, string|int $id): JsonResponse
    {
        $vehicle = $this->resolveVehicle($id);

        if ($request->has('selling_price') && !$request->has('target_selling_price')) {
            $request->merge(['target_selling_price' => $request->input('selling_price')]);
        }
        if ($request->has('plate_number') && !$request->has('registration_no')) {
            $request->merge(['registration_no' => $request->input('plate_number')]);
        }
        if ($request->has('chassis_no') && !$request->has('vin')) {
            $request->merge(['vin' => $request->input('chassis_no')]);
        }

        $validated = $request->validate([
            'make' => 'sometimes|string|max:50',
            'model' => 'sometimes|string|max:50',
            'variant' => 'nullable|string|max:60',
            'year' => 'sometimes|integer|min:1900|max:2030',
            'color' => 'nullable|string|max:40',
            'mileage' => 'nullable|integer',
            'engine_no' => 'nullable|string|max:60',
            'engine_size' => 'nullable|string|max:30',
            'fuel_type' => 'nullable|string|max:30',
            'transmission' => 'nullable|string|max:30',
            'classification' => 'nullable|string|max:20',
            'condition_grade' => 'nullable|string|max:40',
            'keys_count' => 'nullable|integer|min:0|max:10',
            'entry_date' => 'nullable|date',
            'purchase_date' => 'nullable|date',
            'vin' => 'nullable|string|max:50',
            'registration_no' => 'nullable|string|max:30',
            'purchase_price' => 'sometimes|numeric|min:0',
            'vat_percentage' => 'nullable|numeric|min:0',
            'vat_amount' => 'nullable|numeric|min:0',
            'agreed_owner_reserve' => 'nullable|numeric|min:0',
            'target_selling_price' => 'sometimes|numeric|min:0',
            'min_selling_price' => 'nullable|numeric|min:0',
            'location' => 'nullable|string|max:100',
            'assigned_staff' => 'nullable|string|max:100',
            'linked_customer_id' => 'nullable|string|max:60',
            'ownership_type' => 'sometimes|string|in:own_inventory,park_and_sale',
            'consignor_name' => 'nullable|string|max:120',
            'consignor_cpr' => 'nullable|string|max:15',
            'consignor_phone' => 'nullable|string|max:30',
            'commission_agreement' => 'nullable|string|max:60',
            'consignment_terms' => 'nullable|string',
            'commission_type' => 'nullable|string|max:20',
            'commission_value' => 'nullable|numeric|min:0',
            'passing_date' => 'nullable|date',
            'passing_expiry_date' => 'nullable|date',
            'insurance_provider' => 'nullable|string|max:100',
            'insurance_status' => 'nullable|string|max:30',
            'insurance_expiry_date' => 'nullable|date',
            'supplier_name' => 'nullable|string|max:120',
            'supplier_cr' => 'nullable|string|max:60',
            'supplier_phone' => 'nullable|string|max:30',
            'type_of_cover' => 'nullable|string|max:60',
            'purchase_payment_status' => 'nullable|string|max:20',
            'purchase_paid_amount' => 'nullable|numeric|min:0',
            'purchase_balance_due' => 'nullable|numeric|min:0',
            'status' => 'sometimes|string|in:available,reserved,sold,returned,park_and_sell',
            'features' => 'nullable|array',
            'documents' => 'nullable|array',
            'notes' => 'nullable|string',
        ]);

        if (isset($validated['status']) && $validated['status'] === 'park_and_sell') {
            $validated['status'] = 'available';
            $validated['ownership_type'] = 'park_and_sale';
        }

        $vehicle->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vehicle updated successfully.',
            'data' => $vehicle
        ]);
    }

    public function destroy(string|int $id): JsonResponse
    {
        $vehicle = $this->resolveVehicle($id);
        if ($vehicle->status === 'sold') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete a sold vehicle record with historical accounting entries.'
            ], 422);
        }

        $vehicle->delete();

        return response()->json([
            'success' => true,
            'message' => 'Vehicle removed from inventory.'
        ]);
    }

    public function addExpense(Request $request, int $id): JsonResponse
    {
        $vehicle = Vehicle::findOrFail($id);

        $validated = $request->validate([
            'expense_category' => 'required|string|max:60',
            'amount' => 'required|numeric|min:0.001',
            'vendor_name' => 'nullable|string|max:100',
            'invoice_ref' => 'nullable|string|max:50',
            'expense_date' => 'nullable|date',
            'description' => 'nullable|string',
        ]);

        $validated['vehicle_id'] = $vehicle->id;
        $validated['expense_date'] = $validated['expense_date'] ?? date('Y-m-d');

        $expense = VehicleExpense::create($validated);

        // Update vehicle total_expenses cache
        $totalExp = (float) $vehicle->expenses()->sum('amount');
        $vehicle->update(['total_expenses' => $totalExp]);

        return response()->json([
            'success' => true,
            'message' => 'Workshop expense logged.',
            'data' => $expense,
            'total_vehicle_expenses' => round($totalExp, 3)
        ], 201);
    }
}
