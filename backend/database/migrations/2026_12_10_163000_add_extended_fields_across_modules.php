<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Sales table extended fields
        Schema::table('sales', function (Blueprint $table) {
            if (!Schema::hasColumn('sales', 'receipt_type')) {
                $table->string('receipt_type', 40)->nullable()->after('payment_status');
            }
            if (!Schema::hasColumn('sales', 'status')) {
                $table->string('status', 30)->default('completed')->after('receipt_type');
            }
            if (!Schema::hasColumn('sales', 'delivery_status')) {
                $table->string('delivery_status', 40)->nullable()->after('status');
            }
            if (!Schema::hasColumn('sales', 'delivery_date')) {
                $table->date('delivery_date')->nullable()->after('delivery_status');
            }
            if (!Schema::hasColumn('sales', 'delivery_incharge')) {
                $table->string('delivery_incharge', 100)->nullable()->after('delivery_date');
            }
            if (!Schema::hasColumn('sales', 'insurance_company')) {
                $table->string('insurance_company', 100)->nullable()->after('delivery_incharge');
            }
            if (!Schema::hasColumn('sales', 'policy_number')) {
                $table->string('policy_number', 60)->nullable()->after('insurance_company');
            }
            if (!Schema::hasColumn('sales', 'policy_expiry_date')) {
                $table->date('policy_expiry_date')->nullable()->after('policy_number');
            }
            if (!Schema::hasColumn('sales', 'checklist')) {
                $table->json('checklist')->nullable()->after('policy_expiry_date');
            }
            if (!Schema::hasColumn('sales', 'payment_history')) {
                $table->json('payment_history')->nullable()->after('checklist');
            }
        });

        // 2. Insurance policies extended fields
        Schema::table('insurance_policies', function (Blueprint $table) {
            if (!Schema::hasColumn('insurance_policies', 'customer_name')) {
                $table->string('customer_name', 120)->nullable()->after('customer_id');
            }
            if (!Schema::hasColumn('insurance_policies', 'cpr_number')) {
                $table->string('cpr_number', 30)->nullable()->after('customer_name');
            }
            if (!Schema::hasColumn('insurance_policies', 'contact_number')) {
                $table->string('contact_number', 30)->nullable()->after('cpr_number');
            }
            if (!Schema::hasColumn('insurance_policies', 'email')) {
                $table->string('email', 100)->nullable()->after('contact_number');
            }
            if (!Schema::hasColumn('insurance_policies', 'make')) {
                $table->string('make', 60)->nullable()->after('email');
            }
            if (!Schema::hasColumn('insurance_policies', 'model')) {
                $table->string('model', 60)->nullable()->after('make');
            }
            if (!Schema::hasColumn('insurance_policies', 'year')) {
                $table->integer('year')->nullable()->after('model');
            }
            if (!Schema::hasColumn('insurance_policies', 'reg_number')) {
                $table->string('reg_number', 40)->nullable()->after('year');
            }
            if (!Schema::hasColumn('insurance_policies', 'chassis_number')) {
                $table->string('chassis_number', 50)->nullable()->after('reg_number');
            }
            if (!Schema::hasColumn('insurance_policies', 'engine_size')) {
                $table->string('engine_size', 30)->nullable()->after('chassis_number');
            }
            if (!Schema::hasColumn('insurance_policies', 'seat_capacity')) {
                $table->integer('seat_capacity')->nullable()->after('engine_size');
            }
            if (!Schema::hasColumn('insurance_policies', 'vehicle_value')) {
                $table->decimal('vehicle_value', 12, 3)->nullable()->after('seat_capacity');
            }
            if (!Schema::hasColumn('insurance_policies', 'net_amount')) {
                $table->decimal('net_amount', 12, 3)->nullable()->after('commission_earned');
            }
            if (!Schema::hasColumn('insurance_policies', 'notify_90')) {
                $table->boolean('notify_90')->default(true)->after('status');
            }
            if (!Schema::hasColumn('insurance_policies', 'notify_30')) {
                $table->boolean('notify_30')->default(true)->after('notify_90');
            }
            if (!Schema::hasColumn('insurance_policies', 'notify_10')) {
                $table->boolean('notify_10')->default(true)->after('notify_30');
            }
            if (!Schema::hasColumn('insurance_policies', 'policy_document_filename')) {
                $table->string('policy_document_filename', 255)->nullable()->after('notify_10');
            }
            if (!Schema::hasColumn('insurance_policies', 'policy_document_url')) {
                $table->string('policy_document_url', 500)->nullable()->after('policy_document_filename');
            }
        });

        // 3. Staff extended fields
        Schema::table('staff', function (Blueprint $table) {
            if (!Schema::hasColumn('staff', 'address')) {
                $table->string('address', 255)->nullable()->after('email');
            }
            if (!Schema::hasColumn('staff', 'nationality')) {
                $table->string('nationality', 50)->nullable()->after('address');
            }
            if (!Schema::hasColumn('staff', 'visa_number')) {
                $table->string('visa_number', 60)->nullable()->after('nationality');
            }
            if (!Schema::hasColumn('staff', 'salary_due_date')) {
                $table->string('salary_due_date', 20)->nullable()->after('joining_date');
            }
            if (!Schema::hasColumn('staff', 'status')) {
                $table->string('status', 30)->default('Active')->after('is_active');
            }
        });

        // 4. Advertisement campaigns extended fields & platform length fix
        Schema::table('advertisement_campaigns', function (Blueprint $table) {
            $table->string('platform', 255)->change();
            if (!Schema::hasColumn('advertisement_campaigns', 'ad_id')) {
                $table->string('ad_id', 50)->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'vehicle_stock_no')) {
                $table->string('vehicle_stock_no', 60)->nullable()->after('campaign_name');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 're_ad_date')) {
                $table->date('re_ad_date')->nullable()->after('end_date');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'responsible_person')) {
                $table->string('responsible_person', 120)->nullable()->after('re_ad_date');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'remarks')) {
                $table->text('remarks')->nullable()->after('status');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'views')) {
                $table->integer('views')->default(0)->after('leads_generated');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'inquiries')) {
                $table->integer('inquiries')->default(0)->after('views');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'calls')) {
                $table->integer('calls')->default(0)->after('inquiries');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'whatsapp_clicks')) {
                $table->integer('whatsapp_clicks')->default(0)->after('calls');
            }
            if (!Schema::hasColumn('advertisement_campaigns', 'sold_conversion')) {
                $table->integer('sold_conversion')->default(0)->after('whatsapp_clicks');
            }
        });

        // 5. Users extended fields
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'user_id')) {
                $table->string('user_id', 50)->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('users', 'staff_id')) {
                $table->string('staff_id', 60)->nullable()->after('username');
            }
            if (!Schema::hasColumn('users', 'created_by')) {
                $table->string('created_by', 100)->nullable()->after('maker_checker_enabled');
            }
            if (!Schema::hasColumn('users', 'last_login_at')) {
                $table->timestamp('last_login_at')->nullable()->after('created_by');
            }
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            foreach (['receipt_type', 'status', 'delivery_status', 'delivery_date', 'delivery_incharge', 'insurance_company', 'policy_number', 'policy_expiry_date', 'checklist', 'payment_history'] as $col) {
                if (Schema::hasColumn('sales', $col)) $table->dropColumn($col);
            }
        });
        Schema::table('insurance_policies', function (Blueprint $table) {
            foreach (['customer_name', 'cpr_number', 'contact_number', 'email', 'make', 'model', 'year', 'reg_number', 'chassis_number', 'engine_size', 'seat_capacity', 'vehicle_value', 'net_amount', 'notify_90', 'notify_30', 'notify_10', 'policy_document_filename', 'policy_document_url'] as $col) {
                if (Schema::hasColumn('insurance_policies', $col)) $table->dropColumn($col);
            }
        });
        Schema::table('staff', function (Blueprint $table) {
            foreach (['address', 'visa_number', 'salary_due_date', 'status'] as $col) {
                if (Schema::hasColumn('staff', $col)) $table->dropColumn($col);
            }
        });
        Schema::table('advertisement_campaigns', function (Blueprint $table) {
            foreach (['ad_id', 'vehicle_stock_no', 're_ad_date', 'responsible_person', 'remarks', 'views', 'inquiries', 'calls', 'whatsapp_clicks', 'sold_conversion'] as $col) {
                if (Schema::hasColumn('advertisement_campaigns', $col)) $table->dropColumn($col);
            }
        });
        Schema::table('users', function (Blueprint $table) {
            foreach (['user_id', 'staff_id', 'created_by', 'last_login_at'] as $col) {
                if (Schema::hasColumn('users', $col)) $table->dropColumn($col);
            }
        });
    }
};
