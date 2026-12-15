const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const tablesDir = path.join(rootDir, 'tables');

const rootFiles = [
    'account-transaction.html',
    'advertisement.html',
    'bank-cash.html',
    'customer.html',
    'expenses.html',
    'index.html',
    'insurance.html',
    'notification.html',
    'payroll.html',
    'salesperson.html',
    'vat.html'
];

const tablesFiles = [
    'advertisement-tables.html',
    'customer-tables.html',
    'expense-tables.html',
    'insurance-tables.html',
    'lead-tables.html',
    'report-tables.html',
    'salesperson-tables.html',
    'transaction-tables.html',
    'vat-tables.html',
    'vehicle-tables.html'
];

function replaceSidebar(filePath, scriptSrc) {
    if (!fs.existsSync(filePath)) {
        console.log(`[SKIP] File not found: ${filePath}`);
        return false;
    }

    let content = fs.readFileSync(filePath, 'utf8');

    // Pattern to match legacy mobile navbar and legacy sidebarMenu
    const regex = /<nav class="navbar navbar-dark navbar-theme-primary[\s\S]*?<nav id="sidebarMenu"[\s\S]*?<\/nav>\s*(<main[\s\S]*)/i;

    if (regex.test(content)) {
        const replacement = `    <!-- Common Shell Component (Mobile Nav & Deep Navy Sidebar) -->\n    <div id="erp-sidebar-container"></div>\n    <script src="${scriptSrc}"></script>\n\n    $1`;
        content = content.replace(regex, replacement);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`[SUCCESS] Replaced legacy sidebar in ${path.basename(filePath)}`);
        return true;
    } else {
        console.log(`[WARN] Pattern did not match in ${path.basename(filePath)}`);
        return false;
    }
}

let count = 0;
rootFiles.forEach(file => {
    if (replaceSidebar(path.join(rootDir, file), 'assets/js/components/erp-shell-loader.js')) {
        count++;
    }
});

tablesFiles.forEach(file => {
    if (replaceSidebar(path.join(tablesDir, file), '../assets/js/components/erp-shell-loader.js')) {
        count++;
    }
});

console.log(`\nCompleted! Upgraded ${count} files with the canonical modern Sahara Motors shell.`);
