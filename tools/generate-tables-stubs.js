const fs = require('fs');
const path = require('path');

const rootPages = [
    'index.html',
    'accounting-dashboard.html',
    'account-transaction.html',
    'advertisement.html',
    'bank-cash.html',
    'customer.html',
    'expenses.html',
    'insurance.html',
    'notification.html',
    'payroll.html',
    'sale.html',
    'salesperson.html',
    'vat.html',
    'vehicle.html'
];

const tablesDir = path.join(__dirname, '..', 'tables');
if (!fs.existsSync(tablesDir)) {
    fs.mkdirSync(tablesDir, { recursive: true });
}

rootPages.forEach(file => {
    const dest = path.join(tablesDir, file);
    // Don't overwrite if it has specific custom redirect (like vat.html which might point to accounting-dashboard)
    if (file === 'vat.html' && fs.existsSync(dest)) {
        return;
    }
    const content = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Redirecting to ${file}...</title>
    <meta http-equiv="refresh" content="0; url=../${file}">
    <script>
        window.location.replace("../${file}" + window.location.search + window.location.hash);
    </script>
</head>
<body>
    <p>Redirecting to <a href="../${file}">${file}</a>...</p>
</body>
</html>
`;
    fs.writeFileSync(dest, content, 'utf8');
    console.log('Created stub:', file);
});
console.log('All table stubs created successfully.');
