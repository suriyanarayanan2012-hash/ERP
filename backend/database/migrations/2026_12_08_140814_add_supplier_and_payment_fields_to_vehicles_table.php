<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            if (!Schema::hasColumn('vehicles', 'supplier_name')) {
                $table->string('supplier_name')->nullable();
            }
            if (!Schema::hasColumn('vehicles', 'supplier_cr')) {
                $table->string('supplier_cr')->nullable();
            }
            if (!Schema::hasColumn('vehicles', 'type_of_cover')) {
                $table->string('type_of_cover')->nullable();
            }
            if (!Schema::hasColumn('vehicles', 'purchase_payment_status')) {
                $table->string('purchase_payment_status')->default('Paid');
            }
            if (!Schema::hasColumn('vehicles', 'purchase_paid_amount')) {
                $table->decimal('purchase_paid_amount', 12, 3)->default(0);
            }
            if (!Schema::hasColumn('vehicles', 'purchase_balance_due')) {
                $table->decimal('purchase_balance_due', 12, 3)->default(0);
            }
        });
    }

    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $cols = ['supplier_name', 'supplier_cr', 'type_of_cover', 'purchase_payment_status', 'purchase_paid_amount', 'purchase_balance_due'];
            foreach ($cols as $col) {
                if (Schema::hasColumn('vehicles', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
