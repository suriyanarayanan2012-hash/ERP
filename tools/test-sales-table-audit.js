const http = require('http');
const fs = require('fs');
const path = require('path');

console.log('=== Sahara Motors ERP: Sales Table Audit (Toolbar, Extended Split, & Margins) ===\n');

const htmlPath = path.join(__dirname, '..', 'tables', 'sale-tables.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');

const cssPath = path.join(__dirname, '..', 'assets', 'css', 'modules', 'sale-split-view.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');

const jsPath = path.join(__dirname, '..', 'assets', 'js', 'sales', 'sale-split-view.js');
const jsContent = fs.readFileSync(jsPath, 'utf8');

const shellPath = path.join(__dirname, '..', 'assets', 'js', 'components', 'erp-shell-loader.js');
const shellContent = fs.readFileSync(shellPath, 'utf8');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`[PASS] ${message}`);
        passCount++;
    } else {
        console.error(`[FAIL] ${message}`);
        failCount++;
    }
}

console.log('--- 1. Testing Export Button in Top Row ---');
const topRowMatch = htmlContent.match(/<!-- Scenario Filters & Action Toolbar Row -->([\s\S]*?)<!-- Search & Date Filter Bar/);
assert(topRowMatch !== null, 'Found top action toolbar row');
if (topRowMatch) {
    const topRowText = topRowMatch[1];
    assert(topRowText.includes('btn-export-excel-modern'), 'Export Excel button is in TOP row');
    assert(topRowText.includes('exportSalesToExcel()'), 'Export button calls exportSalesToExcel()');
    assert(topRowText.includes('Full Table'), 'Top row includes Full Table button');
    assert(topRowText.includes('Sidebar'), 'Top row includes Sidebar button');
    assert(topRowText.includes('New Sale'), 'Top row includes New Sale button');
}

console.log('\n--- 2. Testing Payment Status Select Dropdown After Search Input ---');
const toolbarMatch = htmlContent.match(/<div class="sales-unified-toolbar">([\s\S]*?)<\/div>\s*<!-- Main Content/);
assert(toolbarMatch !== null, 'Found sales-unified-toolbar card');
if (toolbarMatch) {
    const toolbarText = toolbarMatch[1];
    assert(!toolbarText.includes('btn-export-excel-modern'), 'Export Excel button removed from bottom toolbar');
    assert(toolbarText.includes('id="salesSearchInput"'), 'Search input exists in toolbar');
    assert(toolbarText.includes('id="salesPaymentStatusSelect"'), 'Payment Status select dropdown #salesPaymentStatusSelect exists');
    
    const searchIdx = toolbarText.indexOf('id="salesSearchInput"');
    const statusIdx = toolbarText.indexOf('id="salesPaymentStatusSelect"');
    const dateIdx = toolbarText.indexOf('id="saleFilterStartDate"');
    assert(searchIdx < statusIdx, 'Payment Status select appears AFTER search input');
    assert(statusIdx < dateIdx, 'Payment Status select appears BEFORE date range');

    assert(toolbarText.includes('value=""'), 'Select has All Status option');
    assert(toolbarText.includes('value="paid"'), 'Select has Paid option');
    assert(toolbarText.includes('value="partial"'), 'Select has Partial option');
    assert(toolbarText.includes('value="due"'), 'Select has Due option');
}

assert(htmlContent.includes('currentPaymentStatusFilter'), 'currentPaymentStatusFilter variable defined');
assert(htmlContent.includes("if (currentPaymentStatusFilter === 'paid')"), 'Filtering logic handles paid status');
assert(htmlContent.includes("if (currentPaymentStatusFilter === 'partial')"), 'Filtering logic handles partial status');
assert(htmlContent.includes("if (currentPaymentFilter logic handles due status") || htmlContent.includes("if (currentPaymentStatusFilter === 'due')"), 'Filtering logic handles due status');

console.log('\n--- 3. Testing Reduced Page Gaps & Extended Split Screen Size ---');
assert(cssContent.includes('padding-left: 14px !important;'), 'Page left gap reduced to 14px');
assert(cssContent.includes('padding-right: 14px !important;'), 'Page right gap reduced to 14px');
assert(cssContent.includes('#salesTableCol.is-split'), 'Extended split width CSS defined');
assert(cssContent.includes('width: 34% !important;'), 'Split screen directory table width set to 34%');
assert(cssContent.includes('width: 66% !important;'), 'Extended split screen invoice panel width set to 66%');
assert(cssContent.includes('width: 68% !important;'), 'Large screen invoice panel width set to 68%');
assert(cssContent.includes('white-space: nowrap !important;'), 'White-space nowrap prevents name and invoice wrapping');
assert(htmlContent.includes('class="row g-3" id="splitScreenContainer"'), 'Split screen container gutter reduced to g-3');
assert(jsContent.includes("col-lg-8', 'col-xl-8'"), 'JS selectSaleForSplit assigns col-lg-8 col-xl-8 for invoice panel');
assert(htmlContent.includes('font-size: 14px;'), 'Person Name text size increased to 14px for high visibility');
assert(htmlContent.includes('font-size: 13.5px;'), 'Mobile and Invoice text size increased to 13.5px');
assert(cssContent.includes('font-size: 13.5px !important;'), 'Split table row font-size set to 13.5px');

console.log('\n--- 4. Testing Actual Table (Full Mode: Unchanged 6 Columns) ---');
const theadSection = htmlContent.match(/<thead id="saleTableHead">([\s\S]*?)<\/thead>/);
assert(theadSection !== null, 'Found initial thead id="saleTableHead"');
if (theadSection) {
    const theadText = theadSection[1];
    assert(theadText.includes('SALE ID'), 'Actual table header has SALE ID');
    assert(theadText.includes('SCENARIO'), 'Actual table header has SCENARIO');
    assert(theadText.includes('INVOICE NO'), 'Actual table header has INVOICE NO');
    assert(theadText.includes('SALE DATE'), 'Actual table header has SALE DATE');
    assert(theadText.includes('VEHICLE'), 'Actual table header has VEHICLE');
    assert(theadText.includes('ACTIONS'), 'Actual table header has ACTIONS');
}

console.log('\n--- 5. Testing Split Table Mode (Strictly 3 Columns: PERSON NAME, MOBILE NUMBER, INVOICE ID) ---');
const splitStartIdx = htmlContent.indexOf('if (window.isSplitModeActive) {');
const splitEndIdx = htmlContent.indexOf('// 2. ACTUAL TABLE MODE');
assert(splitStartIdx !== -1 && splitEndIdx !== -1, 'loadSales has split mode branch');
if (splitStartIdx !== -1 && splitEndIdx !== -1) {
    const splitBlock = htmlContent.substring(splitStartIdx, splitEndIdx);
    assert(splitBlock.includes('PERSON NAME'), 'Split mode includes PERSON NAME');
    assert(splitBlock.includes('MOBILE NUMBER'), 'Split mode includes MOBILE NUMBER');
    assert(splitBlock.includes('INVOICE ID'), 'Split mode includes INVOICE ID');
    assert(!splitBlock.includes('PAYMENT STATUS'), 'Split mode excludes PAYMENT STATUS (strictly 3 columns)');
}

console.log('\n--- 6. Testing Sidebar Auto-Collapse on Split & Hover-Expand ---');
assert(cssContent.includes('body.split-sidebar-collapsed #sidebarMenu'), 'Sidebar collapsed CSS defined');
assert(cssContent.includes('width: 68px !important;'), 'Sidebar mini collapsed width is 68px');
assert(cssContent.includes('margin-left: 68px !important;'), 'Main content margin shifts to 68px in split mode');
assert(cssContent.includes('body.split-sidebar-collapsed #sidebarMenu:hover'), 'Hover expand rule defined');
assert(cssContent.includes('body.split-sidebar-collapsed #sidebarMenu.sidebar-hover-expanded'), 'JS hover-expanded class defined');
assert(cssContent.includes('width: 260px !important;'), 'Hover expands sidebar to full 260px width');
assert(jsContent.includes("document.body.classList.add('split-sidebar-collapsed')"), 'selectSaleForSplit collapses sidebar');
assert(jsContent.includes("document.body.classList.remove('split-sidebar-collapsed')"), 'closeSplitScreen restores sidebar');
assert(jsContent.includes('attachSidebarHoverEvents()'), 'Hover events attached on split open');
assert(shellContent.includes('split-sidebar-collapsed'), 'erp-shell-loader toggles split-sidebar-collapsed');
assert(shellContent.includes('sidebar-hover-expanded'), 'erp-shell-loader attaches hover expand listener');

console.log('\n--- 7. Testing Live HTTP 200 on Port 5503 ---');
const req = http.get('http://127.0.0.1:5503/tables/sale-tables.html', (res) => {
    assert(res.statusCode === 200, `Live server response status code is ${res.statusCode}`);
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        assert(data.includes('btn-export-excel-modern'), 'Live server serves page with top Export Excel');
        assert(data.includes('salesPaymentStatusSelect'), 'Live server serves page with Payment Status select');
        assert(data.includes('row g-3'), 'Live server serves page with row g-3');
        console.log(`\n========================================`);
        console.log(`Results: ${passCount} Passed, ${failCount} Failed`);
        console.log(`========================================`);
        if (failCount === 0) {
            console.log('ALL VERIFICATIONS PASSED SUCCESSFULLY!');
            process.exit(0);
        } else {
            console.error('Some verifications failed.');
            process.exit(1);
        }
    });
});

req.on('error', (err) => {
    console.error('[FAIL] HTTP Request failed:', err.message);
    process.exit(1);
});
