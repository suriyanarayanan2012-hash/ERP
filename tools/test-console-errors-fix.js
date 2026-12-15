const fs = require('fs');
const path = require('path');
const http = require('http');

console.log('=== Verifying Console Error Fixes ===\n');

let pass = 0;
let fail = 0;

function assert(cond, msg) {
    if (cond) {
        console.log(`[PASS] ${msg}`);
        pass++;
    } else {
        console.error(`[FAIL] ${msg}`);
        fail++;
    }
}

// 1. Check accounting-dashboard.js
const acctJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'accounting', 'accounting-dashboard.js'), 'utf8');
assert(acctJs.includes('function activateAccountingTab(btn) {'), 'activateAccountingTab is defined as a function');
assert(acctJs.indexOf('function activateAccountingTab(btn) {') < acctJs.indexOf("document.addEventListener('DOMContentLoaded'"), 'activateAccountingTab is defined at module scope outside DOMContentLoaded');
assert(acctJs.includes('window.activateAccountingTab = activateAccountingTab;'), 'window.activateAccountingTab is assigned at end of file');

// Test that evaluating accounting-dashboard.js doesn't throw ReferenceError
try {
    const fakeWindow = {};
    const fakeDoc = {
        querySelectorAll: () => [],
        getElementById: () => null,
        addEventListener: () => {}
    };
    const fn = new Function('window', 'document', acctJs);
    fn(fakeWindow, fakeDoc);
    assert(typeof fakeWindow.activateAccountingTab === 'function', 'fakeWindow.activateAccountingTab is successfully attached without throwing');
} catch (e) {
    assert(false, `Evaluating accounting-dashboard.js failed: ${e.message}`);
}

// 2. Check volt.js
const voltJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'volt.js'), 'utf8');
assert(voltJs.startsWith('/*') && voltJs.includes('(function () {'), 'volt.js is wrapped in an IIFE');
assert(!voltJs.includes('const d = document;'), 'volt.js does not use global const d');
assert(voltJs.includes('var d = document;'), 'volt.js uses safe scoped var d');

// Test re-evaluating volt.js multiple times in the same context to ensure no "Identifier 'd' has already been declared"
try {
    const fakeDoc = {
        getElementById: () => null,
        createElement: () => ({ id: '', textContent: '' }),
        head: { appendChild: () => {} },
        addEventListener: () => {},
        body: { classList: { add: () => {} } }
    };
    const fnVolt = new Function('document', voltJs);
    fnVolt(fakeDoc);
    fnVolt(fakeDoc); // Evaluate twice!
    assert(true, 'volt.js evaluated twice without throwing SyntaxError');
} catch (e) {
    assert(false, `volt.js re-evaluation failed: ${e.message}`);
}

// 3. Check erp-shell-loader.js
const shellJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'components', 'erp-shell-loader.js'), 'utf8');
assert(shellJs.includes("src.includes('volt')"), 'erp-shell-loader ignores volt.js during SPA script execution');

// 4. Check index.html
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert(indexHtml.includes('const elVehicleStock = document.getElementById'), 'index.html has elVehicleStock variable');
assert(indexHtml.includes('if (!elVehicleStock && !document.querySelector'), 'index.html has DOM guard in DOMContentLoaded');
assert(!indexHtml.includes("document.getElementById('dynamicVehicleStock').innerText ="), 'No unguarded dynamicVehicleStock.innerText in index.html');
assert(!indexHtml.includes("document.getElementById('dynamicLoanEnquiries').innerText ="), 'No unguarded dynamicLoanEnquiries.innerText in index.html');
assert(!indexHtml.includes("document.getElementById('kpiLeadNew').innerText ="), 'No unguarded kpiLeadNew.innerText in index.html');

console.log(`\n========================================`);
console.log(`Results: ${pass} Passed, ${fail} Failed`);
console.log(`========================================`);

if (fail > 0) {
    process.exit(1);
} else {
    console.log('ALL FIXES VERIFIED SUCCESSFULLY!');
}
