<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class LeadSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Seeds genuine leads tied directly to Customer IDs with duplicate-secured Lead IDs.
     */
    public function run(): void
    {
        $today = Carbon::now();
        $day = $today->format('d');
        $month = $today->format('m');
        $year = $today->format('Y');
        $prefix = "LD-{$day}{$month}{$year}-";

        $staffKarthik = Staff::where('staff_code', 'STF-1001')->orWhere('staff_code', 'STAFF-2001')->first();
        $staffSenthil = Staff::where('staff_code', 'STF-1002')->orWhere('staff_code', 'STAFF-2002')->first();
        $staffAhmed = Staff::where('staff_code', 'STF-1003')->orWhere('staff_code', 'STAFF-2004')->first();
        $staffPriya = Staff::where('staff_code', 'STF-1004')->orWhere('staff_code', 'STAFF-2003')->first();

        $c1 = Customer::where('customer_code', 'CUST-1001')->first();
        $c2 = Customer::where('customer_code', 'CUST-1002')->first();
        $c3 = Customer::where('customer_code', 'CUST-1003')->first();
        $c4 = Customer::where('customer_code', 'CUST-1004')->first();
        $c5 = Customer::where('customer_code', 'CUST-1005')->first();
        $c6 = Customer::where('customer_code', 'CUST-1006')->first();
        $c7 = Customer::where('customer_code', 'CUST-1007')->first();
        $c8 = Customer::where('customer_code', 'CUST-1008')->first();

        $leads = [
            [
                'lead_id' => "{$prefix}1",
                'customer_id' => $c1?->id,
                'lead_type' => 'buyer',
                'contact_name' => $c1?->full_name ?? 'Mohammed Al-Khalifa',
                'contact_phone' => $c1?->phone ?? '+973 3922 4466',
                'interested_vehicle' => 'Toyota Land Cruiser 300 VXR 2024',
                'budget_limit' => 32000.000,
                'vehicle_to_sell' => null,
                'vehicle_plate_no' => null,
                'vehicle_year' => null,
                'vehicle_mileage' => null,
                'expected_price' => null,
                'source' => 'Walk-in',
                'status' => 'negotiation',
                'assigned_staff_id' => $staffKarthik?->id,
                'followup_date' => $today->copy()->addDays(2)->toDateString(),
                'notes' => 'Customer visited showroom, requesting Pearl White with beige interior.',
            ],
            [
                'lead_id' => "{$prefix}2",
                'customer_id' => $c2?->id,
                'lead_type' => 'buyer',
                'contact_name' => $c2?->full_name ?? 'Ali Salman Al-Doseri',
                'contact_phone' => $c2?->phone ?? '+973 3655 8899',
                'interested_vehicle' => 'Lexus LX600 F-Sport 2024',
                'budget_limit' => 45000.000,
                'vehicle_to_sell' => null,
                'vehicle_plate_no' => null,
                'vehicle_year' => null,
                'vehicle_mileage' => null,
                'expected_price' => null,
                'source' => 'WhatsApp',
                'status' => 'test_drive',
                'assigned_staff_id' => $staffSenthil?->id,
                'followup_date' => $today->copy()->addDay()->toDateString(),
                'notes' => 'Test drive scheduled for tomorrow afternoon.',
            ],
            [
                'lead_id' => "{$prefix}3",
                'customer_id' => $c3?->id,
                'lead_type' => 'buyer',
                'contact_name' => $c3?->full_name ?? 'Gulf Logistics & Transport W.L.L',
                'contact_phone' => $c3?->phone ?? '+973 1744 5566',
                'interested_vehicle' => 'Nissan Patrol V8 Platinum (Fleet)',
                'budget_limit' => 75000.000,
                'vehicle_to_sell' => null,
                'vehicle_plate_no' => null,
                'vehicle_year' => null,
                'vehicle_mileage' => null,
                'expected_price' => null,
                'source' => 'Phone Call',
                'status' => 'contacted',
                'assigned_staff_id' => $staffAhmed?->id,
                'followup_date' => $today->copy()->addDays(3)->toDateString(),
                'notes' => 'Commercial fleet acquisition inquiry for 3 executive SUVs.',
            ],
            [
                'lead_id' => "{$prefix}4",
                'customer_id' => $c4?->id,
                'lead_type' => 'seller',
                'contact_name' => $c4?->full_name ?? 'Rashid Buhamood',
                'contact_phone' => $c4?->phone ?? '+973 3344 7788',
                'interested_vehicle' => null,
                'budget_limit' => null,
                'vehicle_to_sell' => 'BMW X5 xDrive40i M-Sport',
                'vehicle_plate_no' => '332211',
                'vehicle_year' => 2022,
                'vehicle_mileage' => 32000,
                'expected_price' => 21000.000,
                'source' => 'Instagram',
                'status' => 'follow_up',
                'assigned_staff_id' => $staffPriya?->id,
                'followup_date' => $today->copy()->addDays(1)->toDateString(),
                'notes' => 'Client wants to consign vehicle under Sahara Motors Park & Sale scheme.',
            ],
            [
                'lead_id' => "{$prefix}5",
                'customer_id' => $c5?->id,
                'lead_type' => 'buyer',
                'contact_name' => $c5?->full_name ?? 'Tariq Al-Alawi',
                'contact_phone' => $c5?->phone ?? '+973 3977 1100',
                'interested_vehicle' => 'Porsche Cayenne Coupe GTS',
                'budget_limit' => 39500.000,
                'vehicle_to_sell' => null,
                'vehicle_plate_no' => null,
                'vehicle_year' => null,
                'vehicle_mileage' => null,
                'expected_price' => null,
                'source' => 'Website',
                'status' => 'new',
                'assigned_staff_id' => $staffKarthik?->id,
                'followup_date' => $today->copy()->addDays(4)->toDateString(),
                'notes' => 'Online portal inquiry submitted with loan financing interest.',
            ],
            [
                'lead_id' => "{$prefix}6",
                'customer_id' => $c6?->id,
                'lead_type' => 'seller',
                'contact_name' => $c6?->full_name ?? 'Fatima Al-Zayani',
                'contact_phone' => $c6?->phone ?? '+973 3811 2233',
                'interested_vehicle' => null,
                'budget_limit' => null,
                'vehicle_to_sell' => 'Land Rover Defender 110 P400',
                'vehicle_plate_no' => '556677',
                'vehicle_year' => 2023,
                'vehicle_mileage' => 19800,
                'expected_price' => 30500.000,
                'source' => 'Reference',
                'status' => 'negotiation',
                'assigned_staff_id' => $staffSenthil?->id,
                'followup_date' => $today->copy()->addDays(2)->toDateString(),
                'notes' => 'Brought car for showroom appraisal, Euro Motors warranty valid.',
            ],
            [
                'lead_id' => "{$prefix}7",
                'customer_id' => $c7?->id,
                'lead_type' => 'buyer',
                'contact_name' => $c7?->full_name ?? 'Hassan Ebrahim Al-Majed',
                'contact_phone' => $c7?->phone ?? '+973 3966 3322',
                'interested_vehicle' => 'Audi RSQ8 Quattro',
                'budget_limit' => 41000.000,
                'vehicle_to_sell' => null,
                'vehicle_plate_no' => null,
                'vehicle_year' => null,
                'vehicle_mileage' => null,
                'expected_price' => null,
                'source' => 'Dubizzle',
                'status' => 'new',
                'assigned_staff_id' => $staffPriya?->id,
                'followup_date' => $today->copy()->addDays(2)->toDateString(),
                'notes' => 'Dubizzle buyer lead, interested in immediate cash purchase.',
            ],
            [
                'lead_id' => "{$prefix}8",
                'customer_id' => $c8?->id,
                'lead_type' => 'seller',
                'contact_name' => $c8?->full_name ?? 'Ahmed Mansoor Al-Aali',
                'contact_phone' => $c8?->phone ?? '+973 3322 9988',
                'interested_vehicle' => null,
                'budget_limit' => null,
                'vehicle_to_sell' => 'Range Rover Autobiography',
                'vehicle_plate_no' => '665544',
                'vehicle_year' => 2023,
                'vehicle_mileage' => 11500,
                'expected_price' => 48500.000,
                'source' => 'Walk-in',
                'status' => 'converted',
                'assigned_staff_id' => $staffAhmed?->id,
                'followup_date' => $today->toDateString(),
                'notes' => 'Agreement signed, vehicle inspected and parked in showroom floor.',
            ],
        ];

        foreach ($leads as $l) {
            Lead::updateOrCreate(
                ['lead_id' => $l['lead_id']],
                $l
            );
        }
    }
}
