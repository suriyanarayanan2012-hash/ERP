<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (!Schema::hasColumn('vehicles', 'linked_customer_id')) {
                $table->string('linked_customer_id', 60)->nullable()->after('assigned_staff');
            }
            if (!Schema::hasColumn('vehicles', 'documents')) {
                $table->json('documents')->nullable()->after('features');
            }
            // Match VehicleController max:50 validation for chassis_no / vin
            $table->string('vin', 50)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $cols = [];
            if (Schema::hasColumn('vehicles', 'linked_customer_id')) {
                $cols[] = 'linked_customer_id';
            }
            if (Schema::hasColumn('vehicles', 'documents')) {
                $cols[] = 'documents';
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
            $table->string('vin', 17)->nullable()->change();
        });
    }
};
