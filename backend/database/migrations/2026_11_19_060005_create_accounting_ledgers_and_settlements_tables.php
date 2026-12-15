<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Internal Management P&L Ledger (Our Account)
        Schema::create('our_account_ledgers', function (Blueprint $table) {
            $table->id();
            $table->string('entry_id')->unique()->index(); // OUR-SALE-2026-1042
            $table->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->date('transaction_date');
            $table->decimal('gross_sold_price', 12, 3);
            $table->decimal('for_owner_or_cost', 12, 3);
            $table->decimal('expenses', 12, 3);
            $table->decimal('transfer_fee', 12, 3);
            $table->decimal('vat_amount', 12, 3);
            $table->decimal('net_profit', 12, 3);
            $table->decimal('net_profit_incl_vat', 12, 3);
            $table->timestamps();
        });

        // 2. Statutory NBR Government VAT Ledger (Margin Scheme Article 46)
        Schema::create('gov_vat_ledgers', function (Blueprint $table) {
            $table->id();
            $table->string('vat_id')->unique()->index(); // VAT-SALE-2026-1042
            $table->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->date('transaction_date');
            $table->decimal('sold_price', 12, 3);
            $table->decimal('for_owner', 12, 3);
            $table->decimal('taxable_margin', 12, 3);
            $table->decimal('vat_rate', 5, 2)->default(10.00);
            $table->decimal('vat_amount', 12, 3);
            $table->decimal('transfer_fee', 12, 3);
            $table->decimal('addition_ex', 12, 3); // Sold - For Owner - Taxable
            $table->decimal('profit_incl_vat', 12, 3);
            $table->string('nbr_filing_status', 30)->default('Pending'); // Pending, Filed, Audit Approved
            $table->timestamps();
        });

        // 3. Consignor Owner Settlements (Park & Sale Payables)
        Schema::create('consignor_settlements', function (Blueprint $table) {
            $table->id();
            $table->string('settlement_id')->unique()->index(); // SETTLE-SALE-2026-1042
            $table->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->string('consignor_name', 120);
            $table->string('consignor_cpr', 15)->nullable();
            $table->string('consignor_phone', 30)->nullable();
            $table->decimal('agreed_reserve_price', 12, 3);
            $table->decimal('expenses_deducted', 12, 3)->default(0.000);
            $table->decimal('net_payable', 12, 3);
            $table->decimal('amount_paid', 12, 3)->default(0.000);
            $table->decimal('balance_due', 12, 3);
            $table->string('settlement_status', 30)->default('Pending'); // Pending, Partially Paid, Settled
            $table->date('settled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consignor_settlements');
        Schema::dropIfExists('gov_vat_ledgers');
        Schema::dropIfExists('our_account_ledgers');
    }
};
