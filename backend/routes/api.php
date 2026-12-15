<?php

use App\Http\Controllers\Api\AccountingController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdvertisementController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\InsuranceController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\VehicleController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'app' => 'Sahara Motors ERP API',
        'version' => '1.0.0',
        'currency' => 'BHD',
        'timestamp' => now()->toIso8601String(),
    ]);
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Vehicle Management
Route::prefix('vehicles')->group(function () {
    Route::get('/next-id', [VehicleController::class, 'nextVehicleId']);
    Route::get('/', [VehicleController::class, 'index']);
    Route::post('/', [VehicleController::class, 'store']);
    Route::get('/{id}', [VehicleController::class, 'show']);
    Route::put('/{id}', [VehicleController::class, 'update']);
    Route::delete('/{id}', [VehicleController::class, 'destroy']);
    Route::post('/{id}/expenses', [VehicleController::class, 'addExpense']);
});

// Sales & Delivery (Atomic DB Transactions)
Route::prefix('sales')->group(function () {
    Route::get('/', [SaleController::class, 'index']);
    Route::post('/', [SaleController::class, 'store']);
    Route::get('/{id}', [SaleController::class, 'show']);
    Route::put('/{id}', [SaleController::class, 'update']);
    Route::delete('/{id}', [SaleController::class, 'destroy']);
    Route::get('/{id}/receipt', [SaleController::class, 'receipt']);
});

// Dual Accounting Hub (Internal P&L + NBR VAT + Consignments + Petty Cash)
Route::prefix('accounting')->group(function () {
    Route::get('/kpis', [AccountingController::class, 'dashboardKpis']);
    Route::get('/our-account', [AccountingController::class, 'ourAccountLedger']);
    Route::get('/gov-vat', [AccountingController::class, 'govVatLedger']);
    Route::get('/consignor-settlements', [AccountingController::class, 'consignorSettlements']);
    Route::post('/consignor-settlements/{id}/settle', [AccountingController::class, 'settleConsignor']);
    Route::get('/petty-cash', [AccountingController::class, 'pettyCashList']);
    Route::post('/petty-cash', [AccountingController::class, 'recordPettyCash']);
    Route::get('/overheads', [AccountingController::class, 'overheadsList']);
    Route::post('/overheads', [AccountingController::class, 'recordOverhead']);
});

// Admin, Menu-First RBAC, Maker-Checker Approvals & Audit Trail
Route::prefix('admin')->group(function () {
    Route::post('/login', [AdminController::class, 'login']);
    Route::get('/users', [AdminController::class, 'users']);
    Route::post('/users', [AdminController::class, 'storeUser']);
    Route::put('/users/{id}', [AdminController::class, 'updateUser']);
    Route::delete('/users/{id}', [AdminController::class, 'destroyUser']);

    Route::get('/approvals', [AdminController::class, 'approvals']);
    Route::post('/approvals', [AdminController::class, 'storeApproval']);
    Route::post('/approvals/{id}/review', [AdminController::class, 'reviewApproval']);

    Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
    Route::post('/audit-logs', [AdminController::class, 'storeAuditLog']);
});

// Insurance Policies
Route::prefix('insurance')->group(function () {
    Route::get('/', [InsuranceController::class, 'index']);
    Route::post('/', [InsuranceController::class, 'store']);
    Route::get('/{id}', [InsuranceController::class, 'show']);
    Route::put('/{id}', [InsuranceController::class, 'update']);
    Route::delete('/{id}', [InsuranceController::class, 'destroy']);
});

// Advertisement & Marketing Campaigns
Route::prefix('advertisements')->group(function () {
    Route::get('/', [AdvertisementController::class, 'index']);
    Route::post('/', [AdvertisementController::class, 'store']);
    Route::put('/{id}', [AdvertisementController::class, 'update']);
    Route::delete('/{id}', [AdvertisementController::class, 'destroy']);
});

// Staff & Commission Calculation
Route::prefix('staff')->group(function () {
    Route::get('/', [StaffController::class, 'index']);
    Route::get('/next-id', [StaffController::class, 'nextStaffId']);
    Route::post('/', [StaffController::class, 'store']);
    Route::get('/{id}', [StaffController::class, 'show']);
    Route::put('/{id}', [StaffController::class, 'update']);
    Route::delete('/{id}', [StaffController::class, 'destroy']);
    Route::get('/{id}/commission-preview', [StaffController::class, 'commissionPreview']);
});

// Payroll & Bahrain CBB WPS SIF Export
Route::prefix('payroll')->group(function () {
    Route::get('/', [PayrollController::class, 'index']);
    Route::post('/generate', [PayrollController::class, 'generate']);
    Route::post('/{id}/disburse', [PayrollController::class, 'disburse']);
    Route::post('/disburse-batch', [PayrollController::class, 'disburseBatch']);
    Route::get('/export-wps-sif', [PayrollController::class, 'exportWpsSif']);
});

// Customer & CRM
Route::prefix('customers')->group(function () {
    Route::get('/', [CustomerController::class, 'index']);
    Route::post('/', [CustomerController::class, 'store']);
    Route::get('/{id}', [CustomerController::class, 'show']);
    Route::put('/{id}', [CustomerController::class, 'update']);
    Route::delete('/{id}', [CustomerController::class, 'destroy']);
});

Route::prefix('crm')->group(function () {
    Route::get('/leads/next-id', [CustomerController::class, 'nextLeadId']);
    Route::get('/leads', [CustomerController::class, 'leads']);
    Route::post('/leads', [CustomerController::class, 'storeLead']);
    Route::put('/leads/{id}', [CustomerController::class, 'updateLead']);
    Route::delete('/leads/{id}', [CustomerController::class, 'deleteLead']);
});

Route::get('/leads', [CustomerController::class, 'leads']);
Route::get('/leads/next-id', [CustomerController::class, 'nextLeadId']);

// Universal Server File Upload (stores in storage/app/public/uploads and returns public URL)
Route::post('/upload', function (\Illuminate\Http\Request $request) {
    $request->validate([
        'file' => 'required|file|max:30720|mimes:pdf,jpg,jpeg,png,webp,mp4,mov',
        'folder' => 'nullable|string|max:60'
    ]);
    $folder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $request->input('folder', 'general')) ?: 'general';
    $path = $request->file('file')->store("uploads/{$folder}", 'public');
    return response()->json([
        'success' => true,
        'url' => asset('storage/' . $path),
        'path' => $path,
        'name' => $request->file('file')->getClientOriginalName(),
        'size' => $request->file('file')->getSize(),
    ]);
});
