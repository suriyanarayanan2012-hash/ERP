/**
 * Automated Verification: Official Sahara Motors Logo Integration
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('--- Verifying Official Sahara Motors Logo Across the Project ---');

// 1. Check logo asset files
const brandLogoPath = path.join(__dirname, '../assets/img/brand/sahara-motors-logo.png');
const rootLogoPath = path.join(__dirname, '../assets/img/sahara-motors-logo.png');
assert.ok(fs.existsSync(brandLogoPath), 'assets/img/brand/sahara-motors-logo.png must exist');
assert.ok(fs.existsSync(rootLogoPath), 'assets/img/sahara-motors-logo.png must exist');
console.log('✓ 1. Logo image files verified in brand and img directories.');

// 2. Check erp-shell-loader.js (Sidebar & Mobile Navigation)
const shellPath = path.join(__dirname, '../assets/js/components/erp-shell-loader.js');
const shellContent = fs.readFileSync(shellPath, 'utf-8');
assert.ok(shellContent.includes('sahara-motors-logo.png'), 'erp-shell-loader.js must reference sahara-motors-logo.png');
assert.ok(shellContent.includes('sahara-official-logo'), 'erp-shell-loader.js must use sahara-official-logo class');
assert.ok(shellContent.includes('sahara-mobile-logo'), 'erp-shell-loader.js must use sahara-mobile-logo class');
console.log('✓ 2. Sidebar and mobile navbar logo integration verified.');

// 3. Check login.html
const loginPath = path.join(__dirname, '../login.html');
const loginContent = fs.readFileSync(loginPath, 'utf-8');
assert.ok(loginContent.includes('sahara-motors-logo.png'), 'login.html must reference sahara-motors-logo.png');
console.log('✓ 3. Login page logo verified.');

// 4. Check sahara-invoice-engine.js (Delivery Note, Payment Receipt & Tax Invoice)
const invoicePath = path.join(__dirname, '../assets/js/sales/sahara-invoice-engine.js');
const invoiceContent = fs.readFileSync(invoicePath, 'utf-8');
assert.ok(invoiceContent.includes('sahara-motors-logo.png'), 'sahara-invoice-engine.js must reference sahara-motors-logo.png');
console.log('✓ 4. Official Tax Invoice, Delivery Note & Receipt Voucher engine verified.');

// 5. Check erp-core.js (Receipt Vouchers & Print Dossiers)
const corePath = path.join(__dirname, '../assets/js/erp-core.js');
const coreContent = fs.readFileSync(corePath, 'utf-8');
assert.ok(coreContent.includes('sahara-motors-logo.png'), 'erp-core.js must reference sahara-motors-logo.png');
console.log('✓ 5. Core ERP receipt vouchers & master records verified.');

// 6. Check reports-hub.html
const reportsPath = path.join(__dirname, '../reports-hub.html');
const reportsContent = fs.readFileSync(reportsPath, 'utf-8');
assert.ok(reportsContent.includes('sahara-motors-logo.png'), 'reports-hub.html must reference sahara-motors-logo.png');
console.log('✓ 6. Reports Hub print header verified.');

// 7. Check css/erp-custom.css
const cssPath = path.join(__dirname, '../css/erp-custom.css');
const cssContent = fs.readFileSync(cssPath, 'utf-8');
assert.ok(cssContent.includes('.sahara-official-logo'), 'css/erp-custom.css must style .sahara-official-logo');
assert.ok(cssContent.includes('.sahara-mobile-logo'), 'css/erp-custom.css must style .sahara-mobile-logo');
console.log('✓ 7. CSS styling rules verified.');

// 8. Check generated favicons
const fav32 = path.join(__dirname, '../assets/img/favicon/favicon-32x32.png');
const fav16 = path.join(__dirname, '../assets/img/favicon/favicon-16x16.png');
assert.ok(fs.existsSync(fav32), 'favicon-32x32.png must exist');
assert.ok(fs.existsSync(fav16), 'favicon-16x16.png must exist');
console.log('✓ 8. Favicons verified.');

console.log('================================================================');
console.log('✅ ALL OFFICIAL LOGO INTEGRATIONS VERIFIED SUCCESSFULLY (100%)');
console.log('================================================================');
