const fs = require('fs');

console.log('=== VERIFYING ZERO-STATE FOR ALERTS & PERFORMANCE ===');

// 1. Check erp-core.js
const coreJs = fs.readFileSync('assets/js/erp-core.js', 'utf8');
const hasVh102 = coreJs.includes('VH-102');
console.log('1. erp-core.js:');
console.log('   - Static alerts (VH-102): ' + (hasVh102 ? 'FOUND (ERROR)' : 'NONE (CLEAN)'));

// 2. Check index.html
const indexHtml = fs.readFileSync('index.html', 'utf8');
const hasVh102InIndex = indexHtml.includes('VH-102');
console.log('2. index.html:');
console.log('   - Alerts hardcoded: ' + (hasVh102InIndex ? 'FOUND (ERROR)' : 'NONE (CLEAN)'));
console.log('   - perfVehicle default: ' + (indexHtml.includes('id="perfVehicle" style="font-size: 13.5px;">0%') ? '0% (CLEAN)' : 'NOT 0%'));
console.log('   - perfCustomer default: ' + (indexHtml.includes('id="perfCustomer" style="font-size: 13.5px;">0%') ? '0% (CLEAN)' : 'NOT 0%'));
console.log('   - perfLead default: ' + (indexHtml.includes('id="perfLead" style="font-size: 13.5px;">0%') ? '0% (CLEAN)' : 'NOT 0%'));
console.log('   - perfAdCoverage default: ' + (indexHtml.includes('id="perfAdCoverage" style="font-size: 13.5px;">0%') ? '0% (CLEAN)' : 'NOT 0%'));

// 3. Check shell loader version
const shellJs = fs.readFileSync('assets/js/components/erp-shell-loader.js', 'utf8');
console.log('3. Shell Loader version: ' + shellJs.match(/var CURRENT_VERSION = '([^']+)';/)[1]);

// 4. Master functional tests
const { execSync } = require('child_process');
const testOutput = execSync('node tools/run-all-functional-tests.js').toString();
console.log('4. Master Test Suite status: ' + (testOutput.includes('SUCCESS - ALL 34 FLOWS VERIFIED OPERATIONAL') ? 'ALL 34 PASSED (100%)' : 'FAIL'));
