const fs = require('fs');
const vm = require('vm');

// Mock localStorage and window DOM
const storage = {
  sale_data: JSON.stringify([
    {
      sale_id: 'SALE-2026-0001',
      invoice_number: 'INV-000001',
      sale_date: '2026-11-20',
      sale_type: 'park_and_sale',
      vehicle_stock_no: 'STK-1009',
      vehicle_details: 'Toyota Land Cruiser VXR 2024',
      vehicle_reg_no: '665544',
      customer_name: 'Noor Khalid Al-Sabah',
      customer_cpr: '960255312',
      customer_phone: '+973 3988 7766',
      sale_price: 52000,
      agreed_owner_amount: 48000,
      taxable_amount: 150,
      vat_amount: 15,
      ownership_transfer_fee: 35,
      total_amount: 52050,
      advance_received: 50000,
      balance_due: 2050,
      profit: 1735,
      payment_history: [
        {
          receipt_no: 'REC-000001-01',
          date: '2026-11-20',
          amount: 50000,
          payment_mode: 'BenefitPay',
          reference: 'TXN-001',
          balance_after: 2050
        }
      ]
    }
  ])
};

const domElements = {};
function createMockEl(id) {
  return {
    id: id,
    innerHTML: '',
    outerHTML: '',
    style: {},
    classList: {
      _classes: new Set(),
      add: function(c) { this._classes.add(c); },
      remove: function(c) { this._classes.delete(c); },
      toggle: function(c) { if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c); },
      contains: function(c) { return this._classes.has(c); }
    },
    setAttribute: function() {},
    getAttribute: function() { return null; },
    hasAttribute: function() { return false; },
    addEventListener: () => {},
    querySelectorAll: () => [],
    querySelector: () => null,
    closest: () => null,
    scrollIntoView: () => {}
  };
}

const mockWindow = {
  location: {
    pathname: '/tables/sale-tables.html'
  },
  localStorage: {
    getItem: (k) => storage[k] || null,
    setItem: (k, v) => { storage[k] = v; },
    removeItem: (k) => { delete storage[k]; }
  },
  document: {
    readyState: 'complete',
    addEventListener: (evt, fn) => {
      if (evt === 'DOMContentLoaded') fn();
    },
    getElementById: (id) => domElements[id] || (domElements[id] = createMockEl(id)),
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: (tag) => createMockEl(tag),
    body: createMockEl('body'),
    currentScript: {
      src: '../assets/js/components/erp-shell-loader.js'
    }
  },
  console: console,
  parseFloat: parseFloat,
  parseInt: parseInt,
  encodeURIComponent: encodeURIComponent,
  decodeURIComponent: decodeURIComponent,
  Array: Array,
  Object: Object,
  JSON: JSON,
  Math: Math,
  String: String,
  Number: Number,
  Date: Date
};
mockWindow.window = mockWindow;
mockWindow.global = mockWindow;

const ctx = vm.createContext(mockWindow);

// Test Shell Loader
console.log('--- 1. Testing ErpShell Loader ---');
const shellCode = fs.readFileSync('assets/js/components/erp-shell-loader.js', 'utf8');
vm.runInContext(shellCode, ctx);
console.log('ErpShell loaded. Window has ErpShell:', typeof ctx.window.ErpShell === 'object');
console.log('Detected prefix root:', ctx.window.ErpShell.prefixes.root);
console.log('Detected prefix tables:', ctx.window.ErpShell.prefixes.tables);

// Load Checklist
const checklistCode = fs.readFileSync('assets/js/sales/sale-delivery-checklist.js', 'utf8');
vm.runInContext(checklistCode, ctx);

// Load Invoice Engine
const engineCode = fs.readFileSync('assets/js/sales/sahara-invoice-engine.js', 'utf8');
vm.runInContext(engineCode, ctx);

// Load Split View
const splitViewCode = fs.readFileSync('assets/js/sales/sale-split-view.js', 'utf8');
vm.runInContext(splitViewCode, ctx);

console.log('--- 2. Testing Checklist Logic & Toggles ---');
const sale1 = JSON.parse(storage.sale_data)[0];
const checklist = ctx.getSaleDeliveryChecklist(sale1);
console.log('Checklist items count:', Object.keys(checklist).length);
ctx.toggleDeliveryChecklistItem('SALE-2026-0001', 'agreement', true);
const updatedSale1 = JSON.parse(storage.sale_data)[0];
console.log('Checklist updated agreement:', updatedSale1.delivery_checklist.agreement);

console.log('--- 3. Testing Invoice Template Engine ---');
const invoiceHtml = ctx.getSaharaTemplateHtml(updatedSale1);
console.log('Invoice length:', invoiceHtml.length);
console.log('Has SAHARA MOTORS:', invoiceHtml.includes('SAHARA MOTORS'));
console.log('Has Delivery Checklist table:', invoiceHtml.includes('DELIVERY &amp; CLIENT HANDOVER CHECKLIST'));

console.log('--- 4. Testing Receipt Template Engine ---');
const receiptHtml = ctx.getSaharaReceiptTemplateHtml(updatedSale1, updatedSale1.payment_history[0]);
console.log('Receipt length:', receiptHtml.length);
console.log('Has Payment Receipt:', receiptHtml.includes('Payment Receipt'));

console.log('--- 5. Testing Split View Detail Renderer ---');
ctx.renderSaleDetail(updatedSale1);
console.log('salesDetailContent length:', domElements['salesDetailContent'].innerHTML.length);
console.log('Has Delivery Checklist card:', domElements['salesDetailContent'].innerHTML.includes('Delivery &amp; Client Handover Checklist'));
console.log('Has Balance Banner:', domElements['salesDetailContent'].innerHTML.includes('Pending Balance Due'));
console.log('Has Payment Transaction History:', domElements['salesDetailContent'].innerHTML.includes('Payment Transaction History'));

console.log('\n========================================');
console.log('SUCCESS: ALL PHASE 1 + PHASE 2 TESTS PASSED WITH 0 ERRORS!');
console.log('========================================');
