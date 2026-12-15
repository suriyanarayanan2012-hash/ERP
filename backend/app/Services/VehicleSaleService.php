<?php

namespace App\Services;

use App\Models\ConsignorSettlement;
use App\Models\Customer;
use App\Models\GovVatLedger;
use App\Models\OurAccountLedger;
use App\Models\Sale;
use App\Models\Vehicle;
use App\Models\VehicleExpense;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Exception;

class VehicleSaleService
{
    /**
     * Process an atomic vehicle sale transaction.
     */
    public function executeSale(array $data): Sale
    {
        return DB::transaction(function () use ($data) {
            $vehicle = Vehicle::lockForUpdate()->findOrFail($data['vehicle_id']);

            if ($vehicle->status === 'sold') {
                throw new Exception("Vehicle {$vehicle->stock_no} ({$vehicle->make} {$vehicle->model}) is already marked as Sold.");
            }

            // Customer resolution
            $customerId = $data['customer_id'] ?? null;
            if (!$customerId && !empty($data['customer_name'])) {
                $customer = Customer::firstOrCreate(
                    ['cpr' => $data['customer_cpr'] ?? 'CPR-' . time()],
                    [
                        'customer_code' => 'CUST-' . rand(1000, 9999),
                        'full_name' => $data['customer_name'],
                        'phone' => $data['customer_phone'] ?? '',
                        'email' => $data['customer_email'] ?? null,
                        'nationality' => $data['customer_nationality'] ?? 'Bahraini',
                    ]
                );
                $customerId = $customer->id;
            }

            if (!$customerId) {
                throw new Exception("Customer is required to finalize vehicle sale.");
            }

            $customer = Customer::findOrFail($customerId);

            if ($vehicle->ownership_type === 'park_and_sale') {
                $sameCode = !empty($vehicle->linked_customer_id) && $vehicle->linked_customer_id === $customer->customer_code;
                $sameCpr = !empty($vehicle->consignor_cpr) && !empty($customer->cpr) && trim($vehicle->consignor_cpr) === trim($customer->cpr);
                $samePhone = !empty($vehicle->consignor_phone) && !empty($customer->phone) && preg_replace('/\D+/', '', $vehicle->consignor_phone) === preg_replace('/\D+/', '', $customer->phone);
                if ($sameCode || $sameCpr || $samePhone) {
                    throw new Exception('Buyer cannot be the same person as the Vehicle Owner / Consignor.');
                }
            }

            // Fetch expenses
            $totalExpenses = (float) VehicleExpense::where('vehicle_id', $vehicle->id)->sum('amount');

            $soldPrice = (float) ($data['sold_price'] ?? $vehicle->target_selling_price);
            $transferFee = (float) ($data['ownership_transfer_fee'] ?? 15.000);
            $advanceReceived = (float) ($data['advance_received'] ?? ($soldPrice + $transferFee));
            $totalAmount = $soldPrice + $transferFee;
            $balanceDue = max(0.000, $totalAmount - $advanceReceived);
            $paymentStatus = $balanceDue <= 0.000 ? 'Full Payment' : ($advanceReceived > 0 ? 'Partially Paid' : 'Pending');

            $isConsignment = ($vehicle->ownership_type === 'park_and_sale');
            $purchaseCost = (float) ($vehicle->purchase_price ?? 0.000);
            $agreedReserve = (float) ($vehicle->agreed_owner_reserve ?? $purchaseCost);
            $costBaseForTax = $isConsignment ? $agreedReserve : $purchaseCost;

            // Margin Scheme (Bahrain NBR Article 46)
            $grossProfitMargin = $soldPrice - $costBaseForTax;
            $taxableMargin = 0.000;
            $vatAmount = 0.000;
            $vatRate = 10.00;

            if ($grossProfitMargin > 0) {
                $taxableMargin = round($grossProfitMargin / 1.10, 3);
                $vatAmount = round($taxableMargin * 0.10, 3);
            }

            $uniqueIdSuffix = str_pad((Sale::max('id') ?? 0) + 1, 5, '0', STR_PAD_LEFT);
            $saleId = 'SALE-2026-' . $uniqueIdSuffix;
            $invoiceNumber = 'INV-' . rand(100000, 999999);

            // 1. Create Sale Record
            $sale = Sale::create([
                'sale_id' => $saleId,
                'invoice_number' => $invoiceNumber,
                'sale_date' => $data['sale_date'] ?? Carbon::today()->toDateString(),
                'vehicle_id' => $vehicle->id,
                'customer_id' => $customer->id,
                'salesperson_id' => $data['salesperson_id'] ?? null,
                'sale_type' => $isConsignment ? 'park_and_sale' : 'own_vehicle_sale',
                'sold_price' => $soldPrice,
                'taxable_amount' => $taxableMargin,
                'vat_rate' => $vatRate,
                'vat_amount' => $vatAmount,
                'ownership_transfer_fee' => $transferFee,
                'total_amount' => $totalAmount,
                'purchase_cost' => $isConsignment ? 0.000 : $purchaseCost,
                'agreed_owner_reserve' => $isConsignment ? $agreedReserve : 0.000,
                'vehicle_expenses' => $totalExpenses,
                'advance_received' => $advanceReceived,
                'balance_due' => $balanceDue,
                'payment_status' => $paymentStatus,
                'payment_mode' => $data['payment_method'] ?? 'Bank Transfer',
                'remarks' => $data['notes'] ?? null,
            ]);

            // 2. Mark Vehicle Sold
            $vehicle->update(['status' => 'sold']);

            // 3. Create Dual Accounting: Internal Ledger (Our Account P&L)
            $netProfit = $soldPrice - $costBaseForTax - $totalExpenses;
            $netProfitInclVat = $netProfit + $vatAmount;
            OurAccountLedger::create([
                'entry_id' => 'OUR-' . $saleId,
                'sale_id' => $sale->id,
                'transaction_date' => $sale->sale_date,
                'gross_sold_price' => $soldPrice,
                'for_owner_or_cost' => $costBaseForTax,
                'expenses' => $totalExpenses,
                'transfer_fee' => $transferFee,
                'vat_amount' => $vatAmount,
                'net_profit' => round($netProfit, 3),
                'net_profit_incl_vat' => round($netProfitInclVat, 3),
            ]);

            // 4. Create Dual Accounting: Statutory NBR VAT Ledger
            GovVatLedger::create([
                'vat_id' => 'VAT-' . $saleId,
                'sale_id' => $sale->id,
                'transaction_date' => $sale->sale_date,
                'sold_price' => $soldPrice,
                'for_owner' => $costBaseForTax,
                'taxable_margin' => $taxableMargin,
                'vat_rate' => $vatRate,
                'vat_amount' => $vatAmount,
                'transfer_fee' => $transferFee,
                'addition_ex' => round(max(0, $soldPrice - $costBaseForTax - $taxableMargin), 3),
                'profit_incl_vat' => round($netProfitInclVat, 3),
                'nbr_filing_status' => 'Pending',
            ]);

            // 5. Create Consignor Settlement if Park & Sale
            if ($isConsignment) {
                $netPayable = max(0.000, $agreedReserve - $totalExpenses);
                ConsignorSettlement::create([
                    'settlement_id' => 'SETTLE-' . $saleId,
                    'sale_id' => $sale->id,
                    'consignor_name' => $vehicle->consignor_name ?? 'Car Owner',
                    'consignor_cpr' => $vehicle->consignor_cpr,
                    'consignor_phone' => $vehicle->consignor_phone,
                    'agreed_reserve_price' => $agreedReserve,
                    'expenses_deducted' => $totalExpenses,
                    'net_payable' => $netPayable,
                    'amount_paid' => 0.000,
                    'balance_due' => $netPayable,
                    'settlement_status' => 'Pending',
                ]);
            }

            return $sale->load(['vehicle', 'customer', 'salesperson', 'ourAccountLedger', 'govVatLedger', 'consignorSettlement']);
        });
    }
}
