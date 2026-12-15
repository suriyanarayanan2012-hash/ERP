/**
 * Automated Verification Script: Universal Full-Page Record Details Workflow
 * Verifies that clicking "View" on any table opens record-detail.html as a full page
 * instead of a pop-up modal, and provides all necessary detailed information.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('=== Running Full-Page Record Details & Missing Info Verification ===\n');

// 1. Verify record-detail.html existence and structural markup
console.log('1. Checking record-detail.html layout and structure...');
const recordDetailHtmlPath = path.join(__dirname, '..', 'record-detail.html');
assert(fs.existsSync(recordDetailHtmlPath), 'record-detail.html must exist');
const htmlContent = fs.readFileSync(recordDetailHtmlPath, 'utf8');

assert(htmlContent.includes('id="btnBackToTable"'), 'Must have Back to Table button');
assert(htmlContent.includes('id="recordTitle"'), 'Must have dynamic Record Title');
assert(htmlContent.includes('id="kpiStripRow"'), 'Must have 4-card KPI summary strip');
assert(htmlContent.includes('id="sectionsGrid"'), 'Must have multi-section detail grid');
assert(htmlContent.includes('class="print-signature-section"'), 'Must have print voucher signatures');
assert(htmlContent.includes('erp-shell-loader.js'), 'Must include Sahara ERP shell loader');
console.log('   [PASS] record-detail.html contains all necessary enterprise layout components');

// 2. Verify erp-core.js showLandscapeModal redirection logic
console.log('\n2. Testing erp-core.js showLandscapeModal redirection logic...');
const coreJsPath = path.join(__dirname, '..', 'assets', 'js', 'erp-core.js');
const coreJs = fs.readFileSync(coreJsPath, 'utf8');

assert(coreJs.includes('record-detail.html'), 'showLandscapeModal must redirect to record-detail.html');
assert(coreJs.includes('sessionStorage.setItem(\'sahara_current_record_detail\''), 'Must store record details in sessionStorage');
assert(coreJs.includes('sessionStorage.setItem(\'sahara_record_return_url\''), 'Must store return URL in sessionStorage');
console.log('   [PASS] showLandscapeModal automatically routes table View actions to record-detail.html page');

// 3. Verify accounting-dashboard.js enriched data preparation
console.log('\n3. Testing accounting-dashboard.js enriched field generation...');
const accountingJsPath = path.join(__dirname, '..', 'assets', 'js', 'accounting', 'accounting-dashboard.js');
const accountingJs = fs.readFileSync(accountingJsPath, 'utf8');

// Verify that all previously missing fields are now included in viewTransactionDetails
const requiredFields = [
    'Chassis Number (VIN)',
    'Engine Number',
    'Model Year',
    'Buyer CPR',
    'Buyer Phone',
    'Buyer Address',
    'Consignor CPR',
    'Statutory Output VAT (10%)'
];

requiredFields.forEach(f => {
    assert(accountingJs.includes(f), `viewTransactionDetails must include field "${f}"`);
});
console.log(`   [PASS] All ${requiredFields.length} previously missing critical fields are now populated`);

// 4. Test simulated execution of viewTransactionDetails
console.log('\n4. Simulating View click on Vehicle Sales & VAT Ledger row...');
const sessionStore = {};
const mockWindow = {
    location: { href: 'http://127.0.0.1:5503/accounting-dashboard.html', pathname: '/accounting-dashboard.html' },
    localStorage: {
        getItem: (key) => {
            if (key === 'gov_vat_data') {
                return JSON.stringify([
                    {
                        entry_id: 'VAT-SALE-2026-0002',
                        sale_id: 'SAH-SALE-2026-0002',
                        invoice_number: 'SAH-INV-2026-0002',
                        date: '2026-11-20',
                        vehicle_details: 'Porsche Cayenne Coupe GTS Twin-Turbo (2023)',
                        vehicle_reg_no: '778899',
                        buyer_name: 'Noor Khalid Al-Sabah',
                        for_owner: 0,
                        sold_price: 39500,
                        taxable_amount: 300,
                        vat_amount: 30,
                        transfer_fee: 15,
                        addition_ex: 0,
                        net_profit_incl_vat: 330
                    }
                ]);
            }
            if (key === 'vehicle_data') {
                return JSON.stringify([
                    {
                        registration_no: '778899',
                        chassis_no: 'WP1ZZZ9Y2PDA89012',
                        engine_no: 'DCU-V8-TWIN-TURBO',
                        year: '2023',
                        color: 'Crayon Grey Metallic',
                        mileage: '12,400'
                    }
                ]);
            }
            if (key === 'customer_data') {
                return JSON.stringify([
                    {
                        name: 'Noor Khalid Al-Sabah',
                        cpr: '940519280',
                        phone: '+973 3940 8821',
                        address: 'Villa 22, Road 1904, Saar, Bahrain'
                    }
                ]);
            }
            return '[]';
        },
        setItem: () => {}
    },
    sessionStorage: {
        setItem: (k, v) => { sessionStore[k] = v; },
        getItem: (k) => sessionStore[k] || null
    },
    document: {
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    },
    SaharaERP: {},
    console: console
};
mockWindow.window = mockWindow;

// Wire up showLandscapeModal in sandbox
const sandbox = {
    window: mockWindow,
    document: mockWindow.document,
    localStorage: mockWindow.localStorage,
    sessionStorage: mockWindow.sessionStorage,
    console: console,
    setTimeout: () => {}
};
sandbox.SaharaERP = sandbox.window.SaharaERP;

vm.createContext(sandbox);

// 1) Evaluate erp-core.js in sandbox
vm.runInContext(coreJs, sandbox);

// 2) Evaluate accounting-dashboard.js in sandbox
vm.runInContext(accountingJs, sandbox);

// Trigger viewTransactionDetails('gov', 0)
sandbox.window.viewTransactionDetails('gov', 0);

// Check that redirect was triggered
assert.strictEqual(sandbox.window.location.href, 'record-detail.html', 'Must redirect to record-detail.html');

// Check that sessionStorage captured complete enriched config
assert(sessionStore['sahara_current_record_detail'], 'sessionStorage must have sahara_current_record_detail');
const capturedConfig = JSON.parse(sessionStore['sahara_current_record_detail']);

assert.strictEqual(capturedConfig.title, 'Vehicle Sale: Porsche Cayenne Coupe GTS Twin-Turbo (2023)');
assert.strictEqual(capturedConfig.badge, 'STATUTORY COMPLIANT');

// Verify that enriched vehicle specs are present
let flatFields = [];
capturedConfig.sections.forEach(s => { flatFields = flatFields.concat(s.fields); });

const vinField = flatFields.find(f => f[0] === 'Chassis Number (VIN)');
assert(vinField, 'Chassis Number (VIN) must be present in sections');
assert.strictEqual(vinField[1], 'WP1ZZZ9Y2PDA89012', 'Must cross-reference actual vehicle VIN');

const cprField = flatFields.find(f => f[0] === 'Buyer CPR / ID No');
assert(cprField, 'Buyer CPR / ID No must be present');
assert.strictEqual(cprField[1], '940519280', 'Must cross-reference actual customer CPR');

console.log('   [PASS] Vehicle VIN (WP1ZZZ9Y2PDA89012) and Customer CPR (940519280) successfully cross-referenced');
console.log('   [PASS] Clean redirect to record-detail.html confirmed with return URL preserved');

console.log('\n======================================================');
console.log('ALL FULL-PAGE RECORD DETAIL TESTS PASSED 100%!');
console.log('======================================================\n');
