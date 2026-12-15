const http = require('http');
const fs = require('fs');
const path = require('path');

function testUrl(urlPath) {
    return new Promise((resolve) => {
        const req = http.get(`http://127.0.0.1:5503${urlPath}`, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                resolve({ path: urlPath, status: res.statusCode, length: data.length });
            });
        });
        req.on('error', (err) => {
            resolve({ path: urlPath, status: 'ERROR', error: err.message });
        });
    });
}

async function run() {
    console.log('Testing Navigation and Pages on Live Server (Port 5503)...');
    const urls = [
        '/accounting-dashboard.html',
        '/tables/accounting-dashboard.html',
        '/tables/tables/sale-tables.html',
        '/tables/sale-tables.html',
        '/tables/vehicle-tables.html',
        '/tables/advertisement-tables.html',
        '/sale.html',
        '/vehicle.html'
    ];

    for (const u of urls) {
        const res = await testUrl(u);
        console.log(`[${res.status === 200 ? 'OK' : 'FAIL'}] ${u} -> Status ${res.status} (${res.length || 0} bytes)`);
    }

    // Verify DOM structure of accounting-dashboard.html
    console.log('\nVerifying accounting-dashboard.html DOM structure and preserved columns...');
    const accHtml = fs.readFileSync(path.join(__dirname, '..', 'accounting-dashboard.html'), 'utf8');

    const assertions = [
        { label: 'ERP Shell Container present', pass: accHtml.includes('id="erp-sidebar-container"') },
        { label: 'ERP Navbar Container present', pass: accHtml.includes('id="erp-navbar-container"') },
        { label: 'Header title Dual Accounting & Financial Hub', pass: accHtml.includes('Dual Accounting &amp; Financial Hub') || accHtml.includes('Dual Accounting & Financial Hub') },
        { label: 'KPI Card 1 kpiInternalProfit', pass: accHtml.includes('id="kpiInternalProfit"') },
        { label: 'KPI Card 2 kpiGovVat', pass: accHtml.includes('id="kpiGovVat"') },
        { label: 'KPI Card 3 kpiOwnerPayables', pass: accHtml.includes('id="kpiOwnerPayables"') },
        { label: 'KPI Card 4 kpiPettyCash', pass: accHtml.includes('id="kpiPettyCash"') },
        { label: 'Tab Pill Buttons', pass: accHtml.includes('id="accountingTabs"') && accHtml.includes('tab-pill-btn') },
        { label: 'Tab 1 ourAccountTable preserved', pass: accHtml.includes('id="ourAccountTable"') },
        { label: 'Tab 2 govVatTable preserved', pass: accHtml.includes('id="govVatTable"') },
        { label: 'Tab 3 settlementsTable preserved', pass: accHtml.includes('id="settlementsTable"') },
        { label: 'Tab 4 pettyCashTable preserved', pass: accHtml.includes('id="pettyCashTable"') },
        { label: 'Search & Date filter toolbar', pass: accHtml.includes('id="accountingLedgerSearch"') && accHtml.includes('id="accountingDateFrom"') },
        { label: 'Excel export button', pass: accHtml.includes('id="accountingExportXlBtn"') }
    ];

    let allPassed = true;
    assertions.forEach(a => {
        console.log(`[${a.pass ? 'PASS' : 'FAIL'}] ${a.label}`);
        if (!a.pass) allPassed = false;
    });

    console.log(allPassed ? '\nALL AUDITS PASSED SUCCESSFULLY!' : '\nSOME AUDITS FAILED');
}

run();
