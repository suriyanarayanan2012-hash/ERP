const fs = require('fs');
const assert = require('assert');
const path = require('path');
const vm = require('vm');

console.log('=== Running Full Maker-Checker & User Activity Tracking Simulation ===\n');

// Mock browser environment
const localStorageStore = {};
const mockLocalStorage = {
    getItem: (k) => (k in localStorageStore ? localStorageStore[k] : null),
    setItem: (k, v) => { localStorageStore[k] = String(v); },
    removeItem: (k) => { delete localStorageStore[k]; },
    clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); }
};

const domListeners = {};
const mockDocument = {
    head: { appendChild: () => {} },
    body: { appendChild: () => {} },
    createElement: () => ({ src: '', onload: () => {} }),
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener: (event, fn) => { domListeners[event] = fn; }
};

const mockWindow = {
    localStorage: mockLocalStorage,
    document: mockDocument,
    location: { href: '', search: '', pathname: '/tables/salesperson-tables.html' },
    console: console,
    Date: Date,
    JSON: JSON,
    Math: Math,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Swal: {
        fire: (opts) => {
            console.log('  [SweetAlert Fire]:', opts.title, opts.text || (typeof opts.html === 'string' ? opts.html.slice(0, 40) : ''));
            return Promise.resolve({ isConfirmed: true });
        }
    }
};
mockWindow.window = mockWindow;

// Load erp-auth.js into context
const authCode = fs.readFileSync(path.resolve(__dirname, '../assets/js/erp-auth.js'), 'utf8');
vm.runInNewContext(authCode, mockWindow);

const ErpAuth = mockWindow.ErpAuth;
assert(ErpAuth, 'ErpAuth must be initialized');

// Initialize dummy staff data
const initialStaff = [
    { staff_id: 'STF-001', name: 'Ahmed Al-Sayed', role: 'Sales Consultant', basic_salary: 450, allowances: 50 },
    { staff_id: 'STF-002', name: 'Fatima Al-Hassan', role: 'Showroom Assistant', basic_salary: 380, allowances: 40 }
];
mockLocalStorage.setItem('staff_data', JSON.stringify(initialStaff));
mockLocalStorage.setItem('salary_data', JSON.stringify([]));

// Initialize users
ErpAuth.getUsers(true);

(async function runTests() {
    // -------------------------------------------------------------
    // TEST 1: Accountant Logs In
    // -------------------------------------------------------------
    console.log('1. Logging in as Accountant (raja@123)...');
    const loginRes = await ErpAuth.login('raja@123', 'admin123');
    assert(loginRes.ok, 'Accountant login must succeed');
    const accountantUser = ErpAuth.getCurrentUser();
    assert.strictEqual(accountantUser.username, 'raja@123');
    assert.strictEqual(accountantUser.role, 'accountant');
    console.log('   [PASS] Logged in as:', accountantUser.full_name, '(@' + accountantUser.username + ')');

    // -------------------------------------------------------------
    // TEST 2: Accountant Attempts Staff Deletion (Maker-Checker Gated)
    // -------------------------------------------------------------
    console.log('\n2. Accountant initiates delete on Staff "Ahmed Al-Sayed" (STF-001)...');
    let onQueuedCalled = false;
    let directExecutionCalled = false;

    ErpAuth.guardAction({
        module: 'staff',
        action: 'd',
        target_id: 'STF-001',
        target_name: 'Ahmed Al-Sayed',
        summary: 'Delete Staff record "Ahmed Al-Sayed" (STF-001)',
        before_data: initialStaff[0],
        payload: { staff_id: 'STF-001', recordId: 'STF-001', name: 'Ahmed Al-Sayed' },
        executor_key: 'delete_staff',
        executeDirectFn: function() {
            directExecutionCalled = true;
        },
        onQueued: function(req) {
            onQueuedCalled = true;
            console.log('   [PASS] onQueued callback triggered with req ID:', req.req_id);
        }
    });

    assert.strictEqual(directExecutionCalled, false, 'Staff record MUST NOT be directly deleted by accountant');
    assert.strictEqual(onQueuedCalled, true, 'Deletion request MUST be queued for approval');

    // Verify staff record is still in storage!
    const staffAfterAttempt = JSON.parse(mockLocalStorage.getItem('staff_data'));
    assert(staffAfterAttempt.some(s => s.staff_id === 'STF-001'), 'Staff STF-001 must still exist in storage pending approval');
    console.log('   [PASS] Staff record STF-001 is preserved in storage pending Super Admin review');

    // -------------------------------------------------------------
    // TEST 3: Verify Audit Logs for Accountant's Action
    // -------------------------------------------------------------
    console.log('\n3. Verifying Accountant activity audit trail...');
    const allLogs = ErpAuth.getLogs(true);
    const rajaDeleteLog = allLogs.find(l => l.action_type === 'DELETE_REQUESTED' && l.target_id === 'STF-001');
    assert(rajaDeleteLog, 'Audit log must contain DELETE_REQUESTED for STF-001');
    assert.strictEqual(rajaDeleteLog.actor_name, 'raja@123', 'Actor name must match accountant username');
    console.log('   [PASS] Found audit log:', rajaDeleteLog.log_id, rajaDeleteLog.summary, 'Status:', rajaDeleteLog.status);

    // -------------------------------------------------------------
    // TEST 4: Accountant Attempts Staff Edit (Maker-Checker Gated)
    // -------------------------------------------------------------
    console.log('\n4. Accountant initiates edit on Staff "Fatima Al-Hassan" (STF-002)...');
    const updatedFatima = { ...initialStaff[1], basic_salary: 550 };
    let editQueued = false;

    ErpAuth.guardAction({
        module: 'staff',
        action: 'u',
        target_id: 'STF-002',
        target_name: 'Fatima Al-Hassan',
        summary: 'Update Staff record "Fatima Al-Hassan" (STF-002)',
        before_data: initialStaff[1],
        payload: { staff: updatedFatima },
        executor_key: 'update_staff',
        executeDirectFn: function() {
            throw new Error('Should not execute direct for accountant');
        },
        onQueued: function(req) {
            editQueued = true;
            console.log('   [PASS] Edit queued with req ID:', req.req_id);
        }
    });

    assert.strictEqual(editQueued, true, 'Staff edit MUST be queued for approval');
    const rajaEditLog = ErpAuth.getLogs(true).find(l => l.action_type === 'EDIT_REQUESTED' && l.target_id === 'STF-002');
    assert(rajaEditLog, 'Audit log must contain EDIT_REQUESTED for STF-002');
    console.log('   [PASS] Found audit log:', rajaEditLog.log_id, rajaEditLog.summary);

    // -------------------------------------------------------------
    // TEST 5: Verify User Detail Isolation Filter
    // -------------------------------------------------------------
    console.log('\n5. Testing admin-user-detail.html activity filter for Raja...');
    // Exact function from admin-user-detail.html
    function isLogByUser(l, u) {
        if (!l || !u) return false;
        const actorId = String(l.actor_id || '').trim().toLowerCase();
        const actorName = String(l.actor_name || '').trim().toLowerCase();
        const userId = String(u.user_id || '').trim().toLowerCase();
        const username = String(u.username || '').trim().toLowerCase();
        const fullName = String(u.full_name || '').trim().toLowerCase();

        if (actorId && actorId === userId) return true;
        if (actorName && (actorName === username || actorName === fullName)) return true;

        if (l.action_type === 'LOGIN' || l.action_type === 'LOGOUT') {
            const targetId = String(l.target_id || '').trim().toLowerCase();
            const summary = String(l.summary || '').trim().toLowerCase();
            if (targetId === userId || summary.startsWith(username + ' ') || summary.startsWith(fullName + ' ')) {
                return true;
            }
        }

        const summary = String(l.summary || '').trim().toLowerCase();
        if (summary.includes('@' + username) || summary.startsWith(username + ' ') || summary.startsWith(fullName + ' ')) {
            if (l.action_type !== 'USER_CREATED' && l.action_type !== 'USER_DELETED' && l.action_type !== 'USER_STATUS' && l.action_type !== 'PASSWORD_CHANGED') {
                return true;
            }
        }

        return false;
    }

    const rajaUser = { user_id: 'USR-860012', username: 'raja@123', full_name: 'Raja' };
    const rajaActivities = ErpAuth.getLogs(true).filter(l => isLogByUser(l, rajaUser));

    console.log(`   Found ${rajaActivities.length} activities for Raja:`);
    rajaActivities.forEach(a => console.log(`     - [${a.action_type}] ${a.summary} (by ${a.actor_name})`));

    assert(rajaActivities.some(a => a.action_type === 'LOGIN'), 'Raja must have login activity');
    assert(rajaActivities.some(a => a.action_type === 'DELETE_REQUESTED'), 'Raja must have DELETE_REQUESTED activity');
    assert(rajaActivities.some(a => a.action_type === 'EDIT_REQUESTED'), 'Raja must have EDIT_REQUESTED activity');
    console.log('   [PASS] All activities correctly attributed to Raja!');

    // -------------------------------------------------------------
    // TEST 6: Super Admin Reviews & Approves Staff Deletion
    // -------------------------------------------------------------
    console.log('\n6. Switching to Super Admin (admin / admin123)...');
    await ErpAuth.login('admin', 'admin123');
    const superAdminUser = ErpAuth.getCurrentUser();
    assert.strictEqual(superAdminUser.role, 'super_admin');

    const pendingApprovals = ErpAuth.getApprovals(true).filter(a => a.status === 'Pending');
    console.log(`   Super Admin sees ${pendingApprovals.length} pending approval request(s):`);
    pendingApprovals.forEach(p => console.log(`     - [${p.req_id}] ${p.action_label}: ${p.summary} (Requested by: ${p.requested_by_username})`));

    const deleteReq = pendingApprovals.find(p => p.target_id === 'STF-001');
    assert(deleteReq, 'Pending delete request for STF-001 must exist');

    console.log('\n   Super Admin approving request', deleteReq.req_id, '...');
    ErpAuth.approveRequest(deleteReq.req_id, 'Approved per phone authorization');

    // Verify record is now deleted from storage!
    const staffAfterApproval = JSON.parse(mockLocalStorage.getItem('staff_data'));
    assert(!staffAfterApproval.some(s => s.staff_id === 'STF-001'), 'STF-001 must now be deleted from storage after approval');
    console.log('   [PASS] Staff STF-001 successfully deleted from storage upon Super Admin approval!');

    // Verify approval log
    const approvalLog = ErpAuth.getLogs(true).find(l => l.action_type === 'APPROVAL_GRANTED' && l.target_id === deleteReq.req_id);
    assert(approvalLog, 'Audit log must record APPROVAL_GRANTED');
    console.log('   [PASS] Audit log recorded APPROVAL_GRANTED for Super Admin');

    // Verify maker's original audit log status synced to Approved!
    const updatedRajaDeleteLog = ErpAuth.getLogs(true).find(l => l.action_type === 'DELETE_REQUESTED' && l.target_id === 'STF-001');
    assert.strictEqual(updatedRajaDeleteLog.status, 'Approved', 'Original submission log status must sync to Approved');
    console.log('   [PASS] Maker original DELETE_REQUESTED log status synced to:', updatedRajaDeleteLog.status);

    // -------------------------------------------------------------
    // TEST 7: Super Admin Reviews & Rejects Staff Edit
    // -------------------------------------------------------------
    console.log('\n7. Super Admin rejects edit request on STF-002...');
    const editReq = ErpAuth.getApprovals(true).find(p => p.target_id === 'STF-002');
    assert(editReq, 'Pending edit request for STF-002 must exist');
    assert.strictEqual(editReq.status, 'Pending', 'Edit request must be Pending before rejection');

    ErpAuth.rejectRequest(editReq.req_id, 'Salary increment exceeds Q4 budget cap');

    // Verify approval request is rejected
    const rejectedReq = ErpAuth.getApprovals(true).find(p => p.req_id === editReq.req_id);
    assert.strictEqual(rejectedReq.status, 'Rejected', 'Request status must be Rejected');
    assert.strictEqual(rejectedReq.review_note, 'Salary increment exceeds Q4 budget cap');
    console.log('   [PASS] Approval request status is now Rejected with reason');

    // Verify maker's original audit log status synced to Rejected!
    const updatedRajaEditLog = ErpAuth.getLogs(true).find(l => l.action_type === 'EDIT_REQUESTED' && l.target_id === 'STF-002');
    assert.strictEqual(updatedRajaEditLog.status, 'Rejected', 'Original submission log status must sync to Rejected');
    assert.strictEqual(updatedRajaEditLog.review_note, 'Salary increment exceeds Q4 budget cap');
    console.log('   [PASS] Maker original EDIT_REQUESTED log status synced to:', updatedRajaEditLog.status);

    // -------------------------------------------------------------
    // TEST 8: Super Admin Direct Delete (No Approval Needed)
    // -------------------------------------------------------------
    console.log('\n8. Super Admin directly deletes remaining Staff STF-002...');
    let superDirectExecuted = false;

    ErpAuth.guardAction({
        module: 'staff',
        action: 'd',
        target_id: 'STF-002',
        target_name: 'Fatima Al-Hassan',
        summary: 'Delete Staff record "Fatima Al-Hassan" (STF-002)',
        before_data: initialStaff[1],
        payload: { staff_id: 'STF-002', recordId: 'STF-002' },
        executor_key: 'delete_staff',
        executeDirectFn: function() {
            superDirectExecuted = true;
            const cur = JSON.parse(mockLocalStorage.getItem('staff_data'));
            mockLocalStorage.setItem('staff_data', JSON.stringify(cur.filter(s => s.staff_id !== 'STF-002')));
        }
    });

    assert.strictEqual(superDirectExecuted, true, 'Super Admin delete MUST execute directly');
    const finalStaff = JSON.parse(mockLocalStorage.getItem('staff_data'));
    assert.strictEqual(finalStaff.length, 0, 'All staff deleted');
    console.log('   [PASS] Super Admin directly deleted STF-002 without queuing');

    console.log('\n======================================================');
    console.log('ALL MAKER-CHECKER & AUDIT TRAIL TESTS PASSED 100%!');
    console.log('======================================================\n');
})();
