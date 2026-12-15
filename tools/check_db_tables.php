<?php
require __DIR__ . '/../backend/vendor/autoload.php';
$app = require_once __DIR__ . '/../backend/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$tables = Illuminate\Support\Facades\DB::select('SHOW TABLES');
echo "=== MYSQL DATABASE (ERP) TABLES AND ROW COUNTS ===" . PHP_EOL;
foreach ($tables as $t) {
    $tbl = array_values((array)$t)[0];
    try {
        $cnt = Illuminate\Support\Facades\DB::table($tbl)->count();
        echo sprintf("%-30s : %d rows\n", $tbl, $cnt);
    } catch (Exception $e) {
        echo sprintf("%-30s : Error (%s)\n", $tbl, $e->getMessage());
    }
}

echo PHP_EOL . "--- PRESERVED USER RECORD ---" . PHP_EOL;
$user = Illuminate\Support\Facades\DB::table('users')->first();
if ($user) {
    echo "ID: " . $user->id . " | Username: " . $user->username . " | Name: " . $user->name . " | Role: " . $user->role . " | Email: " . $user->email . PHP_EOL;
} else {
    echo "No users in table." . PHP_EOL;
}
