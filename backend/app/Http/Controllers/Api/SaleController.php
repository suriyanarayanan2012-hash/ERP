<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ConsignorSettlement;
use App\Models\GovVatLedger;
use App\Models\OurAccountLedger;
use App\Models\Sale;
use App\Services\VehicleSaleService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    protected VehicleSaleService $saleService;

    public function __construct(VehicleSaleService $saleService)
    {
        $this->saleService = $saleService;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Sale::with(['vehicle', 'customer', 'salesperson'])->orderBy('id', 'desc');

        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }

        if ($request->filled('salesperson_id')) {
            $query->where('salesperson_id', $request->salesperson_id);
        }

        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->whereBetween('sale_date', [$request->start_date, $request->end_date]);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                  ->orWhere('sale_id', 'like', "%{$search}%")
                  ->orWhereHas('vehicle', function ($vq) use ($search) {
                      $vq->where('make', 'like', "%{$search}%")
                         ->orWhere('model', 'like', "%{$search}%")
                         ->orWhere('vin', 'like', "%{$search}%");
                  })
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%")
                         ->orWhere('cpr', 'like', "%{$search}%");
                  });
            });
        }

        $sales = $query->paginate($request->input('per_page', 25));

        return response()->json([
            'success' => true,
            'data' => $sales->items(),
            'pagination' => [
                'total' => $sales->total(),
                'per_page' => $sales->perPage(),
                'current_page' => $sales->currentPage(),
                'last_page' => $sales->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'customer_id' => 'nullable|exists:customers,id',
            'customer_name' => 'required_without:customer_id|string|max:120',
            'customer_cpr' => 'nullable|string|max:15',
            'customer_phone' => 'nullable|string|max:30',
            'customer_email' => 'nullable|email|max:100',
            'customer_nationality' => 'nullable|string|max:50',
            'salesperson_id' => 'nullable|exists:staff,id',
            'sale_date' => 'nullable|date',
            'sold_price' => 'required|numeric|min:0.001',
            'payment_method' => 'required|string',
            'advance_received' => 'nullable|numeric|min:0',
            'ownership_transfer_fee' => 'nullable|numeric|min:0',
            'has_trade_in' => 'nullable|boolean',
            'trade_in_vehicle_details' => 'nullable|string|max:255',
            'trade_in_vin' => 'nullable|string|max:50',
            'trade_in_plate' => 'nullable|string|max:30',
            'trade_in_mileage' => 'nullable|integer|min:0',
            'trade_in_condition' => 'nullable|string|max:40',
            'trade_in_allowance' => 'nullable|numeric|min:0',
            'trade_in_add_to_stock' => 'nullable|boolean',
            'finance_bank' => 'nullable|string|max:120',
            'finance_down_payment' => 'nullable|numeric|min:0',
            'finance_tenure_months' => 'nullable|integer|min:1|max:120',
            'finance_monthly_emi' => 'nullable|numeric|min:0',
            'finance_approval_ref' => 'nullable|string|max:80',
            'finance_status' => 'nullable|string|max:40',
            'notes' => 'nullable|string',
            'remarks' => 'nullable|string',
            'receipt_type' => 'nullable|string|max:40',
            'status' => 'nullable|string|max:30',
            'delivery_status' => 'nullable|string|max:40',
            'delivery_date' => 'nullable|date',
            'delivery_incharge' => 'nullable|string|max:100',
            'insurance_company' => 'nullable|string|max:100',
            'policy_number' => 'nullable|string|max:60',
            'policy_expiry_date' => 'nullable|date',
            'checklist' => 'nullable|array',
            'payment_history' => 'nullable|array',
        ]);

        if (empty($validated['notes']) && !empty($validated['remarks'])) {
            $validated['notes'] = $validated['remarks'];
        }

        try {
            $sale = $this->saleService->executeSale($validated);
            $extra = array_intersect_key($validated, array_flip([
                'receipt_type', 'status', 'delivery_status', 'delivery_date', 'delivery_incharge',
                'insurance_company', 'policy_number', 'policy_expiry_date', 'checklist', 'payment_history',
                'has_trade_in', 'trade_in_vehicle_details', 'trade_in_vin', 'trade_in_plate',
                'trade_in_mileage', 'trade_in_condition', 'trade_in_allowance',
                'finance_bank', 'finance_down_payment', 'finance_tenure_months',
                'finance_monthly_emi', 'finance_approval_ref', 'finance_status',
            ]));
            if (!empty($extra)) {
                $sale->update($extra);
            }

            return response()->json([
                'success' => true,
                'message' => "Sale finalized successfully under Invoice #{$sale->invoice_number}.",
                'data' => $sale
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 422);
        }
    }

    public function show(int $id): JsonResponse
    {
        $sale = Sale::with([
            'vehicle.expenses',
            'customer',
            'salesperson',
            'ourAccountLedger',
            'govVatLedger',
            'consignorSettlement'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $sale
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $sale = Sale::findOrFail($id);

        if ($request->has('notes') && !$request->has('remarks')) {
            $request->merge(['remarks' => $request->input('notes')]);
        }
        if ($request->has('payment_mode') && !$request->has('payment_method')) {
            $request->merge(['payment_method' => $request->input('payment_mode')]);
        }

        $validated = $request->validate([
            'sale_date' => 'sometimes|date',
            'salesperson_id' => 'nullable|integer',
            'sold_price' => 'sometimes|numeric|min:0.001',
            'taxable_amount' => 'nullable|numeric|min:0',
            'vat_amount' => 'nullable|numeric|min:0',
            'ownership_transfer_fee' => 'nullable|numeric|min:0',
            'total_amount' => 'nullable|numeric|min:0',
            'advance_received' => 'nullable|numeric|min:0',
            'balance_due' => 'nullable|numeric|min:0',
            'payment_method' => 'sometimes|string|max:50',
            'payment_status' => 'sometimes|string|max:40',
            'has_trade_in' => 'nullable|boolean',
            'trade_in_vehicle_details' => 'nullable|string|max:255',
            'trade_in_vin' => 'nullable|string|max:50',
            'trade_in_plate' => 'nullable|string|max:30',
            'trade_in_mileage' => 'nullable|integer|min:0',
            'trade_in_condition' => 'nullable|string|max:40',
            'trade_in_allowance' => 'nullable|numeric|min:0',
            'finance_bank' => 'nullable|string|max:120',
            'finance_down_payment' => 'nullable|numeric|min:0',
            'finance_tenure_months' => 'nullable|integer|min:1|max:120',
            'finance_monthly_emi' => 'nullable|numeric|min:0',
            'finance_approval_ref' => 'nullable|string|max:80',
            'finance_status' => 'nullable|string|max:40',
            'receipt_type' => 'nullable|string|max:40',
            'status' => 'nullable|string|max:30',
            'delivery_status' => 'nullable|string|max:40',
            'delivery_date' => 'nullable|date',
            'delivery_incharge' => 'nullable|string|max:100',
            'insurance_company' => 'nullable|string|max:100',
            'policy_number' => 'nullable|string|max:60',
            'policy_expiry_date' => 'nullable|date',
            'checklist' => 'nullable|array',
            'payment_history' => 'nullable|array',
            'remarks' => 'nullable|string',
        ]);

        $sale->update($validated);

        $isCancelled = strtolower((string) ($sale->status ?? '')) === 'cancelled'
            || strtolower((string) ($sale->payment_status ?? '')) === 'cancelled';

        if ($isCancelled) {
            DB::transaction(function () use ($sale) {
                OurAccountLedger::where('sale_id', $sale->id)->delete();
                GovVatLedger::where('sale_id', $sale->id)->delete();
                ConsignorSettlement::where('sale_id', $sale->id)->delete();
                if ($sale->vehicle) {
                    $sale->vehicle->update(['status' => 'available']);
                }
            });
        }

        return response()->json([
            'success' => true,
            'message' => $isCancelled
                ? "Sale #{$sale->invoice_number} cancelled and reversed across ledgers."
                : "Sale #{$sale->invoice_number} updated successfully.",
            'data' => $sale
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $sale = Sale::with('vehicle')->findOrFail($id);
        DB::transaction(function () use ($sale) {
            OurAccountLedger::where('sale_id', $sale->id)->delete();
            GovVatLedger::where('sale_id', $sale->id)->delete();
            ConsignorSettlement::where('sale_id', $sale->id)->delete();
            if ($sale->vehicle) {
                $sale->vehicle->update(['status' => 'available']);
            }
            $sale->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Sale record deleted successfully.'
        ]);
    }

    /**
     * Return printable thermal receipt data (80mm standard).
     */
    public function receipt(int $id): JsonResponse
    {
        $sale = Sale::with(['vehicle', 'customer', 'salesperson'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'receipt' => [
                'company_name' => 'SAHARA MOTORS W.L.L',
                'cr_number' => '99841-1',
                'vat_account_number' => '200012345600002',
                'address' => 'Building 1204, Road 2421, Block 324, Manama, Kingdom of Bahrain',
                'phone' => '+973 1700 0000',
                'invoice_number' => $sale->invoice_number,
                'sale_id' => $sale->sale_id,
                'sale_date' => Carbon::parse($sale->sale_date)->format('Y-m-d H:i'),
                'customer' => [
                    'name' => $sale->customer->full_name,
                    'cpr' => $sale->customer->cpr,
                    'phone' => $sale->customer->phone,
                ],
                'salesperson' => $sale->salesperson?->full_name ?? 'House Staff',
                'vehicle' => [
                    'item' => "{$sale->vehicle->make} {$sale->vehicle->model} ({$sale->vehicle->year})",
                    'vin' => $sale->vehicle->vin,
                    'registration_no' => $sale->vehicle->registration_no ?: 'Unregistered',
                    'color' => $sale->vehicle->color,
                ],
                'pricing' => [
                    'vehicle_price' => number_format((float)$sale->sold_price, 3) . ' BHD',
                    'transfer_fee' => number_format((float)$sale->ownership_transfer_fee, 3) . ' BHD',
                    'total_gross' => number_format((float)$sale->total_amount, 3) . ' BHD',
                    'vat_margin_note' => 'Supply under Bahrain NBR Article 46 Profit Margin Scheme (Tax included in selling price)',
                    'advance_paid' => number_format((float)$sale->advance_received, 3) . ' BHD',
                    'balance_due' => number_format((float)$sale->balance_due, 3) . ' BHD',
                    'payment_method' => $sale->payment_mode,
                    'payment_status' => $sale->payment_status,
                ],
                'footer_note' => 'Thank you for choosing Sahara Motors! Sold used vehicles are subject to inspection and Bahrain consumer protection terms.'
            ]
        ]);
    }
}
