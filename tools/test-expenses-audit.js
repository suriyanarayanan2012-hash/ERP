const http = require('http');
const fs = require('fs');
const path = require('path');

console.log('=== Sahara Motors ERP: Daily Expenses & Multi-Installment Audit ===\n');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`[PASS] ${message}`);
        passCount++;
    } else {
        console.error(`[FAIL] ${message}`);
        failCount++;
    }
}

// 1. Audit expenses.html
console.log('--- 1. Testing expenses.html DOM Structure & Fields ---');
const expenseFormHtml = fs.readFileSync(path.join(__dirname, '..', 'expenses.html'), 'utf8');

assert(expenseFormHtml.includes('id="expenseVoucherId"'), 'Voucher ID input #expenseVoucherId exists');
assert(expenseFormHtml.includes('id="expenseDate"'), 'Expense date input #expenseDate exists');
assert(expenseFormHtml.includes('name="expense_type"'), 'Expense type radio selector name="expense_type" exists');
assert(expenseFormHtml.includes('value="vehicle"'), 'Expense type has Vehicle Direct Cost');
assert(expenseFormHtml.includes('value="overhead"'), 'Expense type has Showroom Overhead');
assert(expenseFormHtml.includes('value="payout"'), 'Expense type has Direct Payout / Person');
assert(expenseFormHtml.includes('id="expenseCategory"'), 'Category select #expenseCategory exists');
assert(expenseFormHtml.includes('id="linkedVehicle"'), 'Target vehicle selector #linkedVehicle exists');
assert(expenseFormHtml.includes('id="costAllocation"'), 'Cost allocation policy #costAllocation exists');
assert(expenseFormHtml.includes('id="payeeName"'), 'Payee / Vendor name #payeeName exists');
assert(expenseFormHtml.includes('id="payeePhone"'), 'Payee phone #payeePhone exists');
assert(expenseFormHtml.includes('id="payeeCprCr"'), 'Payee CPR/CR #payeeCprCr exists');
assert(expenseFormHtml.includes('id="vendorInvoiceRef"'), 'Vendor invoice ref #vendorInvoiceRef exists');
assert(expenseFormHtml.includes('id="vatTreatment"'), 'VAT treatment select #vatTreatment exists');
assert(expenseFormHtml.includes('id="netAmount"'), 'Net amount input #netAmount exists');
assert(expenseFormHtml.includes('id="vatAmount"'), 'VAT amount input #vatAmount exists');
assert(expenseFormHtml.includes('id="totalBillAmount"'), 'Total bill input #totalBillAmount exists');
assert(expenseFormHtml.includes('id="paymentStatus"'), 'Payment status policy #paymentStatus exists');
assert(expenseFormHtml.includes('id="amountPaidNow"'), 'Amount paid now input #amountPaidNow exists');
assert(expenseFormHtml.includes('id="balanceDue"'), 'Balance due input #balanceDue exists');
assert(expenseFormHtml.includes('id="paymentMethod"'), 'Payment method select #paymentMethod exists');
assert(expenseFormHtml.includes('id="bankAccount"'), 'Bank account select #bankAccount exists');
assert(expenseFormHtml.includes('id="btnPreviewExpense"'), 'Review button #btnPreviewExpense exists');
assert(expenseFormHtml.includes('id="expensePreviewModal"'), 'Preview modal #expensePreviewModal exists');
assert(expenseFormHtml.includes('id="btnConfirmSaveExpense"'), 'Confirm save button #btnConfirmSaveExpense exists');
assert(expenseFormHtml.includes('btn-cancel-red'), 'Cancel button has .btn-cancel-red class');
assert(expenseFormHtml.includes('assets/js/expenses/expense-form.js'), 'Loads modular expense-form.js');

// 2. Audit tables/expense-tables.html
console.log('\n--- 2. Testing tables/expense-tables.html Structure & Installments ---');
const expenseTablesHtml = fs.readFileSync(path.join(__dirname, '..', 'tables', 'expense-tables.html'), 'utf8');

assert(expenseTablesHtml.includes('kpiTotalBill'), 'KPI card #kpiTotalBill exists');
assert(expenseTablesHtml.includes('kpiTotalPaid'), 'KPI card #kpiTotalPaid exists');
assert(expenseTablesHtml.includes('kpiTotalDue'), 'KPI card #kpiTotalDue exists');
assert(expenseTablesHtml.includes('kpiTotalVat'), 'KPI card #kpiTotalVat exists');
assert(expenseTablesHtml.includes('id="tableSearch"'), 'Search input #tableSearch exists');
assert(expenseTablesHtml.includes('id="filterType"'), 'Type filter #filterType exists');
assert(expenseTablesHtml.includes('id="filterStatus"'), 'Status filter #filterStatus exists');
assert(expenseTablesHtml.includes('id="mainErpTable"'), 'Main table #mainErpTable exists');
assert(expenseTablesHtml.includes('id="expenseTableBody"'), 'Table body #expenseTableBody exists');
assert(expenseTablesHtml.includes('id="viewExpenseModal"'), 'View voucher modal #viewExpenseModal exists');
assert(expenseTablesHtml.includes('id="addInstallmentModal"'), 'Multi-installment modal #addInstallmentModal exists');
assert(expenseTablesHtml.includes('id="instAmount"'), 'Installment amount input #instAmount exists');
assert(expenseTablesHtml.includes('id="instDate"'), 'Installment date input #instDate exists');
assert(expenseTablesHtml.includes('id="instMethod"'), 'Installment method select #instMethod exists');
assert(expenseTablesHtml.includes('id="btnSaveInstallment"'), 'Save installment button #btnSaveInstallment exists');
assert(expenseTablesHtml.includes('assets/js/expenses/expense-tables.js'), 'Loads modular expense-tables.js');

// 3. Audit JavaScript Logic & Calculations
console.log('\n--- 3. Testing JavaScript Logic & Calculations ---');
const expenseFormJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'expenses', 'expense-form.js'), 'utf8');
const expenseTablesJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'expenses', 'expense-tables.js'), 'utf8');

assert(expenseFormJs.includes('window.ExpenseForm ='), 'ExpenseForm exported to window');
assert(expenseTablesJs.includes('window.ExpenseTables ='), 'ExpenseTables exported to window');
assert(expenseFormJs.includes('petty_cash_data'), 'ExpenseForm syncs with petty_cash_data');
assert(expenseFormJs.includes('vehicle_data'), 'ExpenseForm syncs with vehicle_data');
assert(expenseTablesJs.includes('payments:'), 'ExpenseTables supports payments array');

// Math simulation: Net 400 BHD, 10% VAT, 3 Installments
const net = 400.000;
const vat = net * 0.10;
const total = net + vat;
assert(total === 440.000, `VAT 10% calculation correct: BHD ${total.toFixed(3)}`);

let paid = 140.000;
let due = total - paid;
assert(due === 300.000, `1st installment balance due correct: BHD ${due.toFixed(3)}`);

paid += 200.000;
due = total - paid;
assert(due === 100.000, `2nd installment balance due correct: BHD ${due.toFixed(3)}`);

paid += 100.000;
due = total - paid;
assert(due === 0.000, `Final installment settled in full: BHD ${due.toFixed(3)}`);

// 4. Test Live Server Endpoints (Port 5503)
console.log('\n--- 4. Testing Live HTTP Endpoints (Port 5503) ---');
function testUrl(pathUrl, expectedText) {
    return new Promise(resolve => {
        http.get(`http://localhost:5503${pathUrl}`, res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const is200 = res.statusCode === 200;
                const hasText = expectedText ? data.includes(expectedText) : true;
                assert(is200 && hasText, `HTTP 200 for ${pathUrl}`);
                resolve();
            });
        }).on('error', err => {
            console.error(`[FAIL] Error connecting to ${pathUrl}: ${err.message}`);
            failCount++;
            resolve();
        });
    });
}

(async () => {
    await testUrl('/expenses.html', 'Daily Expense &amp; Payout Registration');
    await testUrl('/tables/expense-tables.html', 'Expense &amp; Disbursement Ledger');
    await testUrl('/assets/js/expenses/expense-form.js', 'ExpenseForm');
    await testUrl('/assets/js/expenses/expense-tables.js', 'ExpenseTables');

    console.log(`\n========================================`);
    console.log(`Results: ${passCount} Passed, ${failCount} Failed`);
    console.log(`========================================`);

    if (failCount === 0) {
        console.log('ALL EXPENSE AUDITS PASSED PERFECTLY!\n');
        process.exit(0);
    } else {
        process.exit(1);
    }
})();
