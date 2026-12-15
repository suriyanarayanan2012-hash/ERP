<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('stock_no')->unique()->index();
            $table->string('vin', 17)->nullable()->unique()->index();
            $table->string('registration_no', 30)->nullable()->index();
            $table->string('make', 50);
            $table->string('model', 50);
            $table->integer('year');
            $table->string('color', 40)->nullable();
            $table->integer('mileage')->default(0);
            $table->string('ownership_type', 30)->default('own_inventory')->index(); // own_inventory, park_and_sale
            $table->string('status', 30)->default('available')->index(); // available, reserved, sold, returned
            
            // Financials (Bahrain BHD 3 decimal precision)
            $table->decimal('purchase_price', 12, 3)->default(0.000);
            $table->decimal('agreed_owner_reserve', 12, 3)->default(0.000);
            $table->decimal('target_selling_price', 12, 3)->default(0.000);
            $table->decimal('total_expenses', 12, 3)->default(0.000);
            
            // Consignor details if Park & Sale
            $table->string('consignor_name', 120)->nullable();
            $table->string('consignor_cpr', 15)->nullable();
            $table->string('consignor_phone', 30)->nullable();
            
            $table->date('passing_date')->nullable();
            $table->date('insurance_expiry_date')->nullable();
            $table->json('features')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('vehicle_expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
            $table->date('expense_date');
            $table->string('expense_category', 60); // Detailing, Mechanical, Bodywork, Traffic Passing
            $table->string('vendor_name', 100)->nullable();
            $table->string('invoice_ref', 50)->nullable();
            $table->decimal('amount', 12, 3);
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_expenses');
        Schema::dropIfExists('vehicles');
    }
};
