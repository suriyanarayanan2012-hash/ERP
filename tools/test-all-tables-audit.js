const http = require('http');
const fs = require('fs');
const path = require('path');

const tables = [
    { file: 'tables/vehicle-tables.html', name: 'Vehicles Directory (Reference Standard)' },
    { file: 'tables/sale-tables.html', name: 'Sales Records Directory' },
    { file: 'tables/expense-tables.html', name: 'Daily Expense Ledger' },
    { file: 'tables/customer-tables.html', name: 'Customer Directory' },
    { file: 'tables/lead-tables.html', name: 'Leads Directory' },
    { file: 'tables/insurance-tables.html', name: 'Insurance Policy Directory' },
    { file: 'tables/salesperson-tables.html', name: 'Staff & HR Directory' },
    { file: 'tables/advertisement-tables.html', name: 'Campaign Management' },
    { file: 'tables/report-tables.html', name: 'Executive Reports Directory' },
    { file: 'tables/transaction-tables.html', name: 'Transaction Ledger & VAT Control' }
];

let totalChecks = 0;
let passedChecks = 0;
let failedChecks = [];

function check(label, condition) {
    totalChecks++;
    if (condition) {
        passedChecks++;
    } else {
        failedChecks.push(label);
        console.error(`  FAIL: ${label}`);
    }
}

async function fetchUrl(relPath) {
    try {
        const res = await fetch(`http://127.0.0.1:5503/${relPath}`);
        const body = await res.text();
        return { status: res.status, body };
    } catch (err) {
        return { status: 500, body: '', error: err.message };
    }
}

async function runAudit() {
    console.log('====================================================');
    console.log('   SAHARA MOTORS ERP - ALL TABLES AUDIT SUITE       ');
    console.log('====================================================\n');

    for (const t of tables) {
        console.log(`Auditing: ${t.name} (${t.file})...`);
        const fullPath = path.join(__dirname, '..', t.file);
        check(`${t.file} exists on disk`, fs.existsSync(fullPath));

        const content = fs.readFileSync(fullPath, 'utf8');

        // 1. HTTP 200 Check
        const res = await fetchUrl(t.file);
        check(`${t.file} returns HTTP 200`, res.status === 200);

        // 2. Sticky Navbar Container
        check(`${t.file} has #erp-navbar-container`, content.includes('id="erp-navbar-container"'));

        // 3. Sidebar Container
        check(`${t.file} has #erp-sidebar-container`, content.includes('id="erp-sidebar-container"'));

        // 4. Main content presence & 14px padding architecture (via erp-custom.css or inline)
        const hasContentWrapper = content.includes('<main class="content"');
        const hasCustomCss = content.includes('erp-custom.css') || content.includes('padding-left: 14px');
        check(`${t.file} has main content with 14px padding architecture`, hasContentWrapper && hasCustomCss);

        // 5. Header Container (Sales Header Standard)
        check(`${t.file} has .sales-header-container`, content.includes('sales-header-container'));

        // 6. Header Icon Box
        check(`${t.file} has header icon box`, content.includes('sales-header-icon-box') || content.includes('expense-header-icon-box'));

        // 7. Sahara Main Card
        check(`${t.file} has .sahara-main-card`, content.includes('sahara-main-card'));

        // 8. Sahara Records Table
        check(`${t.file} has .sahara-records-table`, content.includes('sahara-records-table'));

        // 9. Red Cancel Button standard (#dc2626 or .btn-cancel-red)
        if (content.includes('cancelButton') || content.includes('showCancelButton')) {
            const hasRedCancel = content.includes('#dc2626') || content.includes('btn-cancel-red');
            check(`${t.file} has red cancel button styling (#dc2626)`, hasRedCancel);
        }

        // 10. Excel Export Button
        check(`${t.file} has export to excel capability`, content.includes('Excel') || content.includes('excel'));

        // 11. No duplicate </body> or script-breaking live-server injection
        const bodyCount = (content.match(/<\/body>/gi) || []).length;
        check(`${t.file} has exactly one </body> tag (no live-server script break)`, bodyCount === 1);
        check(`${t.file} does not include legacy erp-table-enhancer.js`, !content.includes('erp-table-enhancer.js'));

        if (res.status === 200 && res.body) {
            const injIdx = res.body.indexOf('<!-- Code injected by live-server -->');
            const brokenInj = injIdx !== -1 && (res.body.slice(0, injIdx).match(/<script\b/gi) || []).length > (res.body.slice(0, injIdx).match(/<\/script>/gi) || []).length;
            check(`${t.file} live-server injection occurs cleanly outside <script>`, !brokenInj);
        }

        console.log(`  ✓ Completed checks for ${t.name}`);
    }

    console.log('\n====================================================');
    console.log(`TOTAL AUDIT CHECKS: ${totalChecks}`);
    console.log(`PASSED: ${passedChecks}`);
    console.log(`FAILED: ${failedChecks.length}`);
    console.log('====================================================');

    if (failedChecks.length > 0) {
        console.log('\nFailures:');
        failedChecks.forEach(f => console.log(' - ' + f));
        process.exit(1);
    } else {
        console.log('\n🎉 ALL 10 TABLE DIRECTORIES 100% COMPLIANT WITH VEHICLES DIRECTORY UI PATTERN!');
        process.exit(0);
    }
}

runAudit();
