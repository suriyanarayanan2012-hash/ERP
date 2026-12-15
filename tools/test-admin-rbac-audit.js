/**
 * Sahara Motors ERP - Admin, RBAC, Activity Audit & Maker-Checker Verification Suite
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

console.log('=== Sahara Motors ERP: Admin & RBAC Audit ===\n');

// 1. JS Syntax Check
const jsFiles = [
    'assets/js/erp-auth.js',
    'assets/js/components/erp-shell-loader.js',
    'assets/js/erp-api.js'
];
for (const f of jsFiles) {
    new Function(read(f));
    console.log(`[PASS] Valid syntax: ${f}`);
}

// 2. UI Compliance & Live-Server Safety Check
const htmlPages = [
    'admin-users.html',
    'admin-approvals.html',
    'admin-audit-log.html',
    'login.html'
];
for (const page of htmlPages) {
    const html = read(page);
    const bodyClose = (html.match(/<\/body>/gi) || []).length;
    assert.strictEqual(bodyClose, 1, `${page} must contain exactly 1 </body> tag`);

    if (page !== 'login.html') {
        assert(html.includes('id="erp-sidebar-container"'), `${page} missing #erp-sidebar-container`);
        assert(html.includes('id="erp-navbar-container"'), `${page} missing #erp-navbar-container`);
        assert(html.includes('padding-left: 14px') && html.includes('padding-right: 14px'), `${page} missing 14px horizontal padding`);
        assert(html.includes('sales-header-container'), `${page} missing .sales-header-container`);
        assert(html.includes('sales-unified-toolbar'), `${page} missing .sales-unified-toolbar`);
        assert(html.includes('sahara-main-card'), `${page} missing .sahara-main-card`);
        assert(html.includes('sahara-records-table'), `${page} missing .sahara-records-table`);
        assert(html.includes('btn-cancel-red'), `${page} missing .btn-cancel-red cancel button`);
    } else {
        assert(html.includes('id="erpLoginForm"'), 'login.html missing #erpLoginForm');
    }
    console.log(`[PASS] UI compliance verified: ${page}`);
}

// 3. VM Functional Simulation of RBAC, Menu Selection & Maker-Checker
const mockStorage = {};
const listeners = {};
const windowObj = {
    localStorage: {
        getItem(k) { return Object.prototype.hasOwnProperty.call(mockStorage, k) ? mockStorage[k] : null; },
        setItem(k, v) { mockStorage[k] = String(v); },
        removeItem(k) { delete mockStorage[k]; }
    },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatchEvent(ev) { (listeners[ev.type] || []).forEach(fn => fn(ev)); },
    location: { pathname: '/admin-users.html', search: '', href: '' },
    CustomEvent: function (type, init) { this.type = type; this.detail = init ? init.detail : null; }
};
windowObj.window = windowObj;

const docObj = {
    addEventListener() {},
    querySelectorAll() { return []; },
    getElementById() { return null; },
    createElement() { return {}; },
    head: { appendChild() {} },
    body: { firstChild: null, insertBefore() {}, appendChild() {}, removeChild() {} }
};

const ctx = vm.createContext({
    window: windowObj,
    document: docObj,
    localStorage: windowObj.localStorage,
    CustomEvent: windowObj.CustomEvent,
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    parseFloat,
    parseInt,
    isNaN,
    setTimeout,
    clearTimeout
});

vm.runInContext(read('assets/js/erp-auth.js'), ctx);
const auth = windowObj.ErpAuth;
assert(auth, 'ErpAuth export missing');

// A. Bootstrap Super Admin
const superUser = auth.getCurrentUser();
assert.strictEqual(superUser.username, 'admin');
assert.strictEqual(superUser.role, 'super_admin');
assert.strictEqual(auth.isSuperAdmin(), true);
console.log('[PASS] Bootstrap Super Admin initialized successfully');

// B. Menu-First Access Check
assert.strictEqual(auth.hasMenuAccess('dashboard'), true);
assert.strictEqual(auth.hasMenuAccess('vehicles'), true);
assert.strictEqual(auth.hasMenuAccess('reports'), true);

// C. Create a custom staff user with selective menu access
const createdUser = vm.runInContext(`
    window.ErpAuth.saveUser({
        full_name: 'Khalid Salesman',
        username: 'khalid',
        email: 'khalid@saharamotors.bh',
        password: 'Password123!',
        role: 'sales_exec',
        status: 'Active',
        permissions: {
            dashboard: { enabled: true, r: true, c: false, u: false, d: false, x: false, gated: [] },
            vehicles: { enabled: true, r: true, c: false, u: false, d: false, x: true, gated: [] },
            customers: { enabled: true, r: true, c: true, u: true, d: false, x: true, gated: [] },
            sales: { enabled: true, r: true, c: true, u: true, d: true, x: true, gated: ['d'] },
            accounts: { enabled: false, r: false, c: false, u: false, d: false, x: false, gated: [] },
            reports: { enabled: false, r: false, c: false, u: false, d: false, x: false, gated: [] }
        }
    })
`, ctx);

(async () => {
    const kUser = await createdUser;
    assert.strictEqual(kUser.username, 'khalid');
    console.log('[PASS] Created user with menu-first permissions');

    // Simulate Login as Khalid
    const loginRes = await auth.login('khalid', 'Password123!');
    assert.strictEqual(loginRes.ok, true);
    assert.strictEqual(auth.isSuperAdmin(), false);

    // Verify Khalid has access to Sales, but NOT to Accounts or Reports
    assert.strictEqual(auth.hasMenuAccess('sales'), true, 'Khalid should have Sales menu access');
    assert.strictEqual(auth.hasMenuAccess('accounts'), false, 'Khalid should NOT have Accounts menu access');
    assert.strictEqual(auth.hasMenuAccess('reports'), false, 'Khalid should NOT have Reports menu access');
    assert.strictEqual(auth.can('sales', 'c'), true, 'Khalid can create sales');
    assert.strictEqual(auth.can('vehicles', 'd'), false, 'Khalid cannot delete vehicles');
    console.log('[PASS] Granular menu & CRUD permissions enforced');

    // D. Maker-Checker Workflow: Khalid attempts to delete a sale (Gated Action)
    mockStorage['sale_data'] = JSON.stringify([{ sale_id: 'SAL-999', customer_name: 'Test Customer' }]);
    const submitRes = auth.submitOrExecute({
        module: 'sales',
        action: 'd',
        action_label: 'DELETE_SALE',
        target_id: 'SAL-999',
        summary: 'Delete Sale Invoice #SAL-999',
        executor_key: 'delete_from_storage',
        payload: { storageKey: 'sale_data', idField: 'sale_id', recordId: 'SAL-999' }
    });

    assert.strictEqual(submitRes.executed, false, 'Gated action must NOT execute immediately');
    assert.strictEqual(submitRes.queued, true, 'Gated action must be queued for Super Admin approval');
    assert(submitRes.req && submitRes.req.req_id.startsWith('APR-'), 'Must generate APR request ID');

    // Verify record in sale_data is UNTOUCHED
    const salesBefore = JSON.parse(mockStorage['sale_data']);
    assert.strictEqual(salesBefore.length, 1, 'Sale data must remain untouched while pending');
    console.log('[PASS] Maker-Checker gated action intercepted & queued safely');

    // Switch back to Super Admin
    await auth.login('admin', 'admin123');
    assert.strictEqual(auth.isSuperAdmin(), true);
    assert.strictEqual(auth.getPendingApprovalCount(), 1);

    // Super Admin Approves
    const approved = auth.approveRequest(submitRes.req.req_id, 'Approved deletion per audit confirmation');
    assert.strictEqual(approved.status, 'Approved');

    // Now verify the deletion was executed atomically
    const salesAfter = JSON.parse(mockStorage['sale_data']);
    assert.strictEqual(salesAfter.length, 0, 'Approved deletion must be applied to target data');
    console.log('[PASS] Super Admin approval executed atomically and updated dataset');

    // E. Verify Audit Logs
    const logs = auth.getLogs();
    assert(logs.length >= 4, `Expected at least 4 audit logs, got ${logs.length}`);
    const approvalLog = logs.find(l => l.action_type === 'APPROVAL_GRANTED');
    assert(approvalLog, 'Missing APPROVAL_GRANTED audit log');
    console.log('[PASS] Activity Audit Log verified with full history');

    // 4. Live Server HTTP 200 Checks (if dev server active)
    try {
        const p1 = await fetch('http://127.0.0.1:5503/admin-users.html');
        assert.strictEqual(p1.status, 200);
        const p2 = await fetch('http://127.0.0.1:5503/admin-approvals.html');
        assert.strictEqual(p2.status, 200);
        const p3 = await fetch('http://127.0.0.1:5503/admin-audit-log.html');
        assert.strictEqual(p3.status, 200);
        const p4 = await fetch('http://127.0.0.1:5503/login.html');
        assert.strictEqual(p4.status, 200);
        const p5 = await fetch('http://127.0.0.1:5503/tables/admin-users.html');
        assert.strictEqual(p5.status, 200);
        console.log('[PASS] Live HTTP 200 verified on port 5503 for all Admin & Auth pages');
    } catch (e) {
        if (e.code === 'ECONNREFUSED' || (e.cause && e.cause.code === 'ECONNREFUSED')) {
            console.log('[INFO] Dev server not active on port 5503; skipping live HTTP test.');
        } else {
            throw e;
        }
    }

    console.log('\n========================================');
    console.log('ALL ADMIN & RBAC AUDIT CHECKS PASSED 100%!');
    console.log('========================================');
})().catch(err => {
    console.error('AUDIT FAILED:', err);
    process.exit(1);
});
