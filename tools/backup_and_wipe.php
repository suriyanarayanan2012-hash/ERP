<?php
/**
 * Sahara Motors ERP - Database Backup & Selective Clean Utility
 */

require __DIR__ . '/../backend/vendor/autoload.php';
$app = require_once __DIR__ . '/../backend/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

$action = $argv[1] ?? 'backup';

$backupDir = __DIR__ . '/../backend/database/backups';
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0777, true);
}

if ($action === 'backup' || $action === 'clean_keep_master' || $action === 'clean_all') {
    // 1. Take full snapshot
    $tables = DB::select('SHOW TABLES');
    $snapshot = [];
    foreach ($tables as $t) {
        $tbl = array_values((array)$t)[0];
        try {
            $snapshot[$tbl] = DB::table($tbl)->get()->toArray();
        } catch (Exception $e) {
            $snapshot[$tbl] = [];
        }
    }
    $backupFile = $backupDir . '/erp_backup_' . date('Ymd_His') . '.json';
    file_put_contents($backupFile, json_encode($snapshot, JSON_PRETTY_PRINT));
    echo "✓ Full database backup saved to: " . realpath($backupFile) . PHP_EOL;
}

if ($action === 'clean_keep_master') {
    echo "=== CLEANING DATABASE (KEEPING STAFF, VEHICLES, CUSTOMERS, ADMIN USER) ===" . PHP_EOL;
    DB::statement('SET FOREIGN_KEY_CHECKS=0;');

    $tablesToTruncate = [
        'leads',
        'sales',
        'salary_records',
        'approval_requests',
        'audit_logs',
        'advertisement_campaigns',
        'consignor_settlements',
        'gov_vat_ledgers',
        'insurance_policies',
        'operating_overheads',
        'our_account_ledgers',
        'petty_cash_entries',
        'vehicle_expenses'
    ];

    foreach ($tablesToTruncate as $tbl) {
        if (Schema::hasTable($tbl)) {
            DB::table($tbl)->truncate();
            echo " - Truncated: {$tbl}" . PHP_EOL;
        }
    }

    DB::statement('SET FOREIGN_KEY_CHECKS=1;');
    echo "✓ Clean complete! Staff, Vehicles, Customers, and Users were preserved." . PHP_EOL;
}

if ($action === 'clean_all') {
    echo "=== CLEANING ALL TABLES (TOTAL WIPE - PRESERVING ADMIN LOGIN USER ONLY) ===" . PHP_EOL;
    DB::statement('SET FOREIGN_KEY_CHECKS=0;');

    $tables = DB::select('SHOW TABLES');
    foreach ($tables as $t) {
        $tbl = array_values((array)$t)[0];
        if ($tbl === 'migrations' || $tbl === 'users') {
            continue;
        }
        try {
            DB::table($tbl)->truncate();
            echo " - Truncated: {$tbl}" . PHP_EOL;
        } catch (Exception $e) {
            echo " - Could not truncate: {$tbl} (" . $e->getMessage() . ")" . PHP_EOL;
        }
    }

    DB::statement('SET FOREIGN_KEY_CHECKS=1;');
    echo "✓ Total clean complete! (Only migrations and Admin User preserved)." . PHP_EOL;
}
