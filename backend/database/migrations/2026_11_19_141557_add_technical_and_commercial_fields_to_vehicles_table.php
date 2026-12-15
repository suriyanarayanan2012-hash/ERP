<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (!Schema::hasColumn('vehicles', 'engine_no')) {
                $table->string('engine_no', 60)->nullable()->after('vin');
            }
            if (!Schema::hasColumn('vehicles', 'engine_size')) {
                $table->string('engine_size', 30)->nullable()->after('engine_no');
            }
            if (!Schema::hasColumn('vehicles', 'variant')) {
                $table->string('variant', 60)->nullable()->after('model');
            }
            if (!Schema::hasColumn('vehicles', 'fuel_type')) {
                $table->string('fuel_type', 30)->nullable()->after('color');
            }
            if (!Schema::hasColumn('vehicles', 'transmission')) {
                $table->string('transmission', 30)->nullable()->after('fuel_type');
            }
            if (!Schema::hasColumn('vehicles', 'classification')) {
                $table->string('classification', 20)->default('used')->after('transmission');
            }
            if (!Schema::hasColumn('vehicles', 'purchase_date')) {
                $table->date('purchase_date')->nullable()->after('classification');
            }
            if (!Schema::hasColumn('vehicles', 'vat_percentage')) {
                $table->decimal('vat_percentage', 5, 2)->default(0.00)->after('purchase_price');
            }
            if (!Schema::hasColumn('vehicles', 'vat_amount')) {
                $table->decimal('vat_amount', 12, 3)->default(0.000)->after('vat_percentage');
            }
            if (!Schema::hasColumn('vehicles', 'location')) {
                $table->string('location', 100)->nullable()->after('total_expenses');
            }
            if (!Schema::hasColumn('vehicles', 'assigned_staff')) {
                $table->string('assigned_staff', 100)->nullable()->after('location');
            }
            if (!Schema::hasColumn('vehicles', 'insurance_provider')) {
                $table->string('insurance_provider', 100)->nullable()->after('insurance_expiry_date');
            }
            if (!Schema::hasColumn('vehicles', 'insurance_status')) {
                $table->string('insurance_status', 30)->nullable()->after('insurance_provider');
            }
            if (!Schema::hasColumn('vehicles', 'commission_agreement')) {
                $table->string('commission_agreement', 60)->nullable()->after('consignor_phone');
            }
            if (!Schema::hasColumn('vehicles', 'commission_type')) {
                $table->string('commission_type', 20)->nullable()->after('commission_agreement');
            }
            if (!Schema::hasColumn('vehicles', 'commission_value')) {
                $table->decimal('commission_value', 12, 3)->default(0.000)->after('commission_type');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropColumn([
                'engine_no',
                'engine_size',
                'variant',
                'fuel_type',
                'transmission',
                'classification',
                'purchase_date',
                'vat_percentage',
                'vat_amount',
                'location',
                'assigned_staff',
                'insurance_provider',
                'insurance_status',
                'commission_agreement',
                'commission_type',
                'commission_value',
            ]);
        });
    }
};
