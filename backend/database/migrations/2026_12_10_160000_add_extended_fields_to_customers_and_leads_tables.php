<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            if (!Schema::hasColumn('customers', 'customer_type')) {
                $table->string('customer_type', 30)->default('Buyer')->after('nationality');
            }
            if (!Schema::hasColumn('customers', 'vat_registration_status')) {
                $table->string('vat_registration_status', 40)->default('Not Registered')->after('customer_type');
            }
            if (!Schema::hasColumn('customers', 'vat_number')) {
                $table->string('vat_number', 60)->nullable()->after('vat_registration_status');
            }
            if (!Schema::hasColumn('customers', 'address_type')) {
                $table->string('address_type', 30)->default('Flat')->after('address');
            }
            if (!Schema::hasColumn('customers', 'building_number')) {
                $table->string('building_number', 40)->nullable()->after('address_type');
            }
            if (!Schema::hasColumn('customers', 'road_number')) {
                $table->string('road_number', 40)->nullable()->after('building_number');
            }
            if (!Schema::hasColumn('customers', 'block_number')) {
                $table->string('block_number', 40)->nullable()->after('road_number');
            }
            if (!Schema::hasColumn('customers', 'area')) {
                $table->string('area', 100)->nullable()->after('block_number');
            }
            if (!Schema::hasColumn('customers', 'linked_vehicle_stock_no')) {
                $table->string('linked_vehicle_stock_no', 60)->nullable()->after('area');
            }
            if (!Schema::hasColumn('customers', 'notes')) {
                $table->text('notes')->nullable()->after('linked_vehicle_stock_no');
            }
            if (!Schema::hasColumn('customers', 'buyer_doc_filename')) {
                $table->string('buyer_doc_filename', 255)->nullable()->after('notes');
            }
            if (!Schema::hasColumn('customers', 'buyer_doc_url')) {
                $table->string('buyer_doc_url', 500)->nullable()->after('buyer_doc_filename');
            }
            if (!Schema::hasColumn('customers', 'seller_doc_filename')) {
                $table->string('seller_doc_filename', 255)->nullable()->after('buyer_doc_url');
            }
            if (!Schema::hasColumn('customers', 'seller_doc_url')) {
                $table->string('seller_doc_url', 500)->nullable()->after('seller_doc_filename');
            }
        });

        Schema::table('leads', function (Blueprint $table) {
            if (!Schema::hasColumn('leads', 'payment_preference')) {
                $table->string('payment_preference', 40)->nullable()->after('budget_limit');
            }
            if (!Schema::hasColumn('leads', 'linked_vehicle_stock_no')) {
                $table->string('linked_vehicle_stock_no', 60)->nullable()->after('payment_preference');
            }
            if (!Schema::hasColumn('leads', 'seller_arrangement')) {
                $table->string('seller_arrangement', 40)->nullable()->after('expected_price');
            }
            if (!Schema::hasColumn('leads', 'car_condition')) {
                $table->string('car_condition', 255)->nullable()->after('seller_arrangement');
            }
            if (!Schema::hasColumn('leads', 'linked_ad_id')) {
                $table->string('linked_ad_id', 60)->nullable()->after('source');
            }
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $cols = [
                'customer_type', 'vat_registration_status', 'vat_number',
                'address_type', 'building_number', 'road_number', 'block_number', 'area',
                'linked_vehicle_stock_no', 'notes',
                'buyer_doc_filename', 'buyer_doc_url', 'seller_doc_filename', 'seller_doc_url',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('customers', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('leads', function (Blueprint $table) {
            $cols = [
                'payment_preference', 'linked_vehicle_stock_no',
                'seller_arrangement', 'car_condition', 'linked_ad_id',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('leads', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
