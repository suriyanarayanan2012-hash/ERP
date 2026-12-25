<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function nextLeadId(Request $request): JsonResponse
    {
        $nextId = Lead::generateNextLeadId($request->query('date'));
        return response()->json([
            'success' => true,
            'next_lead_id' => $nextId,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Customer::orderBy('id', 'desc');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('cpr', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('customer_code', 'like', "%{$search}%");
            });
        }

        $customers = $query->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $customers->items(),
            'pagination' => [
                'total' => $customers->total(),
                'per_page' => $customers->perPage(),
                'current_page' => $customers->currentPage(),
                'last_page' => $customers->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_code' => 'required|string|unique:customers,customer_code',
            'full_name' => 'required|string|max:120',
            'cpr' => 'nullable|string|max:30|unique:customers,cpr',
            'phone' => 'required|string|max:30',
            'secondary_phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'nationality' => 'nullable|string|max:50',
            'customer_type' => 'nullable|string|max:30',
            'vat_registration_status' => 'nullable|string|max:40',
            'vat_number' => 'nullable|string|max:60',
            'address' => 'nullable|string|max:500',
            'address_type' => 'nullable|string|max:30',
            'building_number' => 'nullable|string|max:40',
            'road_number' => 'nullable|string|max:40',
            'block_number' => 'nullable|string|max:40',
            'area' => 'nullable|string|max:100',
            'linked_vehicle_stock_no' => 'nullable|string|max:60',
            'notes' => 'nullable|string',
            'buyer_doc_filename' => 'nullable|string|max:255',
            'buyer_doc_url' => 'nullable|string|max:500',
            'seller_doc_filename' => 'nullable|string|max:255',
            'seller_doc_url' => 'nullable|string|max:500',

            // Optional Lead integration fields
            'create_lead' => 'nullable|boolean',
            'lead_id' => 'nullable|string|max:50|unique:leads,lead_id',
            'lead_type' => 'nullable|string|in:buyer,seller',
            'interested_vehicle' => 'nullable|string|max:120',
            'budget_limit' => 'nullable|numeric|min:0',
            'payment_preference' => 'nullable|string|max:40',
            'vehicle_to_sell' => 'nullable|string|max:150',
            'vehicle_plate_no' => 'nullable|string|max:30',
            'vehicle_year' => 'nullable|integer',
            'vehicle_mileage' => 'nullable|integer',
            'expected_price' => 'nullable|numeric|min:0',
            'seller_arrangement' => 'nullable|string|max:40',
            'car_condition' => 'nullable|string|max:255',
            'lead_source' => 'nullable|string|max:50',
            'linked_ad_id' => 'nullable|string|max:60',
            'lead_status' => 'nullable|string|max:40',
            'assigned_staff_id' => 'nullable|integer',
            'followup_date' => 'nullable|date',
            'lead_notes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($validated, $request) {
            $customer = Customer::create([
                'customer_code' => $validated['customer_code'],
                'full_name' => $validated['full_name'],
                'cpr' => $validated['cpr'] ?? null,
                'phone' => $validated['phone'],
                'secondary_phone' => $validated['secondary_phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'nationality' => $validated['nationality'] ?? 'Bahraini',
                'customer_type' => $validated['customer_type'] ?? 'Buyer',
                'vat_registration_status' => $validated['vat_registration_status'] ?? 'Not Registered',
                'vat_number' => $validated['vat_number'] ?? null,
                'address' => $validated['address'] ?? null,
                'address_type' => $validated['address_type'] ?? 'Flat',
                'building_number' => $validated['building_number'] ?? null,
                'road_number' => $validated['road_number'] ?? null,
                'block_number' => $validated['block_number'] ?? null,
                'area' => $validated['area'] ?? null,
                'linked_vehicle_stock_no' => $validated['linked_vehicle_stock_no'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'buyer_doc_filename' => $validated['buyer_doc_filename'] ?? null,
                'buyer_doc_url' => $validated['buyer_doc_url'] ?? null,
                'seller_doc_filename' => $validated['seller_doc_filename'] ?? null,
                'seller_doc_url' => $validated['seller_doc_url'] ?? null,
            ]);

            $lead = null;
            // Automatically create linked Lead if lead info or lead intent is present
            $hasLeadIntent = $request->filled('create_lead') 
                || $request->filled('lead_type') 
                || $request->filled('interested_vehicle') 
                || $request->filled('vehicle_to_sell');

            if ($hasLeadIntent) {
                $leadId = $validated['lead_id'] ?? Lead::generateNextLeadId();
                $leadType = $validated['lead_type'] ?? 'buyer';

                $lead = Lead::create([
                    'lead_id' => $leadId,
                    'customer_id' => $customer->id,
                    'lead_type' => $leadType,
                    'contact_name' => $customer->full_name,
                    'contact_phone' => $customer->phone,
                    'interested_vehicle' => $validated['interested_vehicle'] ?? null,
                    'budget_limit' => $validated['budget_limit'] ?? null,
                    'payment_preference' => $validated['payment_preference'] ?? null,
                    'linked_vehicle_stock_no' => $validated['linked_vehicle_stock_no'] ?? null,
                    'vehicle_to_sell' => $validated['vehicle_to_sell'] ?? null,
                    'vehicle_plate_no' => $validated['vehicle_plate_no'] ?? null,
                    'vehicle_year' => $validated['vehicle_year'] ?? null,
                    'vehicle_mileage' => $validated['vehicle_mileage'] ?? null,
                    'expected_price' => $validated['expected_price'] ?? null,
                    'seller_arrangement' => $validated['seller_arrangement'] ?? null,
                    'car_condition' => $validated['car_condition'] ?? null,
                    'source' => $validated['lead_source'] ?? 'Showroom Walk-in',
                    'linked_ad_id' => $validated['linked_ad_id'] ?? null,
                    'status' => $validated['lead_status'] ?? 'new',
                    'assigned_staff_id' => $validated['assigned_staff_id'] ?? null,
                    'followup_date' => $validated['followup_date'] ?? null,
                    'notes' => $validated['lead_notes'] ?? ($validated['notes'] ?? null),
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Customer registered successfully' . ($lead ? ' with linked Lead (' . $lead->lead_id . ').' : '.'),
                'data' => $customer->load('leads'),
                'lead' => $lead,
            ], 201);
        });
    }

    protected function resolveCustomer(string|int $id): Customer
    {
        if (is_numeric($id)) {
            $customer = Customer::find((int) $id);
            if ($customer) {
                return $customer;
            }
        }

        return Customer::where('customer_code', $id)
            ->orWhere('cpr', $id)
            ->firstOrFail();
    }

    public function show(string|int $id): JsonResponse
    {
        $customer = $this->resolveCustomer($id);
        $customer->load(['sales.vehicle', 'leads']);

        return response()->json([
            'success' => true,
            'data' => $customer
        ]);
    }

    public function update(Request $request, string|int $id): JsonResponse
    {
        $customer = $this->resolveCustomer($id);

        if ($request->has('name') && !$request->has('full_name')) {
            $request->merge(['full_name' => $request->input('name')]);
        }
        if ($request->has('cpr_id') && !$request->has('cpr')) {
            $request->merge(['cpr' => $request->input('cpr_id')]);
        }

        $validated = $request->validate([
            'full_name' => 'sometimes|string|max:120',
            'cpr' => 'sometimes|string|max:30',
            'phone' => 'sometimes|string|max:30',
            'secondary_phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:100',
            'nationality' => 'nullable|string|max:50',
            'customer_type' => 'nullable|string|max:30',
            'vat_registration_status' => 'nullable|string|max:40',
            'vat_number' => 'nullable|string|max:60',
            'address' => 'sometimes|required|string|min:3',
            'address_type' => 'nullable|string|max:30',
            'building_number' => 'nullable|string|max:40',
            'road_number' => 'nullable|string|max:40',
            'block_number' => 'nullable|string|max:40',
            'area' => 'nullable|string|max:100',
            'linked_vehicle_stock_no' => 'nullable|string|max:60',
            'notes' => 'nullable|string',
            'buyer_doc_filename' => 'nullable|string|max:255',
            'buyer_doc_url' => 'nullable|string|max:500',
            'seller_doc_filename' => 'nullable|string|max:255',
            'seller_doc_url' => 'nullable|string|max:500',
        ]);

        $customer->update($validated);

        // Also update linked Lead if lead fields were submitted on customer edit
        if ($request->hasAny(['lead_type', 'interested_vehicle', 'budget_limit', 'payment_preference', 'vehicle_to_sell', 'vehicle_plate_no', 'vehicle_year', 'vehicle_mileage', 'expected_price', 'seller_arrangement', 'car_condition', 'lead_source', 'linked_ad_id', 'assigned_staff_id', 'followup_date'])) {
            $leadData = $request->validate([
                'lead_type' => 'nullable|string|in:buyer,seller',
                'interested_vehicle' => 'nullable|string|max:120',
                'budget_limit' => 'nullable|numeric|min:0',
                'payment_preference' => 'nullable|string|max:40',
                'linked_vehicle_stock_no' => 'nullable|string|max:60',
                'vehicle_to_sell' => 'nullable|string|max:150',
                'vehicle_plate_no' => 'nullable|string|max:30',
                'vehicle_year' => 'nullable|integer',
                'vehicle_mileage' => 'nullable|integer',
                'expected_price' => 'nullable|numeric|min:0',
                'seller_arrangement' => 'nullable|string|max:40',
                'car_condition' => 'nullable|string|max:255',
                'lead_source' => 'nullable|string|max:50',
                'linked_ad_id' => 'nullable|string|max:60',
                'assigned_staff_id' => 'nullable|integer',
                'followup_date' => 'nullable|date',
            ]);
            $leadPayload = [
                'contact_name' => $customer->full_name,
                'contact_phone' => $customer->phone,
            ];
            foreach (['lead_type', 'interested_vehicle', 'budget_limit', 'payment_preference', 'linked_vehicle_stock_no', 'vehicle_to_sell', 'vehicle_plate_no', 'vehicle_year', 'vehicle_mileage', 'expected_price', 'seller_arrangement', 'car_condition', 'linked_ad_id', 'assigned_staff_id', 'followup_date'] as $k) {
                if (array_key_exists($k, $leadData)) {
                    $leadPayload[$k] = $leadData[$k];
                }
            }
            if (array_key_exists('lead_source', $leadData)) {
                $leadPayload['source'] = $leadData['lead_source'];
            }
            $existingLead = $customer->leads()->latest('id')->first();
            if ($existingLead) {
                $existingLead->update($leadPayload);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Customer profile updated.',
            'data' => $customer->load('leads')
        ]);
    }

    public function destroy(string|int $id): JsonResponse
    {
        $customer = $this->resolveCustomer($id);
        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'Customer record deleted.'
        ]);
    }

    /**
     * CRM Leads endpoint - returns leads with linked customer and assigned staff details.
     */
    public function leads(Request $request): JsonResponse
    {
        $query = Lead::with(['customer', 'assignedStaff'])->orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('lead_type')) {
            $query->where('lead_type', $request->lead_type);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('lead_id', 'like', "%{$search}%")
                  ->orWhere('contact_name', 'like', "%{$search}%")
                  ->orWhere('contact_phone', 'like', "%{$search}%")
                  ->orWhere('interested_vehicle', 'like', "%{$search}%")
                  ->orWhere('vehicle_to_sell', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->get()
        ]);
    }

    public function storeLead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lead_id' => 'nullable|string|max:50|unique:leads,lead_id',
            'customer_id' => 'nullable|exists:customers,id',
            'lead_type' => 'required|in:buyer,seller',
            'contact_name' => 'required|string|max:120',
            'contact_phone' => 'required|string|max:30',
            'interested_vehicle' => 'nullable|string|max:120',
            'budget_limit' => 'nullable|numeric|min:0',
            'payment_preference' => 'nullable|string|max:40',
            'linked_vehicle_stock_no' => 'nullable|string|max:60',
            'vehicle_to_sell' => 'nullable|string|max:150',
            'vehicle_plate_no' => 'nullable|string|max:30',
            'vehicle_year' => 'nullable|integer',
            'vehicle_mileage' => 'nullable|integer',
            'expected_price' => 'nullable|numeric|min:0',
            'seller_arrangement' => 'nullable|string|max:40',
            'car_condition' => 'nullable|string|max:255',
            'source' => 'nullable|string|max:50',
            'linked_ad_id' => 'nullable|string|max:60',
            'status' => 'nullable|string|max:40',
            'assigned_staff_id' => 'nullable|integer',
            'followup_date' => 'nullable|date',
            'notes' => 'nullable|string',
        ]);

        if (empty($validated['lead_id'])) {
            $validated['lead_id'] = Lead::generateNextLeadId();
        }

        $lead = Lead::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Lead created successfully.',
            'data' => $lead->load('customer')
        ], 201);
    }

    public function updateLead(Request $request, int $id): JsonResponse
    {
        $lead = Lead::findOrFail($id);

        $validated = $request->validate([
            'status' => 'sometimes|string|max:40',
            'followup_date' => 'nullable|date',
            'assigned_staff_id' => 'nullable|integer',
            'notes' => 'nullable|string',
            'budget_limit' => 'nullable|numeric|min:0',
            'payment_preference' => 'nullable|string|max:40',
            'linked_vehicle_stock_no' => 'nullable|string|max:60',
            'expected_price' => 'nullable|numeric|min:0',
            'seller_arrangement' => 'nullable|string|max:40',
            'car_condition' => 'nullable|string|max:255',
            'interested_vehicle' => 'nullable|string|max:120',
            'vehicle_to_sell' => 'nullable|string|max:150',
        ]);

        $lead->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Lead updated.',
            'data' => $lead
        ]);
    }

    public function deleteLead(int $id): JsonResponse
    {
        $lead = Lead::findOrFail($id);
        $lead->delete();

        return response()->json([
            'success' => true,
            'message' => 'Lead removed.'
        ]);
    }
}
