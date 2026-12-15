<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->string('sale_id')->unique()->index(); // e.g. SALE-2026-1042
            $table->string('invoice_number')->unique()->index(); // e.g. INV-892144
            $table->date('sale_date')->index();
            
            $table->foreignId('vehicle_id')->constrained('vehicles');
            $table->foreignId('customer_id')->constrained('customers');
            $table->foreignId('salesperson_id')->nullable()->constrained('staff')->nullOnDelete();
            
            $table->string('sale_type', 30)->index(); // own_vehicle_sale, park_and_sale
            
            // Core Monetary Breakdown
            $table->decimal('sold_price', 12, 3);
            $table->decimal('taxable_amount', 12, 3)->default(0.000); // Article 46 Margin base
            $table->decimal('vat_rate', 5, 2)->default(10.00); // 10%
            $table->decimal('vat_amount', 12, 3)->default(0.000);
            $table->decimal('ownership_transfer_fee', 12, 3)->default(0.000);
            $table->decimal('total_amount', 12, 3);
            
            // Cost Basis & Settlement Reserve
            $table->decimal('purchase_cost', 12, 3)->default(0.000);
            $table->decimal('agreed_owner_reserve', 12, 3)->default(0.000);
            $table->decimal('vehicle_expenses', 12, 3)->default(0.000);
            
            // Settlement & Cash Collection
            $table->decimal('advance_received', 12, 3)->default(0.000);
            $table->decimal('balance_due', 12, 3)->default(0.000);
            $table->string('payment_status', 30)->default('Full Payment'); // Full Payment, Partially Paid, Pending
            $table->string('payment_mode', 40)->default('BenefitPay');
            
            $table->text('remarks')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales');
    }
};
