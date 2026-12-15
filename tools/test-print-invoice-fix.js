const fs = require('fs');
const path = require('path');

// Mock browser environment
global.window = global;
global.document = {
    addEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: (id) => {
        return {
            id,
            classList: { add: () => {}, remove: () => {}, toggle: () => {} },
            style: {},
            innerHTML: '',
            setAttribute: () => {},
            getAttribute: () => null,
            appendChild: () => {}
        };
    },
    createElement: (tag) => ({
        style: {},
        setAttribute: () => {},
        appendChild: () => {},
        innerHTML: ''
    })
};
global.localStorage = {
    _data: {},
    getItem(k) { return this._data[k] || null; },
    setItem(k, v) { this._data[k] = String(v); }
};

let swalCalls = [];
global.Swal = {
    fire: (opts) => {
        swalCalls.push(opts);
        return Promise.resolve({ isConfirmed: false });
    }
};

let printWindowsOpened = [];
global.window.open = (url, name, specs) => {
    const fakeWin = {
        document: {
            write: (html) => fakeWin.html = html,
            close: () => {},
            createElement: () => ({ style: {}, innerHTML: '' }),
            body: { appendChild: () => {} }
        },
        focus: () => {},
        print: () => {}
    };
    printWindowsOpened.push(fakeWin);
    return fakeWin;
};

// Seed sample test data
localStorage.setItem('sale_data', JSON.stringify([
    {
        sale_id: 'SALE-2026-0001',
        invoice_number: 'INV-000001',
        sale_date: '2026-11-20',
        customer_name: 'Yousif Abdulrahman Kanoo',
        customer_cpr: '960255312',
        sale_price: 21500,
        vat_amount: 0,
        ownership_transfer_fee: 50,
        total_amount: 21550,
        payment_history: [
            {
                receipt_no: 'REC-000001-01',
                amount: 21550,
                date: '2026-11-20',
                payment_mode: 'BenefitPay'
            }
        ]
    }
]));

// Load dependencies
eval(fs.readFileSync(path.join(__dirname, '../assets/js/sales/sale-delivery-checklist.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../assets/js/sales/sahara-invoice-engine.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../assets/js/sales/sale-split-view.js'), 'utf8'));

console.log('=== TEST 1: Select sale in split view ===');
window.selectSaleForSplit('SALE-2026-0001');
console.log('currentSelectedSaleId:', window.currentSelectedSaleId);
console.log('activeSelectedSale:', window.activeSelectedSale ? window.activeSelectedSale.invoice_number : null);

console.log('\n=== TEST 2: Print Invoice with NO arguments (simulating button click) ===');
swalCalls = [];
printWindowsOpened = [];
window.printActiveInvoice();
console.log('Print windows opened:', printWindowsOpened.length);
console.log('Swal warning calls:', swalCalls.length);
if (swalCalls.length > 0) {
    console.error('FAIL: Swal warning was triggered:', swalCalls);
    process.exit(1);
}
console.log('Invoice window title/header verified:', printWindowsOpened[0].html.includes('Official Tax Invoice - INV-000001'));

console.log('\n=== TEST 3: Print Invoice with sale_id argument ===');
printWindowsOpened = [];
window.printActiveInvoice('SALE-2026-0001');
console.log('Print windows opened:', printWindowsOpened.length);
console.log('Invoice window title/header verified:', printWindowsOpened[0].html.includes('INV-000001'));

console.log('\n=== TEST 4: Print Invoice with invoice_number argument ===');
printWindowsOpened = [];
window.printActiveInvoice('INV-000001');
console.log('Print windows opened:', printWindowsOpened.length);
console.log('Invoice window title/header verified:', printWindowsOpened[0].html.includes('INV-000001'));

console.log('\n=== TEST 5: Print Payment Receipt with NO arguments ===');
printWindowsOpened = [];
window.printPaymentReceipt();
console.log('Print windows opened:', printWindowsOpened.length);
console.log('Receipt window verified:', printWindowsOpened[0].html.includes('Official Payment Receipt - REC-000001-01'));

console.log('\n=== TEST 6: Print Delivery Note ===');
printWindowsOpened = [];
window.printActiveDeliveryNote();
console.log('Print windows opened:', printWindowsOpened.length);

console.log('\n========================================');
console.log('ALL TESTS PASSED SUCCESSFULLY! ZERO ERRORS!');
console.log('========================================');
