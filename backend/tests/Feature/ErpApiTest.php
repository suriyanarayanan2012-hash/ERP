<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Staff;
use App\Models\Vehicle;
use Database\Seeders\ErpDatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ErpApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ErpDatabaseSeeder::class);
    }

    public function test_api_health_endpoint(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'ok',
                'currency' => 'BHD',
            ]);
    }

    public function test_staff_list_returns_cars_sold_and_commission(): void
    {
        $response = $this->getJson('/api/staff');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    '*' => [
                        'id',
                        'staff_code',
                        'full_name',
                        'basic_salary',
                        'cars_sold_count',
                        'current_month_commission',
                    ]
                ]
            ]);

        // Karthikeyan S (Staff-2001) has 12 cars sold and dynamic tiered commission
        $data = $response->json('data');
        $karthik = collect($data)->firstWhere('staff_code', 'STAFF-2001');
        $this->assertNotNull($karthik);
        $this->assertEquals(12, $karthik['cars_sold_count']);
        $this->assertEquals(285.000, $karthik['current_month_commission']);
    }

    public function test_accounting_dashboard_kpis_endpoint(): void
    {
        $response = $this->getJson('/api/accounting/kpis');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'realized_profit',
                    'statutory_vat_output',
                    'consignor_liabilities',
                    'petty_cash_balance',
                    'currency',
                ]
            ]);
    }

    public function test_payroll_endpoint_and_wps_sif_export(): void
    {
        $month = date('Y-m');
        $payrollResponse = $this->getJson("/api/payroll?month={$month}");

        $payrollResponse->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'month',
                'data',
                'summary' => [
                    'total_employees',
                    'total_basic',
                    'total_commission',
                    'total_net_payroll',
                ]
            ]);

        $sifResponse = $this->get("/api/payroll/export-wps-sif?month={$month}");
        $sifResponse->assertStatus(200);
        $this->assertStringContainsString('SCR,99841-1', $sifResponse->getContent());
        $this->assertStringContainsString('EDR,', $sifResponse->getContent());
    }

    public function test_vehicles_listing_and_filtering(): void
    {
        $response = $this->getJson('/api/vehicles');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data',
                'pagination' => [
                    'total',
                    'per_page',
                    'current_page',
                ]
            ]);
    }

    public function test_atomic_vehicle_sale_transaction(): void
    {
        $vehicle = Vehicle::where('status', 'available')->first();
        $this->assertNotNull($vehicle);

        $customer = Customer::first();
        $salesperson = Staff::first();

        $payload = [
            'vehicle_id' => $vehicle->id,
            'customer_id' => $customer->id,
            'salesperson_id' => $salesperson->id,
            'sale_date' => date('Y-m-d'),
            'sold_price' => $vehicle->target_selling_price,
            'payment_method' => 'Bank Transfer',
            'ownership_transfer_fee' => 15.000,
            'advance_received' => $vehicle->target_selling_price + 15.000,
        ];

        $response = $this->postJson('/api/sales', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
            ]);

        // Assert vehicle status updated to sold
        $this->assertDatabaseHas('vehicles', [
            'id' => $vehicle->id,
            'status' => 'sold',
        ]);

        // Assert dual accounting ledgers created
        $this->assertDatabaseHas('our_account_ledgers', [
            'gross_sold_price' => $vehicle->target_selling_price,
        ]);

        $this->assertDatabaseHas('gov_vat_ledgers', [
            'sold_price' => $vehicle->target_selling_price,
        ]);
    }
}
