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
        Schema::table('leads', function (Blueprint $table) {
            $table->string('lead_id', 50)->nullable()->unique()->after('id');
            $table->string('lead_type', 30)->default('buyer')->after('customer_id'); // buyer, seller
            $table->string('vehicle_to_sell', 150)->nullable()->after('interested_vehicle');
            $table->string('vehicle_plate_no', 30)->nullable()->after('vehicle_to_sell');
            $table->integer('vehicle_year')->nullable()->after('vehicle_plate_no');
            $table->integer('vehicle_mileage')->nullable()->after('vehicle_year');
            $table->decimal('expected_price', 12, 3)->nullable()->after('budget_limit');
            $table->date('followup_date')->nullable()->after('assigned_staff_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn([
                'lead_id',
                'lead_type',
                'vehicle_to_sell',
                'vehicle_plate_no',
                'vehicle_year',
                'vehicle_mileage',
                'expected_price',
                'followup_date',
            ]);
        });
    }
};
