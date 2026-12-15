<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('customer_code')->unique()->index();
            $table->string('full_name', 120)->index();
            $table->string('cpr', 15)->nullable()->unique()->index(); // Bahrain CPR
            $table->string('phone', 30)->index();
            $table->string('secondary_phone', 30)->nullable();
            $table->string('email', 100)->nullable();
            $table->string('nationality', 50)->default('Bahraini');
            $table->text('address')->nullable();
            $table->timestamps();
        });

        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('contact_name', 120);
            $table->string('contact_phone', 30);
            $table->string('interested_vehicle', 120)->nullable();
            $table->decimal('budget_limit', 12, 3)->nullable();
            $table->string('source', 50)->default('Showroom Walk-in');
            $table->string('status', 40)->default('new'); // new, contacted, test_drive, negotiation, won, lost
            $table->unsignedBigInteger('assigned_staff_id')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leads');
        Schema::dropIfExists('customers');
    }
};
