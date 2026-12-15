<?php

namespace Database\Seeders;

use App\Models\ConsignorSettlement;
use App\Models\Customer;
use App\Models\GovVatLedger;
use App\Models\OperatingOverhead;
use App\Models\OurAccountLedger;
use App\Models\PettyCashEntry;
use App\Models\Sale;
use App\Models\Staff;
use App\Models\Vehicle;
use App\Models\VehicleExpense;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class ErpDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Staff Members
        $karthikeyan = Staff::create([
            'staff_code' => 'STAFF-2001',
            'full_name' => 'Karthikeyan S',
            'role' => 'Sales Manager',
            'cpr' => '850412345',
            'phone' => '+973 3912 3456',
            'email' => 'karthik@saharamotors.bh',
            'joining_date' => '2023-01-15',
            'basic_salary' => 520.000,
            'monthly_allowances' => 0.000,
            'sio_deduction' => 26.000,
            'commission_type' => 'tiered',
            'tier1_rate' => 20.000,
            'tier2_rate' => 25.000,
            'tier3_rate' => 30.000,
            'iban' => 'BH44NBB00000002001001',
            'bank_name' => 'National Bank of Bahrain',
            'is_active' => true,
        ]);

        $senthil = Staff::create([
            'staff_code' => 'STAFF-2002',
            'full_name' => 'Senthil Kumar',
            'role' => 'Senior Sales Executive',
            'cpr' => '880298765',
            'phone' => '+973 3698 7654',
            'email' => 'senthil@saharamotors.bh',
            'joining_date' => '2023-06-01',
            'basic_salary' => 400.000,
            'monthly_allowances' => 0.000,
            'sio_deduction' => 22.000,
            'commission_type' => 'tiered',
            'tier1_rate' => 20.000,
            'tier2_rate' => 25.000,
            'tier3_rate' => 30.000,
            'iban' => 'BH12BBK00000002002002',
            'bank_name' => 'Bank of Bahrain and Kuwait',
            'is_active' => true,
        ]);

        $priya = Staff::create([
            'staff_code' => 'STAFF-2003',
            'full_name' => 'Priya R',
            'role' => 'Sales Executive',
            'cpr' => '920511223',
            'phone' => '+973 3311 2233',
            'email' => 'priya@saharamotors.bh',
            'joining_date' => '2024-02-10',
            'basic_salary' => 320.000,
            'monthly_allowances' => 0.000,
            'sio_deduction' => 19.000,
            'commission_type' => 'tiered',
            'tier1_rate' => 20.000,
            'tier2_rate' => 25.000,
            'tier3_rate' => 30.000,
            'iban' => 'BH67BIS00000002003003',
            'bank_name' => 'Bahrain Islamic Bank',
            'is_active' => true,
        ]);

        $ahmed = Staff::create([
            'staff_code' => 'STAFF-2004',
            'full_name' => 'Ahmed Al-Doseri',
            'role' => 'Showroom Director',
            'cpr' => '780133445',
            'phone' => '+973 3900 1122',
            'email' => 'ahmed@saharamotors.bh',
            'joining_date' => '2021-04-01',
            'basic_salary' => 850.000,
            'monthly_allowances' => 150.000,
            'sio_deduction' => 42.500,
            'commission_type' => 'profit_based',
            'commission_value' => 3.00,
            'iban' => 'BH89AUB00000002004004',
            'bank_name' => 'Ahli United Bank',
            'is_active' => true,
        ]);

        // 2. Customers
        $c1 = Customer::create([
            'customer_code' => 'CUST-1001',
            'full_name' => 'Mohammed Al-Khalifa',
            'cpr' => '910412345',
            'phone' => '+973 3922 4466',
            'email' => 'm.khalifa@gmail.com',
            'nationality' => 'Bahraini',
            'address' => 'Villa 44, Riffa Views',
        ]);

        $c2 = Customer::create([
            'customer_code' => 'CUST-1002',
            'full_name' => 'Ali Salman',
            'cpr' => '870932145',
            'phone' => '+973 3655 8899',
            'email' => 'ali.salman@outlook.com',
            'nationality' => 'Bahraini',
            'address' => 'Building 12, Road 401, Saar',
        ]);

        $c3 = Customer::create([
            'customer_code' => 'CUST-1003',
            'full_name' => 'Gulf Logistics W.L.L',
            'cpr' => '88123-1',
            'phone' => '+973 1744 5566',
            'email' => 'fleet@gulflogistics.bh',
            'nationality' => 'Bahraini',
            'address' => 'Hidd Industrial Area',
        ]);

        $c4 = Customer::create([
            'customer_code' => 'CUST-1004',
            'full_name' => 'Rashid Buhamood',
            'cpr' => '830155432',
            'phone' => '+973 3344 7788',
            'email' => 'r.buhamood@yahoo.com',
            'nationality' => 'Bahraini',
            'address' => 'Muharraq, Road 1802',
        ]);

        $c5 = Customer::create([
            'customer_code' => 'CUST-1005',
            'full_name' => 'Tariq Al-Alawi',
            'cpr' => '890477654',
            'phone' => '+973 3977 1100',
            'email' => 'tariq.alawi@gmail.com',
            'nationality' => 'Bahraini',
            'address' => 'Tubli, Block 711',
        ]);

        // 3. Vehicles Available in Stock
        $carsData = [
            ['stock' => 'STK-101', 'vin' => 'JTJ1100000000001', 'make' => 'Toyota', 'model' => 'Land Cruiser 300 VXR', 'year' => 2023, 'price' => 31500.000, 'cost' => 29200.000, 'type' => 'own_inventory', 'status' => 'available', 'color' => 'White Pearl', 'plate' => '654321'],
            ['stock' => 'STK-102', 'vin' => 'JTJ1100000000002', 'make' => 'Lexus', 'model' => 'LX600 F-Sport', 'year' => 2024, 'price' => 45000.000, 'cost' => 42000.000, 'type' => 'own_inventory', 'status' => 'available', 'color' => 'Manganese Luster', 'plate' => '112233'],
            ['stock' => 'STK-103', 'vin' => 'WDB1100000000003', 'make' => 'Mercedes-Benz', 'model' => 'G63 AMG', 'year' => 2022, 'price' => 58000.000, 'cost' => 54500.000, 'type' => 'own_inventory', 'status' => 'available', 'color' => 'Obsidian Black', 'plate' => '999888'],
            ['stock' => 'STK-104', 'vin' => 'JN11100000000004', 'make' => 'Nissan', 'model' => 'Patrol V8 Platinum', 'year' => 2023, 'price' => 26800.000, 'cost' => 24800.000, 'type' => 'own_inventory', 'status' => 'available', 'color' => 'Silver Metallic', 'plate' => '445566'],
            ['stock' => 'STK-105', 'vin' => 'WP01100000000005', 'make' => 'Porsche', 'model' => 'Cayenne Coupe GTS', 'year' => 2023, 'price' => 39500.000, 'cost' => 37000.000, 'type' => 'own_inventory', 'status' => 'available', 'color' => 'Chalk Grey', 'plate' => '778899'],
            ['stock' => 'STK-201', 'vin' => 'WBA1100000000006', 'make' => 'BMW', 'model' => 'X5 xDrive40i M-Sport', 'year' => 2022, 'price' => 23500.000, 'cost' => 21000.000, 'type' => 'park_and_sale', 'status' => 'available', 'color' => 'Mineral White', 'plate' => '332211', 'owner' => 'Yousif Al-Mannai', 'cpr' => '840199887', 'phone' => '+973 3944 5566'],
            ['stock' => 'STK-202', 'vin' => 'SAL1100000000007', 'make' => 'Land Rover', 'model' => 'Defender 110 P400 X-Dynamic', 'year' => 2023, 'price' => 33000.000, 'cost' => 30500.000, 'type' => 'park_and_sale', 'status' => 'available', 'color' => 'Gondwana Stone', 'plate' => '556677', 'owner' => 'Ebrahim Janahi', 'cpr' => '790422119', 'phone' => '+973 3611 0022'],
        ];

        foreach ($carsData as $c) {
            Vehicle::create([
                'stock_no' => $c['stock'],
                'vin' => $c['vin'],
                'registration_no' => $c['plate'],
                'make' => $c['make'],
                'model' => $c['model'],
                'year' => $c['year'],
                'color' => $c['color'],
                'mileage' => 15000,
                'ownership_type' => $c['type'],
                'status' => $c['status'],
                'purchase_price' => $c['type'] === 'own_inventory' ? $c['cost'] : 0.000,
                'agreed_owner_reserve' => $c['type'] === 'park_and_sale' ? $c['cost'] : 0.000,
                'target_selling_price' => $c['price'],
                'total_expenses' => 0.000,
                'consignor_name' => $c['owner'] ?? null,
                'consignor_cpr' => $c['cpr'] ?? null,
                'consignor_phone' => $c['phone'] ?? null,
            ]);
        }

        // 4. Seed Vehicles SOLD by Karthikeyan (12 cars), Senthil (8 cars), Priya (1 car)
        // This guarantees Karthikeyan has 12 cars, Senthil 8 cars, Priya 1 car!
        $salesRoster = [
            ['staff' => $karthikeyan, 'count' => 12, 'basePrice' => 12500.000, 'baseCost' => 11800.000],
            ['staff' => $senthil, 'count' => 8, 'basePrice' => 9800.000, 'baseCost' => 9200.000],
            ['staff' => $priya, 'count' => 1, 'basePrice' => 7500.000, 'baseCost' => 7000.000],
        ];

        $invCounter = 1001;
        $customersPool = [$c1, $c2, $c3, $c4, $c5];

        foreach ($salesRoster as $roster) {
            $staff = $roster['staff'];
            for ($i = 1; $i <= $roster['count']; $i++) {
                $stockNo = "STK-SOLD-{$staff->staff_code}-{$i}";
                $vin = "VIN{$staff->staff_code}" . str_pad($i, 5, '0', STR_PAD_LEFT);
                $isConsign = ($i % 4 === 0);

                $soldPrice = $roster['basePrice'] + ($i * 150.000);
                $cost = $roster['baseCost'] + ($i * 100.000);
                $prepExpense = ($i % 2 === 0) ? 65.000 : 0.000;

                $v = Vehicle::create([
                    'stock_no' => $stockNo,
                    'vin' => $vin,
                    'registration_no' => (string) (200000 + $invCounter),
                    'make' => ($i % 3 === 0) ? 'Toyota' : (($i % 3 === 1) ? 'Hyundai' : 'Nissan'),
                    'model' => ($i % 3 === 0) ? 'Camry GLX' : (($i % 3 === 1) ? 'Tucson' : 'Altima 2.5'),
                    'year' => 2021 + ($i % 3),
                    'color' => 'White',
                    'mileage' => 35000 + ($i * 2000),
                    'ownership_type' => $isConsign ? 'park_and_sale' : 'own_inventory',
                    'status' => 'sold',
                    'purchase_price' => $isConsign ? 0.000 : $cost,
                    'agreed_owner_reserve' => $isConsign ? $cost : 0.000,
                    'target_selling_price' => $soldPrice,
                    'total_expenses' => $prepExpense,
                    'consignor_name' => $isConsign ? 'Hamad Al-Subaie' : null,
                    'consignor_cpr' => $isConsign ? '820499112' : null,
                    'consignor_phone' => $isConsign ? '+973 3922 8833' : null,
                ]);

                if ($prepExpense > 0) {
                    VehicleExpense::create([
                        'vehicle_id' => $v->id,
                        'expense_category' => 'Bodywork & Polishing',
                        'amount' => $prepExpense,
                        'vendor_name' => 'Al-Diyar Auto Polish',
                        'expense_date' => Carbon::now()->subDays($i + 1)->toDateString(),
                    ]);
                }

                $cust = $customersPool[$i % count($customersPool)];
                $saleId = "SALE-2026-{$invCounter}";
                $invNo = "INV-" . rand(100000, 999999);
                $invCounter++;

                $margin = $soldPrice - $cost;
                $taxable = ($margin > 0) ? round($margin / 1.10, 3) : 0.000;
                $vatOut = ($margin > 0) ? round($taxable * 0.10, 3) : 0.000;

                $sale = Sale::create([
                    'sale_id' => $saleId,
                    'invoice_number' => $invNo,
                    'sale_date' => Carbon::now()->subDays($i)->toDateString(),
                    'vehicle_id' => $v->id,
                    'customer_id' => $cust->id,
                    'salesperson_id' => $staff->id,
                    'sale_type' => $isConsign ? 'park_and_sale' : 'own_vehicle_sale',
                    'sold_price' => $soldPrice,
                    'taxable_amount' => $taxable,
                    'vat_rate' => 10.00,
                    'vat_amount' => $vatOut,
                    'ownership_transfer_fee' => 15.000,
                    'total_amount' => $soldPrice + 15.000,
                    'purchase_cost' => $isConsign ? 0.000 : $cost,
                    'agreed_owner_reserve' => $isConsign ? $cost : 0.000,
                    'vehicle_expenses' => $prepExpense,
                    'advance_received' => $soldPrice + 15.000,
                    'balance_due' => 0.000,
                    'payment_status' => 'Full Payment',
                    'payment_mode' => ($i % 2 === 0) ? 'Bank Transfer' : 'Cash',
                    'remarks' => "Vehicle sold by {$staff->full_name}",
                ]);

                // Dual Accounting: Our Account Ledger
                $netRealizedProfit = $soldPrice - $cost - $prepExpense;
                $profitInclVat = $netRealizedProfit + $vatOut;
                OurAccountLedger::create([
                    'entry_id' => 'OUR-' . $saleId,
                    'sale_id' => $sale->id,
                    'transaction_date' => $sale->sale_date,
                    'gross_sold_price' => $soldPrice,
                    'for_owner_or_cost' => $cost,
                    'expenses' => $prepExpense,
                    'transfer_fee' => 15.000,
                    'vat_amount' => $vatOut,
                    'net_profit' => $netRealizedProfit,
                    'net_profit_incl_vat' => $profitInclVat,
                ]);

                // Dual Accounting: Gov NBR VAT Ledger
                GovVatLedger::create([
                    'vat_id' => 'VAT-' . $saleId,
                    'sale_id' => $sale->id,
                    'transaction_date' => $sale->sale_date,
                    'sold_price' => $soldPrice,
                    'for_owner' => $cost,
                    'taxable_margin' => $taxable,
                    'vat_rate' => 10.00,
                    'vat_amount' => $vatOut,
                    'transfer_fee' => 15.000,
                    'addition_ex' => round(max(0, $soldPrice - $cost - $taxable), 3),
                    'profit_incl_vat' => $profitInclVat,
                    'nbr_filing_status' => 'Pending',
                ]);

                // Consignor Settlement if consignment
                if ($isConsign) {
                    $payable = max(0.000, $cost - $prepExpense);
                    ConsignorSettlement::create([
                        'settlement_id' => 'SETTLE-' . $saleId,
                        'sale_id' => $sale->id,
                        'consignor_name' => $v->consignor_name,
                        'consignor_cpr' => $v->consignor_cpr,
                        'consignor_phone' => $v->consignor_phone,
                        'agreed_reserve_price' => $cost,
                        'expenses_deducted' => $prepExpense,
                        'net_payable' => $payable,
                        'amount_paid' => 0.000,
                        'balance_due' => $payable,
                        'settlement_status' => 'Pending',
                    ]);
                }
            }
        }

        // 5. Petty Cash Log (Ending at exact running balance 0.842 BHD matching UI)
        $pettyLogs = [
            ['type' => 'in', 'amount' => 50.000, 'purpose' => 'Showroom Till Weekly Opening Imprest', 'person' => 'Karthikeyan S', 'bal' => 50.000],
            ['type' => 'out', 'amount' => 15.000, 'purpose' => 'Fuel for customer test drives (Land Cruiser & Patrol)', 'person' => 'Senthil Kumar', 'bal' => 35.000],
            ['type' => 'out', 'amount' => 18.500, 'purpose' => 'Traffic Directorate physical ownership transfer stamps', 'person' => 'Karthikeyan S', 'bal' => 16.500],
            ['type' => 'out', 'amount' => 8.250, 'purpose' => 'Showroom guest Arabic hospitality (Coffee & fresh dates)', 'person' => 'Priya R', 'bal' => 8.250],
            ['type' => 'out', 'amount' => 7.408, 'purpose' => 'A4 invoice paper rolls and thermal ribbon replacement', 'person' => 'Priya R', 'bal' => 0.842],
        ];

        foreach ($pettyLogs as $p) {
            PettyCashEntry::create([
                'entry_id' => 'PC-' . rand(100000, 999999),
                'entry_date' => Carbon::today()->toDateString(),
                'type' => $p['type'],
                'amount' => $p['amount'],
                'purpose' => $p['purpose'],
                'person_name' => $p['person'],
                'running_balance' => $p['bal'],
            ]);
        }

        // 6. Operating Overheads
        $overheads = [
            ['name' => 'Salmabad Main Showroom Lease', 'budget' => 2200.000, 'paid' => 2200.000],
            ['name' => 'Electricity & Water (EWA Bahrain)', 'budget' => 380.000, 'paid' => 345.500],
            ['name' => 'High Speed Fiber & Telecom (Batelco)', 'budget' => 95.000, 'paid' => 95.000],
            ['name' => 'Commercial Registration & Municipality Fees', 'budget' => 150.000, 'paid' => 150.000],
        ];

        foreach ($overheads as $o) {
            OperatingOverhead::create([
                'month' => date('Y-m'),
                'expense_name' => $o['name'],
                'budgeted_amount' => $o['budget'],
                'actual_paid' => $o['paid'],
                'status' => 'Paid',
            ]);
        }
    }
}
