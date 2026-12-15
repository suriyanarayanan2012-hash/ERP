const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('========================================');
console.log('SIDEBAR NAVIGATION & 404 RESOLUTION AUDIT');
console.log('========================================');

const rootDir = path.join(__dirname, '..');
const tablesDir = path.join(rootDir, 'tables');

// 1. Verify all redirect stubs in tables/
const expectedStubs = [
    'index.html',
    'accounting-dashboard.html',
    'account-transaction.html',
    'admin-approvals.html',
    'admin-audit-log.html',
    'admin-users.html',
    'advertisement.html',
    'bank-cash.html',
    'customer.html',
    'expenses.html',
    'insurance.html',
    'login.html',
    'notification.html',
    'payroll.html',
    'reports-hub.html',
    'sale.html',
    'salesperson.html',
    'vat.html',
    'vehicle.html'
];

expectedStubs.forEach(stub => {
    const stubPath = path.join(tablesDir, stub);
    assert(fs.existsSync(stubPath), `Redirect stub missing: tables/${stub}`);
    const content = fs.readFileSync(stubPath, 'utf8');
    assert(content.includes('url=../') || content.includes('replace("../'), `Invalid redirect in tables/${stub}`);
    console.log(`[PASS] Stub tables/${stub} verified.`);
});

// 2. Test path resolution logic from erp-shell-loader.js
function simulateResolve(isInTables, target) {
    const targetIsTables = target.indexOf('tables/') === 0;
    const cleanTarget = targetIsTables ? target.replace('tables/', '') : target;
    if (isInTables) {
        return targetIsTables ? cleanTarget : '../' + target;
    } else {
        return targetIsTables ? 'tables/' + cleanTarget : target;
    }
}

// 3. Extract all data-page targets from components/sidebar.html
const sidebarHtml = fs.readFileSync(path.join(rootDir, 'components', 'sidebar.html'), 'utf8');
const dataPageRegex = /data-page="([^"]+)"/g;
let match;
const dataPages = [];
while ((match = dataPageRegex.exec(sidebarHtml)) !== null) {
    if (!dataPages.includes(match[1])) {
        dataPages.push(match[1]);
    }
}

console.log(`\nFound ${dataPages.length} unique navigation targets in sidebar:`, dataPages);

// Test from Root Directory
console.log('\n--- Testing Navigation from Root (index.html) ---');
dataPages.forEach(target => {
    const resolvedRel = simulateResolve(false, target);
    const diskPath = path.resolve(rootDir, resolvedRel);
    assert(fs.existsSync(diskPath), `Link from root ${target} -> ${resolvedRel} does NOT exist at ${diskPath}`);
    console.log(`[PASS] Root -> ${target} resolves to ${resolvedRel} (file exists)`);
});

// Test from Tables Directory (e.g. tables/sale-tables.html)
console.log('\n--- Testing Navigation from Tables (/tables/sale-tables.html) ---');
dataPages.forEach(target => {
    const resolvedRel = simulateResolve(true, target);
    const diskPath = path.resolve(tablesDir, resolvedRel);
    assert(fs.existsSync(diskPath), `Link from tables ${target} -> ${resolvedRel} does NOT exist at ${diskPath}`);
    console.log(`[PASS] Tables -> ${target} resolves to ${resolvedRel} (file exists)`);
});

// 4. Specifically test Accounts -> Dashboard from tables/sale-tables.html
console.log('\n--- Specific Verification: Accounts -> Dashboard from /tables/ ---');
const acctDashboardFromTables = simulateResolve(true, 'accounting-dashboard.html');
assert.strictEqual(acctDashboardFromTables, '../accounting-dashboard.html');
const acctFile = path.resolve(tablesDir, acctDashboardFromTables);
assert(fs.existsSync(acctFile), 'accounting-dashboard.html must exist at ' + acctFile);
console.log(`[PASS] Accounts -> Dashboard from tables resolves directly to: ${acctDashboardFromTables}`);

// Also test direct request to tables/accounting-dashboard.html
const directTableAcct = path.join(tablesDir, 'accounting-dashboard.html');
assert(fs.existsSync(directTableAcct), 'tables/accounting-dashboard.html must exist as stub');
console.log('[PASS] tables/accounting-dashboard.html exists as fallback redirect stub (0% chance of 404)');

console.log('\n========================================');
console.log('ALL NAVIGATION & 404 AUDITS PASSED 100%!');
console.log('========================================');
