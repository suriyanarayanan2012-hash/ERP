const fs = require('fs');

// 1. Update index.html
let indexHtml = fs.readFileSync('index.html', 'utf8');

const ensureMarkerStart = '// 1. Ensure baseline demo records matching Sahara Motors Business Overview';
const ensureMarkerEnd = 'ensureOverviewDemoData();';
const p1 = indexHtml.indexOf(ensureMarkerStart);
const p2 = indexHtml.indexOf(ensureMarkerEnd, p1);

if (p1 !== -1 && p2 !== -1) {
    const replacement = `// 1. Overview Demo Data Seeder (Disabled: Strictly reflects clean database)
            function ensureOverviewDemoData() {
                // Disabled: No demo data injection.
            }

            ensureOverviewDemoData();`;
    indexHtml = indexHtml.substring(0, p1) + replacement + indexHtml.substring(p2 + ensureMarkerEnd.length);
    console.log('Neutralized ensureOverviewDemoData in index.html');
}

// Fallback stock count
indexHtml = indexHtml.replace(
    'const totalStockCount = availableVehicles.length || (periodVehicles.length > 0 ? periodVehicles.length : 8);',
    'const totalStockCount = availableVehicles.length;'
);
indexHtml = indexHtml.replace(
    'v.purchase_price || v.cost || v.price || 35000',
    'v.purchase_price || v.cost || v.price || 0'
);

// Fallback pending units
indexHtml = indexHtml.replace(
    "if (elPending) elPending.innerText = `${pendingSales || (periodVehicles.length > 0 ? 2 : 0)} Units`;",
    "if (elPending) elPending.innerText = `${pendingSales} Units`;"
);

// Fallback chart series
indexHtml = indexHtml.replace(
    `if (selectedMonth === 'all' || daySpan > 60) {
                    chartLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                    chartSeries = [28500, 32000, 41500, 39000, 52000, 48000, 61000, 57000, 63500, 78000, 94500, 42000];`,
    `const hasSalesOrTxns = (allSaleData.length > 0 || allTxnData.length > 0);
                if (selectedMonth === 'all' || daySpan > 60) {
                    chartLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                    chartSeries = hasSalesOrTxns
                        ? [28500, 32000, 41500, 39000, 52000, 48000, 61000, 57000, 63500, 78000, 94500, 42000]
                        : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];`
);

fs.writeFileSync('index.html', indexHtml, 'utf8');
console.log('index.html saved.');

// 2. Update assets/js/components/erp-shell-loader.js
let shellJs = fs.readFileSync('assets/js/components/erp-shell-loader.js', 'utf8');
shellJs = shellJs.replace(
    /var CURRENT_VERSION = '[^']+';/,
    "var CURRENT_VERSION = 'v12_zero_db_clean_20261126';"
);
shellJs = shellJs.replace(
    /'expense_data', 'business_expense_data'/,
    "'expense_data', 'business_expense_data', 'ad_data', 'ad_data_version'"
);
fs.writeFileSync('assets/js/components/erp-shell-loader.js', shellJs, 'utf8');
console.log('erp-shell-loader.js saved with v12_zero_db_clean_20261126.');

// 3. Update assets/js/erp-api.js
let erpApiJs = fs.readFileSync('assets/js/erp-api.js', 'utf8');
erpApiJs = erpApiJs.replace(
    /const PURGE_KEY = '[^']+';/,
    "const PURGE_KEY = 'sahara_db_clean_2026_v12';"
);
const legacyKeysStr = `'customer_data',
            'vehicle_data',
            'sale_data',
            'staff_data',
            'salary_data',
            'lead_data',
            'our_account_data',
            'gov_vat_data',
            'owner_settlement_data',
            'petty_cash_data',
            'insurance_data',
            'report_data',
            'advertisement_data',
            'transaction_data',
            'notification_data'`;

const legacyKeysStrNew = `'customer_data',
            'vehicle_data',
            'sale_data',
            'staff_data',
            'salesperson_data',
            'salary_data',
            'lead_data',
            'our_account_data',
            'gov_vat_data',
            'owner_settlement_data',
            'petty_cash_data',
            'insurance_data',
            'report_data',
            'advertisement_data',
            'ad_data',
            'ad_data_version',
            'transaction_data',
            'expense_data',
            'business_expense_data',
            'notification_data'`;

erpApiJs = erpApiJs.replace(legacyKeysStr, legacyKeysStrNew);
fs.writeFileSync('assets/js/erp-api.js', erpApiJs, 'utf8');
console.log('erp-api.js saved with v12.');
