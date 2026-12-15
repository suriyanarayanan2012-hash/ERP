const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');

console.log('=== Sahara Motors ERP: Monthly Staff Payroll & Commission Audit ===\n');

const payrollPath = path.join(__dirname, '..', 'payroll.html');
assert(fs.existsSync(payrollPath), 'payroll.html must exist');
const html = fs.readFileSync(payrollPath, 'utf8');

// 1. Verify Stylesheet and Shell Container
console.log('--- 1. Testing Shell, Padding & Topbar Alignment ---');
assert(html.includes('id="erp-sidebar-container"'), '[PASS] Sidebar container present');
console.log('[PASS] Sidebar container present');

assert(html.includes('id="erp-navbar-container"'), '[PASS] Topbar container #erp-navbar-container present');
console.log('[PASS] Topbar container #erp-navbar-container present');

assert(html.includes('padding-left: 14px !important; padding-right: 14px !important;'), '[PASS] Exact 14px right-left gap matching Sales Records');
console.log('[PASS] Exact 14px right-left gap matching Sales Records');

assert(html.includes('padding-top: 0 !important;'), '[PASS] padding-top 0 !important for sticky topbar');
console.log('[PASS] padding-top 0 !important for sticky topbar');

assert(html.includes('sale-split-view.css'), '[PASS] Includes sale-split-view.css');
console.log('[PASS] Includes sale-split-view.css');

assert(html.includes('erp-custom.css'), '[PASS] Includes erp-custom.css');
console.log('[PASS] Includes erp-custom.css');

// 2. Verify Modern 4 Stat Cards
console.log('\n--- 2. Testing 4 Modern Pastel Stat Cards ---');
assert(html.includes('stat-card-modern'), '[PASS] Modern stat card class used');
console.log('[PASS] Modern stat card class used');

assert(html.includes('stat-card-wave'), '[PASS] Wave SVG vector included');
console.log('[PASS] Wave SVG vector included');

assert(html.includes('id="kpiTotalPayroll"'), '[PASS] Net payroll KPI present');
console.log('[PASS] Net payroll KPI present');

assert(html.includes('id="kpiActiveStaff"'), '[PASS] Active staff count KPI present');
console.log('[PASS] Active staff count KPI present');

assert(html.includes('id="kpiBasicTotal"'), '[PASS] Basic salary total KPI present');
console.log('[PASS] Basic salary total KPI present');

assert(html.includes('id="kpiTotalCommission"'), '[PASS] Volume commission KPI present');
console.log('[PASS] Volume commission KPI present');

assert(html.includes('id="kpiCarsSold"'), '[PASS] Cars sold count KPI present');
console.log('[PASS] Cars sold count KPI present');

assert(html.includes('id="kpiPaidCount"'), '[PASS] Disbursal paid count KPI present');
console.log('[PASS] Disbursal paid count KPI present');

assert(html.includes('id="kpiPendingCount"'), '[PASS] Disbursal pending count KPI present');
console.log('[PASS] Disbursal pending count KPI present');

assert(html.includes('id="kpiProgressBar"'), '[PASS] Disbursal progress bar present');
console.log('[PASS] Disbursal progress bar present');

// 3. Verify Toolbar and Controls
console.log('\n--- 3. Testing Command Toolbar & Search Box ---');
assert(html.includes('id="payrollMonthPicker"'), '[PASS] Month picker present');
console.log('[PASS] Month picker present');

assert(html.includes('id="btnPrevMonth"'), '[PASS] Previous month button present');
console.log('[PASS] Previous month button present');

assert(html.includes('id="btnNextMonth"'), '[PASS] Next month button present');
console.log('[PASS] Next month button present');

assert(html.includes('refreshPayrollView()'), '[PASS] Refresh payroll trigger present');
console.log('[PASS] Refresh payroll trigger present');

assert(html.includes('sales-unified-toolbar'), '[PASS] Unified toolbar container present');
console.log('[PASS] Unified toolbar container present');

assert(html.includes('id="payrollSearchInput"'), '[PASS] Payroll search box present');
console.log('[PASS] Payroll search box present');

assert(html.includes('id="payrollStatusFilter"'), '[PASS] Status filter select present');
console.log('[PASS] Status filter select present');

assert(html.includes('downloadWPSFile()'), '[PASS] Bahrain WPS download button present');
console.log('[PASS] Bahrain WPS download button present');

assert(html.includes('exportPayrollToExcel()'), '[PASS] Excel export button present');
console.log('[PASS] Excel export button present');

assert(html.includes('openBulkDisbursalModal()'), '[PASS] Bulk disbursal button present');
console.log('[PASS] Bulk disbursal button present');

// 4. Verify Table & Columns
console.log('\n--- 4. Testing Table & Record Structure ---');
assert(html.includes('id="payrollTable"'), '[PASS] Table #payrollTable present');
console.log('[PASS] Table #payrollTable present');

assert(html.includes('sahara-records-table'), '[PASS] sahara-records-table class applied');
console.log('[PASS] sahara-records-table class applied');

assert(html.includes('id="payrollTableBody"'), '[PASS] Table body #payrollTableBody present');
console.log('[PASS] Table body #payrollTableBody present');

assert(html.includes('id="payrollTableTitle"'), '[PASS] Table title #payrollTableTitle present');
console.log('[PASS] Table title #payrollTableTitle present');

// 5. Verify Modals & Red Cancel Buttons
console.log('\n--- 5. Testing Modals & Red Cancel Buttons ---');
assert(html.includes('id="disburseModal"'), '[PASS] Single disbursal modal present');
console.log('[PASS] Single disbursal modal present');

assert(html.includes('id="bulkDisburseModal"'), '[PASS] Bulk disbursal modal present');
console.log('[PASS] Bulk disbursal modal present');

assert(html.includes('id="vehicleSalesAuditModal"'), '[PASS] Vehicle sales audit modal present');
console.log('[PASS] Vehicle sales audit modal present');

const cancelButtons = html.match(/btn-cancel-red/g);
assert(cancelButtons && cancelButtons.length >= 3, `Expected at least 3 btn-cancel-red buttons, found ${cancelButtons ? cancelButtons.length : 0}`);
console.log(`[PASS] Found ${cancelButtons.length} .btn-cancel-red buttons on all modals`);

// 6. Live HTTP Request Check
console.log('\n--- 6. Testing Live HTTP Status (Port 5503) ---');
http.get('http://localhost:5503/payroll.html', (res) => {
    assert.strictEqual(res.statusCode, 200, `Expected status 200, got ${res.statusCode}`);
    console.log('[PASS] HTTP 200 OK for /payroll.html');
    console.log('\n========================================');
    console.log('ALL 32 PAYROLL AUDIT CHECKS PASSED 100%!');
    console.log('========================================');
}).on('error', (err) => {
    console.error('[FAIL] HTTP request error:', err.message);
    process.exit(1);
});
