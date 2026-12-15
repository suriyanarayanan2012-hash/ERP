<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('petty_cash_entries', function (Blueprint $table) {
            $table->id();
            $table->string('entry_id')->unique()->index(); // PC-892144
            $table->date('entry_date')->index();
            $table->string('type', 10); // in, out
            $table->decimal('amount', 12, 3);
            $table->string('purpose', 255);
            $table->string('person_name', 120)->nullable();
            $table->decimal('running_balance', 12, 3);
            $table->timestamps();
        });

        Schema::create('operating_overheads', function (Blueprint $table) {
            $table->id();
            $table->string('month', 7)->index(); // YYYY-MM
            $table->string('expense_name', 120);
            $table->decimal('budgeted_amount', 12, 3)->default(0.000);
            $table->decimal('actual_paid', 12, 3)->default(0.000);
            $table->string('status', 30)->default('Paid');
            $table->timestamps();
        });

        Schema::create('insurance_policies', function (Blueprint $table) {
            $table->id();
            $table->string('policy_number')->unique()->index();
            $table->foreignId('vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('insurance_company', 100); // SNIC, GIG, Solidarity, BKIC
            $table->string('insurance_type', 50)->default('Comprehensive');
            $table->decimal('premium_amount', 12, 3);
            $table->decimal('commission_earned', 12, 3)->default(0.000);
            $table->date('start_date');
            $table->date('expiry_date')->index();
            $table->string('status', 30)->default('Active');
            $table->timestamps();
        });

        Schema::create('advertisement_campaigns', function (Blueprint $table) {
            $table->id();
            $table->string('campaign_name', 120);
            $table->string('platform', 60); // Instagram, Bahrain Cars, OpenSooq, Google
            $table->decimal('budget', 12, 3)->default(0.000);
            $table->decimal('actual_spend', 12, 3)->default(0.000);
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->integer('leads_generated')->default(0);
            $table->string('status', 30)->default('Active');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('advertisement_campaigns');
        Schema::dropIfExists('insurance_policies');
        Schema::dropIfExists('operating_overheads');
        Schema::dropIfExists('petty_cash_entries');
    }
};
