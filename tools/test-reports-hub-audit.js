/**
 * Sahara Motors ERP - Government & Statutory Reports Hub Audit
 * Verifies JS syntax, UI rules compliance, all 20 report builders (VM execution),
 * accounting balance invariants, performance, and live HTTP 200 (if server active).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function read(rel) {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

console.log('=== Government & Statutory Reports Hub Audit ===\n');

// 1. JS Syntax Check
const jsFiles = [
    'assets/js/accounting/reports-hub.js',
    'assets/js/components/erp-shell-loader.js',
    'assets/js/erp-api.js'
];
for (const f of jsFiles) {
    new Function(read(f));
    console.log(`[PASS] JS syntax valid: ${f}`);
}

// 2. UI & Live-Server Safety Check on reports-hub.html
const html = read('reports-hub.html');
const bodyCloseCount = (html.match(/<\/body>/gi) || []).length;
assert.strictEqual(bodyCloseCount, 1, `Expected 1 </body> tag in reports-hub.html, found ${bodyCloseCount}`);
assert.ok(html.includes('id="erp-sidebar-container"'), 'Missing #erp-sidebar-container');
assert.ok(html.includes('id="erp-navbar-container"'), 'Missing #erp-navbar-container');
assert.ok(html.includes('padding: 12px 14px') || (html.includes('padding-left: 14px') && html.includes('padding-right: 14px')), 'Missing 14px horizontal padding on main wrapper');
assert.ok(html.includes('sales-header-container'), 'Missing .sales-header-container');
assert.ok(html.includes('sales-header-icon-box'), 'Missing .sales-header-icon-box');
assert.ok(html.includes('sales-unified-toolbar'), 'Missing .sales-unified-toolbar');
assert.ok(html.includes('sahara-main-card'), 'Missing .sahara-main-card');
assert.ok(html.includes('sahara-records-table'), 'Missing .sahara-records-table');
assert.ok(html.includes('id="repKpiVal1"') && html.includes('id="repKpiVal4"'), 'Missing 4 KPI cards');
const cancelRedMatches = html.match(/btn-cancel-red/g) || [];
assert.ok(cancelRedMatches.length >= 4, `Expected at least 4 .btn-cancel-red modal cancel buttons, found ${cancelRedMatches.length}`);
console.log('[PASS] reports-hub.html UI & Live-Server safety checks passed');

const stubHtml = read('tables/reports-hub.html');
assert.ok(stubHtml.includes('../reports-hub.html'), 'tables/reports-hub.html must redirect to ../reports-hub.html');
console.log('[PASS] tables/reports-hub.html redirect stub verified');

// 3. VM Execution of all 20 Statutory Reports
function makeEl(id) {
    return {
        id: id || '',
        value: '',
        innerHTML: '',
        textContent: '',
        className: '',
        style: {},
        classList: {
            _set: new Set(),
            add(...c) { c.forEach(x => this._set.add(x)); },
            remove(...c) { c.forEach(x => this._set.delete(x)); },
            toggle(c, f) { if (f === undefined) { this._set.has(c) ? this._set.delete(c) : this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
            contains(c) { return this._set.has(c); }
        },
        addEventListener() {},
        setAttribute() {},
        getAttribute() { return ''; },
        querySelectorAll() { return []; }
    };
}

const domMap = new Map();
const trackedIds = [
    'reportsCatalogMenu', 'activeReportTitle', 'activeReportSubtitle',
    'repKpiLabel1', 'repKpiLabel2', 'repKpiLabel3', 'repKpiLabel4',
    'repKpiVal1', 'repKpiVal2', 'repKpiVal3', 'repKpiVal4',
    'repDateWrap', 'repDateFrom', 'repDateTo',
    'repOwnershipWrap', 'repOwnershipFilter',
    'repStatusWrap', 'repStatusFilter',
    'repAccountWrap', 'repAccountFilter',
    'repSearchInput', 'repPageSize', 'repContextualActionWrap',
    'repTableHead', 'repTableBody', 'repTableFoot',
    'repFooterNote', 'repPaginationInfo', 'repPaginationList',
    'printReportTitle', 'printReportMeta', 'printGeneratedAt',
    'fixedAssetForm', 'adjustmentForm', 'bankReconForm', 'notesConfigForm',
    'faName', 'faCategory', 'faPurchaseDate', 'faCost', 'faDepRate',
    'adjDate', 'adjType', 'adjDebitAcc', 'adjCreditAcc', 'adjAmount', 'adjNarration',
    'bankReconInputsContainer', 'noteEntityName', 'noteCrNumber', 'noteVatNumber', 'noteAuditorName', 'noteFiscalYear'
];
for (const id of trackedIds) domMap.set(id, makeEl(id));
domMap.get('repPageSize').value = '25';
domMap.get('repOwnershipFilter').value = 'all';
domMap.get('repStatusFilter').value = 'all';
domMap.get('repAccountFilter').value = 'all';

const mockStorageData = {
    our_account_data: JSON.stringify([
        { id: 'ACC-AUB', bank_name: 'Ahli United Bank (AUB)', account_type: 'Bank', opening_balance: 50000, current_balance: 50000 },
        { id: 'ACC-CASH', bank_name: 'Showroom Petty Cash', account_type: 'Cash', opening_balance: 2500, current_balance: 2500 }
    ]),
    vehicle_data: JSON.stringify([
        { vehicle_id: 'VEH-101', make: 'Toyota', model: 'Land Cruiser', year: '2023', vin: 'JTM123', plate_number: '123456', ownership_type: 'Own Stock', status: 'Sold', purchase_price: 22000, purchase_date: '2026-01-10', supplier_name: 'Almoayyed' },
        { vehicle_id: 'VEH-102', make: 'Nissan', model: 'Patrol', year: '2024', vin: 'JN1456', plate_number: '654321', ownership_type: 'Own Stock', status: 'Available', purchase_price: 26000, purchase_date: '2026-02-05', supplier_name: 'Y.K. Almoayyed' },
        { vehicle_id: 'VEH-103', make: 'Lexus', model: 'LX600', year: '2024', vin: 'JTJ789', plate_number: '888999', ownership_type: 'Park & Sale', status: 'Sold', owner_name: 'Ali Hassan', owner_phone: '39001122', purchase_price: 35000, purchase_date: '2026-01-20' }
    ]),
    sale_data: JSON.stringify([
        { sale_id: 'SAL-101', vehicle_id: 'VEH-101', vehicle_name: '2023 Toyota Land Cruiser', ownership_type: 'Own Stock', customer_name: 'Mohammed Ali', sale_date: '2026-02-01', selling_price: 25500, purchase_price: 22000, vat_amount: 318.182, amount_paid: 25500, status: 'Paid' },
        { sale_id: 'SAL-102', vehicle_id: 'VEH-103', vehicle_name: '2024 Lexus LX600', ownership_type: 'Park & Sale', customer_name: 'Fatima Noor', sale_date: '2026-02-15', selling_price: 38000, owner_agreed_price: 35000, vat_amount: 272.727, amount_paid: 36000, status: 'Partial' }
    ]),
    expense_data: JSON.stringify([
        { expense_id: 'EXP-1', date: '2026-01-15', category: 'Vehicle Prep', description: 'Polishing & GDT', vehicle_id: 'VEH-101', amount: 250, input_vat: 25, payment_method: 'Showroom Petty Cash', vendor_name: 'Bahrain Detailing', status: 'Paid' },
        { expense_id: 'EXP-2', date: '2026-02-01', category: 'Showroom Rent', description: 'Feb Rent', amount: 1200, input_vat: 0, payment_method: 'Ahli United Bank (AUB)', vendor_name: 'Sitra Properties', status: 'Paid' }
    ]),
    owner_settlement_data: JSON.stringify([
        { settlement_id: 'SET-101', sale_id: 'SAL-102', vehicle_id: 'VEH-103', owner_name: 'Ali Hassan', agreed_price: 35000, paid_amount: 20000, payment_date: '2026-02-18', payment_method: 'Ahli United Bank (AUB)', status: 'Partial' }
    ]),
    salary_data: JSON.stringify([
        { salary_id: 'PAY-1', staff_id: 'STF-1', staff_name: 'Karthikeyan', month: '2026-02', basic_salary: 650, sales_commission: 150, allowances: 50, sio_deduction: 32.5, net_salary: 850, status: 'Paid', paid_date: '2026-02-28', payment_method: 'Ahli United Bank (AUB)' }
    ]),
    staff_data: JSON.stringify([
        { staff_id: 'STF-1', name: 'Karthikeyan', role: 'Sales Manager', basic_salary: 650, sio_deduction: 32.5 }
    ]),
    gov_vat_data: JSON.stringify([
        { id: 'VAT-Q1', period: '2026-Q1', status: 'Filed', paid_amount: 0 }
    ]),
    fixed_assets_data: JSON.stringify([
        { asset_id: 'FA-101', name: 'Showroom POS & Server', category: 'IT & Software', purchase_date: '2025-01-01', cost: 3000, dep_rate: 20 }
    ]),
    year_end_adjustments_data: JSON.stringify([
        { id: 'JRN-101', date: '2026-02-28', type: 'Accrual', debit_account: 'Accrued Utilities Expense', credit_account: 'Accrued Liabilities', amount: 150, narration: 'Feb EWA accrual' }
    ])
};

const listeners = {};
const windowObj = {
    localStorage: {
        getItem(k) { return Object.prototype.hasOwnProperty.call(mockStorageData, k) ? mockStorageData[k] : null; },
        setItem(k, v) { mockStorageData[k] = String(v); }
    },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    SaharaAccounting: {
        recalculateAll() { return { cashBalance: 52500, totalAssets: 80000 }; }
    },
    Swal: { fire() { return Promise.resolve({ isConfirmed: false }); } },
    bootstrap: { Modal: { getInstance() { return { hide() {} }; } } },
    location: { search: '' },
    print() {}
};
windowObj.window = windowObj;

const documentObj = {
    addEventListener(ev, fn) { (listeners['doc:' + ev] = listeners['doc:' + ev] || []).push(fn); },
    getElementById(id) {
        if (!domMap.has(id)) domMap.set(id, makeEl(id));
        return domMap.get(id);
    },
    querySelectorAll() { return []; },
    createElement() { return makeEl('dyn'); },
    body: { appendChild() {}, removeChild() {} }
};

const ctx = vm.createContext({
    window: windowObj,
    document: documentObj,
    localStorage: windowObj.localStorage,
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    parseFloat,
    parseInt,
    isNaN,
    setTimeout,
    clearTimeout,
    Blob: function () {},
    URL: { createObjectURL() { return ''; }, revokeObjectURL() {} },
    URLSearchParams
});

vm.runInContext(read('assets/js/accounting/reports-hub.js'), ctx);
// Trigger DOMContentLoaded
(listeners['doc:DOMContentLoaded'] || []).forEach(fn => fn());

const catalog = windowObj.REPORTS_CATALOG;
assert.strictEqual(catalog.length, 20, `Expected 20 reports in catalog, got ${catalog.length}`);

const t0 = Date.now();
for (const rep of catalog) {
    windowObj.selectStatutoryReport(rep.key);
    const title = domMap.get('activeReportTitle').textContent;
    const thead = domMap.get('repTableHead').innerHTML;
    const tbody = domMap.get('repTableBody').innerHTML;
    const kpi1 = domMap.get('repKpiVal1').textContent;

    assert.ok(title.includes(String(rep.id)), `Title mismatch for ${rep.key}: ${title}`);
    assert.ok(thead.includes('<th'), `Empty table head for ${rep.key}`);
    assert.ok(tbody.includes('<tr'), `Empty table body for ${rep.key}`);
    assert.ok(kpi1.length > 0, `Empty KPI 1 for ${rep.key}`);

    if (rep.key === 'balance_sheet') {
        assert.ok(domMap.get('repKpiVal4').textContent.includes('BALANCED'), `Balance Sheet must be BALANCED! Got: ${domMap.get('repKpiVal4').textContent}`);
    }
    if (rep.key === 'trial_balance') {
        assert.strictEqual(domMap.get('repKpiVal2').textContent.replace('BHD ', ''), domMap.get('repKpiVal3').textContent.replace('BHD ', ''), 'Trial Balance Total Debits must equal Total Credits');
        assert.ok(domMap.get('repKpiVal4').textContent.includes('0.000'), `Trial Balance difference must be 0.000, got ${domMap.get('repKpiVal4').textContent}`);
    }
    if (rep.key === 'payroll_sio') {
        assert.ok(domMap.get('repFooterNote').textContent.includes('company-paid') && thead.includes('SIO (CO. PAID)'), 'Payroll & SIO must display Company-Paid SIO policy');
        assert.ok(domMap.get('repKpiVal2').textContent.includes('850.000'), `Expected Net Pay 850.000 (not reduced by SIO), got ${domMap.get('repKpiVal2').textContent}`);
        assert.ok(domMap.get('repKpiVal3').textContent.includes('32.500'), `Expected SIO 32.500, got ${domMap.get('repKpiVal3').textContent}`);
        assert.ok(domMap.get('repKpiVal4').textContent.includes('882.500'), `Expected Total Employer Cost 882.500, got ${domMap.get('repKpiVal4').textContent}`);
    }
}
const elapsed = Date.now() - t0;
console.log(`[PASS] All 20 Statutory Reports executed & rendered cleanly in ${elapsed}ms`);
assert.ok(elapsed < 1000, `Expected fast <1000ms execution for all 20 reports, took ${elapsed}ms`);

// 4. Live HTTP 200 Check (optional if dev server is running on 5503)
(async () => {
    try {
        const res1 = await fetch('http://127.0.0.1:5503/reports-hub.html');
        assert.strictEqual(res1.status, 200, `Expected 200 for /reports-hub.html, got ${res1.status}`);
        const res2 = await fetch('http://127.0.0.1:5503/tables/reports-hub.html');
        assert.strictEqual(res2.status, 200, `Expected 200 for /tables/reports-hub.html, got ${res2.status}`);
        console.log('[PASS] Live HTTP 200 verified for reports-hub.html and tables/reports-hub.html');
    } catch (err) {
        if (err.code === 'ECONNREFUSED' || (err.cause && err.cause.code === 'ECONNREFUSED')) {
            console.log('[INFO] Live server not running on 127.0.0.1:5503; skipped live HTTP check.');
        } else {
            throw err;
        }
    }
    console.log('\nALL REPORTS HUB AUDIT CHECKS PASSED!');
})().catch(err => {
    console.error('AUDIT FAILED:', err);
    process.exit(1);
});
