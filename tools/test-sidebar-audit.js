const fs = require('fs');
const path = require('path');

const sidebarHtml = fs.readFileSync(path.resolve(__dirname, '../components/sidebar.html'), 'utf8');
const loaderJs = fs.readFileSync(path.resolve(__dirname, '../assets/js/components/erp-shell-loader.js'), 'utf8');

const requiredItems = [
    { name: 'Dashboard', icon: 'fas fa-home' },
    { name: 'Vehicle Management', icon: 'fas fa-car' },
    { name: 'Customer & Leads', icon: 'fas fa-user-friends' },
    { name: 'Sales & Delivery', icon: 'fas fa-file-invoice' },
    { name: 'Ads Management', icon: 'fas fa-bullhorn' },
    { name: 'Accounts', icon: 'fas fa-coins' },
    { name: 'Insurance', icon: 'fas fa-shield-alt' },
    { name: 'Staff & Payroll', icon: 'fas fa-user' }
];

console.log('=== VERIFYING SIDEBAR IN components/sidebar.html ===');
requiredItems.forEach(item => {
    const hasName = sidebarHtml.includes(item.name);
    const hasIcon = sidebarHtml.includes(item.icon);
    console.log(`[${hasName && hasIcon ? 'PASS' : 'FAIL'}] Item "${item.name}" - Icon: ${item.icon} (Name: ${hasName}, Icon: ${hasIcon})`);
    if (!hasName || !hasIcon) process.exit(1);
});

console.log('\n=== VERIFYING SIDEBAR TEMPLATE IN assets/js/components/erp-shell-loader.js ===');
requiredItems.forEach(item => {
    const hasName = loaderJs.includes(item.name);
    const hasIcon = loaderJs.includes(item.icon);
    console.log(`[${hasName && hasIcon ? 'PASS' : 'FAIL'}] Item "${item.name}" - Icon: ${item.icon} (Name: ${hasName}, Icon: ${hasIcon})`);
    if (!hasName || !hasIcon) process.exit(1);
});

console.log('\n=== VERIFYING BRAND LOGO AND SWOOP ===');
const hasCarSwoop = sidebarHtml.includes('#f5a623') && loaderJs.includes('#f5a623');
const hasBrandText = sidebarHtml.includes('Sahara Motors') && loaderJs.includes('Sahara Motors');
const hasStaffPayroll = sidebarHtml.includes('Staff &amp; Payroll') && loaderJs.includes('Staff &amp; Payroll');
console.log(`[${hasCarSwoop ? 'PASS' : 'FAIL'}] Golden Car Swoop SVG (#f5a623)`);
console.log(`[${hasBrandText ? 'PASS' : 'FAIL'}] Sahara Motors Brand Text`);
console.log(`[${hasStaffPayroll ? 'PASS' : 'FAIL'}] Exact 'Staff & Payroll' label (not Staff & HR)`);

if (!hasCarSwoop || !hasBrandText || !hasStaffPayroll) process.exit(1);

console.log('\n=== ALL SIDEBAR VERIFICATIONS PASSED 100%! ===');
