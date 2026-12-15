<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('staff', function (Blueprint $table) {
            if (!Schema::hasColumn('staff', 'address_type')) {
                $table->string('address_type', 30)->default('Flat')->after('address');
            }
            if (!Schema::hasColumn('staff', 'building_number')) {
                $table->string('building_number', 40)->nullable()->after('address_type');
            }
            if (!Schema::hasColumn('staff', 'road_number')) {
                $table->string('road_number', 40)->nullable()->after('building_number');
            }
            if (!Schema::hasColumn('staff', 'block_number')) {
                $table->string('block_number', 40)->nullable()->after('road_number');
            }
            if (!Schema::hasColumn('staff', 'area')) {
                $table->string('area', 100)->nullable()->after('block_number');
            }
        });
    }

    public function down(): void
    {
        Schema::table('staff', function (Blueprint $table) {
            foreach (['address_type', 'building_number', 'road_number', 'block_number', 'area'] as $col) {
                if (Schema::hasColumn('staff', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
