<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff', function (Blueprint $table) {
            $table->id();
            $table->string('staff_code')->unique()->index(); // STAFF-2001
            $table->string('full_name', 120);
            $table->string('role', 60); // Sales Manager, Senior Sales Executive, Finance
            $table->string('cpr', 15)->nullable()->unique();
            $table->string('phone', 30)->nullable();
            $table->string('email', 100)->nullable();
            $table->date('joining_date')->nullable();
            $table->date('rp_expiry_date')->nullable(); // Residence Permit / Visa
            
            // Banking for Bahrain WPS
            $table->string('bank_name', 80)->default('National Bank of Bahrain');
            $table->string('iban', 34)->nullable(); // BHXX...
            
            // Fixed Compensation
            $table->decimal('basic_salary', 12, 3)->default(0.000);
            $table->decimal('monthly_allowances', 12, 3)->default(0.000);
            $table->decimal('sio_deduction', 12, 3)->default(0.000); // Bahrain Social Insurance
            
            // Commission Tier Configuration
            $table->string('commission_type', 30)->default('tiered'); // tiered, fixed, profit_based
            $table->decimal('commission_value', 12, 3)->default(0.000);
            $table->decimal('tier1_rate', 12, 3)->default(20.000); // 1-5 cars (20 BHD/car)
            $table->decimal('tier2_rate', 12, 3)->default(25.000); // 6-10 cars (25 BHD/car)
            $table->decimal('tier3_rate', 12, 3)->default(30.000); // 11+ cars (30 BHD/car)
            
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('salary_records', function (Blueprint $table) {
            $table->id();
            $table->string('salary_id')->unique()->index(); // SAL-2026-11-2001
            $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
            $table->string('payroll_month', 7); // Format: 'YYYY-MM'
            $table->integer('cars_sold_count')->default(0);
            
            // Financial Breakdown
            $table->decimal('basic_salary', 12, 3);
            $table->decimal('commission_earned', 12, 3)->default(0.000);
            $table->decimal('allowances', 12, 3)->default(0.000);
            $table->decimal('sio_deductions', 12, 3)->default(0.000);
            $table->decimal('other_deductions', 12, 3)->default(0.000);
            $table->decimal('net_salary', 12, 3);
            
            $table->boolean('is_paid')->default(false)->index();
            $table->date('payment_date')->nullable();
            $table->string('payment_method', 50)->default('WPS Bank Transfer');
            $table->string('voucher_number', 50)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_records');
        Schema::dropIfExists('staff');
    }
};
