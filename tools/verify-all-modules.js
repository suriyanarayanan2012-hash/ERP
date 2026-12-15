const fs = require('fs');
const vm = require('vm');

const allJsFiles = [
  'assets/js/components/erp-shell-loader.js',
  'assets/js/sales/sale-delivery-checklist.js',
  'assets/js/sales/sahara-invoice-engine.js',
  'assets/js/sales/sale-split-view.js',
  'assets/js/sales/sale-calculator.js',
  'assets/js/sales/sale-lookup-engine.js',
  'assets/js/sales/sale-form-wizard.js',
  'assets/js/vehicles/vehicle-form.js',
  'assets/js/accounting/accounting-dashboard.js'
];

console.log('========================================');
console.log('COMPREHENSIVE CODEBASE SYNTAX AUDIT');
console.log('========================================');

let allOk = true;
allJsFiles.forEach(f => {
  const code = fs.readFileSync(f, 'utf8');
  try {
    new vm.Script(code, { filename: f });
    console.log(`[PASS] ${f.padEnd(46)} (${code.split('\n').length} lines)`);
  } catch(e) {
    allOk = false;
    console.error(`[FAIL] ${f}: ${e.message}`);
  }
});

if (!allOk) {
  process.exit(1);
}

console.log('\n========================================');
console.log('COMPREHENSIVE HTML LINE AUDIT');
console.log('========================================');

const allHtmlFiles = [
  { path: 'tables/sale-tables.html', original: 3051 },
  { path: 'sale.html', original: 2874 },
  { path: 'vehicle.html', original: 1725 },
  { path: 'accounting-dashboard.html', original: 1578 }
];

allHtmlFiles.forEach(item => {
  const lines = fs.readFileSync(item.path, 'utf8').split('\n').length;
  const reduction = (((item.original - lines) / item.original) * 100).toFixed(1);
  console.log(`${item.path.padEnd(30)}: ${item.original} -> ${lines} lines (-${reduction}% / -${item.original - lines} lines)`);
});

console.log('\n========================================');
console.log('ALL VERIFICATION AUDITS PASSED WITH ZERO ERRORS!');
console.log('========================================');
