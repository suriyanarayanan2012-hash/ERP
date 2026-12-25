<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (!Schema::hasColumn('vehicles', 'entry_date')) {
                $table->date('entry_date')->nullable()->after('purchase_date');
            }
            if (!Schema::hasColumn('vehicles', 'passing_expiry_date')) {
                $table->date('passing_expiry_date')->nullable()->after('passing_date');
            }
            if (!Schema::hasColumn('vehicles', 'condition_grade')) {
                $table->string('condition_grade', 40)->nullable()->after('classification');
            }
            if (!Schema::hasColumn('vehicles', 'keys_count')) {
                $table->unsignedTinyInteger('keys_count')->nullable()->default(2)->after('condition_grade');
            }
            if (!Schema::hasColumn('vehicles', 'min_selling_price')) {
                $table->decimal('min_selling_price', 12, 3)->nullable()->after('target_selling_price');
            }
            if (!Schema::hasColumn('vehicles', 'consignment_terms')) {
                $table->text('consignment_terms')->nullable()->after('commission_agreement');
            }
        });

        Schema::table('sales', function (Blueprint $table) {
            if (!Schema::hasColumn('sales', 'has_trade_in')) {
                $table->boolean('has_trade_in')->default(false)->after('ownership_transfer_fee');
            }
            if (!Schema::hasColumn('sales', 'trade_in_vehicle_details')) {
                $table->string('trade_in_vehicle_details', 255)->nullable()->after('has_trade_in');
            }
            if (!Schema::hasColumn('sales', 'trade_in_vin')) {
                $table->string('trade_in_vin', 50)->nullable()->after('trade_in_vehicle_details');
            }
            if (!Schema::hasColumn('sales', 'trade_in_plate')) {
                $table->string('trade_in_plate', 30)->nullable()->after('trade_in_vin');
            }
            if (!Schema::hasColumn('sales', 'trade_in_mileage')) {
                $table->integer('trade_in_mileage')->nullable()->after('trade_in_plate');
            }
            if (!Schema::hasColumn('sales', 'trade_in_condition')) {
                $table->string('trade_in_condition', 40)->nullable()->after('trade_in_mileage');
            }
            if (!Schema::hasColumn('sales', 'trade_in_allowance')) {
                $table->decimal('trade_in_allowance', 12, 3)->default(0)->after('trade_in_condition');
            }
            if (!Schema::hasColumn('sales', 'trade_in_vehicle_id')) {
                $table->unsignedBigInteger('trade_in_vehicle_id')->nullable()->after('trade_in_allowance');
            }
            if (!Schema::hasColumn('sales', 'finance_bank')) {
                $table->string('finance_bank', 120)->nullable()->after('payment_mode');
            }
            if (!Schema::hasColumn('sales', 'finance_down_payment')) {
                $table->decimal('finance_down_payment', 12, 3)->default(0)->after('finance_bank');
            }
            if (!Schema::hasColumn('sales', 'finance_tenure_months')) {
                $table->unsignedSmallInteger('finance_tenure_months')->nullable()->after('finance_down_payment');
            }
            if (!Schema::hasColumn('sales', 'finance_monthly_emi')) {
                $table->decimal('finance_monthly_emi', 12, 3)->default(0)->after('finance_tenure_months');
            }
            if (!Schema::hasColumn('sales', 'finance_approval_ref')) {
                $table->string('finance_approval_ref', 80)->nullable()->after('finance_monthly_emi');
            }
            if (!Schema::hasColumn('sales', 'finance_status')) {
                $table->string('finance_status', 40)->nullable()->after('finance_approval_ref');
            }
        });

        Schema::table('insurance_policies', function (Blueprint $table) {
            if (!Schema::hasColumn('insurance_policies', 'passing_expiry_date')) {
                $table->date('passing_expiry_date')->nullable()->after('expiry_date');
            }
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('vehicles', 'entry_date') ? 'entry_date' : null,
                Schema::hasColumn('vehicles', 'passing_expiry_date') ? 'passing_expiry_date' : null,
                Schema::hasColumn('vehicles', 'condition_grade') ? 'condition_grade' : null,
                Schema::hasColumn('vehicles', 'keys_count') ? 'keys_count' : null,
                Schema::hasColumn('vehicles', 'min_selling_price') ? 'min_selling_price' : null,
                Schema::hasColumn('vehicles', 'consignment_terms') ? 'consignment_terms' : null,
            ]);
            if ($cols) $table->dropColumn($cols);
        });

        Schema::table('sales', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('sales', 'has_trade_in') ? 'has_trade_in' : null,
                Schema::hasColumn('sales', 'trade_in_vehicle_details') ? 'trade_in_vehicle_details' : null,
                Schema::hasColumn('sales', 'trade_in_vin') ? 'trade_in_vin' : null,
                Schema::hasColumn('sales', 'trade_in_plate') ? 'trade_in_plate' : null,
                Schema::hasColumn('sales', 'trade_in_mileage') ? 'trade_in_mileage' : null,
                Schema::hasColumn('sales', 'trade_in_condition') ? 'trade_in_condition' : null,
                Schema::hasColumn('sales', 'trade_in_allowance') ? 'trade_in_allowance' : null,
                Schema::hasColumn('sales', 'trade_in_vehicle_id') ? 'trade_in_vehicle_id' : null,
                Schema::hasColumn('sales', 'finance_bank') ? 'finance_bank' : null,
                Schema::hasColumn('sales', 'finance_down_payment') ? 'finance_down_payment' : null,
                Schema::hasColumn('sales', 'finance_tenure_months') ? 'finance_tenure_months' : null,
                Schema::hasColumn('sales', 'finance_monthly_emi') ? 'finance_monthly_emi' : null,
                Schema::hasColumn('sales', 'finance_approval_ref') ? 'finance_approval_ref' : null,
                Schema::hasColumn('sales', 'finance_status') ? 'finance_status' : null,
            ]);
            if ($cols) $table->dropColumn($cols);
        });

        Schema::table('insurance_policies', function (Blueprint $table) {
            if (Schema::hasColumn('insurance_policies', 'passing_expiry_date')) {
                $table->dropColumn('passing_expiry_date');
            }
        });
    }
};
