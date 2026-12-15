<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Extend Users table for Sahara Motors Menu-First RBAC
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'username')) {
                $table->string('username', 60)->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('users', 'role')) {
                $table->string('role', 40)->default('sales_exec')->after('email');
            }
            if (!Schema::hasColumn('users', 'phone')) {
                $table->string('phone', 30)->nullable()->after('role');
            }
            if (!Schema::hasColumn('users', 'status')) {
                $table->string('status', 20)->default('active')->after('phone');
            }
            if (!Schema::hasColumn('users', 'permissions')) {
                $table->json('permissions')->nullable()->after('status');
            }
            if (!Schema::hasColumn('users', 'maker_checker_enabled')) {
                $table->boolean('maker_checker_enabled')->default(false)->after('permissions');
            }
        });

        // 2. Maker-Checker Approvals Queue
        if (!Schema::hasTable('approval_requests')) {
            Schema::create('approval_requests', function (Blueprint $table) {
                $table->id();
                $table->string('request_id', 60)->unique()->index();
                $table->string('action_type', 60)->index();
                $table->string('entity_type', 60)->index();
                $table->string('entity_id', 60)->nullable();
                $table->string('summary', 255);
                $table->json('payload')->nullable();
                $table->unsignedBigInteger('maker_id')->nullable();
                $table->string('maker_username', 60);
                $table->string('status', 30)->default('pending')->index();
                $table->unsignedBigInteger('reviewer_id')->nullable();
                $table->string('reviewer_username', 60)->nullable();
                $table->text('review_notes')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
            });
        }

        // 3. Immutable Audit Logs
        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->id();
                $table->string('event_id', 60)->unique()->index();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('username', 60)->index();
                $table->string('user_role', 40)->nullable();
                $table->string('module', 60)->index();
                $table->string('action', 60)->index();
                $table->string('record_ref', 100)->nullable();
                $table->json('details')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->string('status', 30)->default('SUCCESS');
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('approval_requests');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['username', 'role', 'phone', 'status', 'permissions', 'maker_checker_enabled']);
        });
    }
};
