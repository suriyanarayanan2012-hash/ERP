const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('====================================================');
console.log('   SAHARA MOTORS ERP - BANK & CASH TREASURY AUDIT   ');
console.log('====================================================\n');

const rootDir = path.join(__dirname, '..');

// 1. JS Syntax Validation
const jsFiles = [
    'assets/js/accounting/bank-cash.js',
    'assets/js/accounting/accounting-dashboard.js',
    'assets/js/erp-core.js',
    'assets/js/erp-api.js'
];
jsFiles.forEach(rel => {
    const code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    new Function(code);
    console.log(`[PASS] Valid syntax: ${rel}`);
});

// 2. HTML UI Structure Audit for bank-cash.html
const html = fs.readFileSync(path.join(rootDir, 'bank-cash.html'), 'utf8');
const uiChecks = [
    ['Has sidebar container', html.includes('id="erp-sidebar-container"')],
    ['Has sticky navbar container', html.includes('id="erp-navbar-container"')],
    ['Has 14px padding', html.includes('padding-left: 14px') && html.includes('padding-right: 14px')],
    ['Has .sales-header-container', html.includes('sales-header-container')],
    ['Has .sales-header-icon-box with SVG', html.includes('sales-header-icon-box') && html.includes('<svg')],
    ['Has 4 KPI cards', ['kpiTotalTreasury', 'kpiCashTill', 'kpiTotalBanks', 'kpiTodayNet'].every(id => html.includes(`id="${id}"`))],
    ['Has interactive account cards container', html.includes('id="treasuryAccountsRow"')],
    ['Has .sales-unified-toolbar', html.includes('sales-unified-toolbar')],
    ['Has filters & search', ['treasurySearchInput', 'treasuryAccountFilter', 'treasurySourceFilter', 'treasuryFlowFilter', 'treasuryDateFrom', 'treasuryDateTo'].every(id => html.includes(`id="${id}"`))],
    ['Has Excel export', html.includes('exportTreasuryToExcel()') && html.includes('btn-export-excel-modern')],
    ['Has .sahara-main-card and .sahara-records-table', html.includes('sahara-main-card') && html.includes('sahara-records-table')],
    ['All modals use .btn-cancel-red', (html.match(/btn-cancel-red/g) || []).length >= 3 && !html.includes('btn-secondary btn-sm px-3" data-bs-dismiss')]
];

uiChecks.forEach(([label, ok]) => {
    assert(ok, `UI Audit Failed: ${label}`);
    console.log(`[PASS] ${label}`);
});

// 3. Unit Test Cashflow Aggregation & Zero Double-Counting in Isolated Sandbox
const storageMap = {
    sale_data: JSON.stringify([
        {
            sale_id: 'SALE-1',
            invoice_number: 'INV-001',
            sale_date: '2026-11-20',
            customer_name: 'Ahmed',
            vehicle_details: 'Land Cruiser',
            status: 'completed',
            payment_history: [
                { receipt_no: 'REC-1', date: '2026-11-20', amount: 1000.000, payment_mode: 'Cash' },
                { receipt_no: 'REC-2', date: '2026-11-20', amount: 19000.000, payment_mode: 'BenefitPay' }
            ]
        },
        {
            sale_id: 'SALE-2-CANCELLED',
            invoice_number: 'INV-002',
            sale_date: '2026-11-21',
            customer_name: 'Cancelled Buyer',
            status: 'cancelled',
            advance_received: 5000.000,
            payment_mode: 'Cash'
        }
    ]),
    expense_data: JSON.stringify([
        {
            expense_id: 'EXP-1',
            date: '2026-11-21',
            payee_name: 'Mechanic Shop',
            category: 'Repair',
            payments: [
                { payment_id: 'PAY-1', date: '2026-11-21', amount: 150.000, method: 'Bank Transfer', bank: 'Ahli United Bank (AUB) - 441029' },
                { payment_id: 'PAY-2', date: '2026-11-21', amount: 40.000, method: 'Petty Cash Till', bank: 'Showroom Till' }
            ]
        },
        {
            // Should be skipped because salary_data covers salaries
            expense_id: 'EXP-SAL-SAL-1',
            date: '2026-11-25',
            amount: 500.000,
            payment_method: 'Bank Transfer (IBAN)'
        }
    ]),
    petty_cash_data: JSON.stringify([
        // Linked to TR-1 transfer -> skipped in pettyCash loop so TR-1 doesn't double count
        { entry_id: 'PC-TR-1', date: '2026-11-22', cash_in: 0, cash_out: 300.000, purpose: 'Deposit to AUB', running_balance: 700.000 },
        // Duplicate log for EXP-1 PAY-2
        { entry_id: 'PC-EXP-1', date: '2026-11-21', cash_in: 0, cash_out: 40.000, purpose: 'Expense Payout: Mechanic Shop (EXP-1)', running_balance: 1000.000 },
        // Standalone petrol
        { entry_id: 'PC-FUEL-1', date: '2026-11-21', cash_in: 0, cash_out: 15.000, purpose: 'Fuel', running_balance: 1040.000 }
    ]),
    owner_settlement_data: JSON.stringify([
        {
            settlement_id: 'STL-1',
            owner_name: 'Tariq',
            vehicle_details: 'Prado',
            payments: [{ payment_id: 'SP-1', date: '2026-11-23', amount: 5000.000, method: 'Bank Transfer', bank: 'National Bank of Bahrain (NBB) - 1002345' }]
        }
    ]),
    salary_data: JSON.stringify([
        { salary_id: 'SAL-1', staff_name: 'Ali', is_paid: true, net_salary: 500.000, payment_date: '2026-11-25', payment_method: 'Bank Transfer (IBAN)', month: 11, year: 2026 }
    ]),
    bank_treasury_data: JSON.stringify([
        { id: 'TR-1', kind: 'transfer', date: '2026-11-22', from_account: 'SHOWROOM_TILL', to_account: 'AUB_MAIN', amount: 300.000, linked_pc_id: 'PC-TR-1' }
    ])
};

const sandbox = {
    window: {},
    document: {
        addEventListener: () => {},
        getElementById: () => null,
        querySelectorAll: () => []
    },
    localStorage: {
        getItem: (k) => storageMap[k] !== undefined ? storageMap[k] : null,
        setItem: (k, v) => { storageMap[k] = String(v); }
    },
    URL: { createObjectURL: () => '', revokeObjectURL: () => {} },
    Blob: function () {},
    Swal: { fire: () => Promise.resolve({}) },
    bootstrap: { Modal: function () { return { show: () => {}, hide: () => {} }; } },
    console
};
sandbox.window = sandbox;

const bankCashCode = fs.readFileSync(path.join(rootDir, 'assets/js/accounting/bank-cash.js'), 'utf8');
vm.runInNewContext(bankCashCode, sandbox);

const entries = sandbox.buildUnifiedTreasuryEntries();

// Expected entries:
// 1. SALE-1 Cash -> SHOWROOM_TILL +1000
// 2. SALE-1 BenefitPay -> BENEFIT_CORP +19000
// (SALE-2 cancelled skipped!)
// 3. EXP-1 PAY-1 -> AUB_MAIN -150
// (EXP-1 PAY-2 skipped because PC-EXP-1 covers it!)
// (EXP-SAL-SAL-1 skipped because salary_data covers SAL-1!)
// 4. STL-1 -> NBB_MAIN -5000
// 5. SAL-1 -> NBB_MAIN -500
// 6. PC-EXP-1 -> SHOWROOM_TILL -40
// 7. PC-FUEL-1 -> SHOWROOM_TILL -15
// (PC-TR-1 skipped because TR-1 transfer covers both sides!)
// 8. TR-1-OUT -> SHOWROOM_TILL -300
// 9. TR-1-IN -> AUB_MAIN +300
assert.strictEqual(entries.length, 9, `Expected 9 deduplicated entries, got ${entries.length}`);

const netCashFlowByAcc = {};
entries.forEach(e => {
    netCashFlowByAcc[e.accountId] = (netCashFlowByAcc[e.accountId] || 0) + e.inflow - e.outflow;
});

assert.strictEqual(netCashFlowByAcc['SHOWROOM_TILL'], 1000 - 40 - 15 - 300, 'Cash Till net flow must be +645 (no double-count)');
assert.strictEqual(netCashFlowByAcc['BENEFIT_CORP'], 19000, 'BenefitPay net flow must be +19000');
assert.strictEqual(netCashFlowByAcc['AUB_MAIN'], -150 + 300, 'AUB net flow must be +150');
assert.strictEqual(netCashFlowByAcc['NBB_MAIN'], -5000 - 500, 'NBB net flow must be -5500');

console.log('[PASS] Cashflow aggregation verified: 9 entries, 0 double-counting, cancelled sales excluded!');
console.log('\n🎉 BANK & CASH TREASURY AUDIT 100% PASSED!');
