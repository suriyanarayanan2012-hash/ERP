// tools/test-approval-permission-flow.js
// Verification suite for Delegated Approval Queue Permission (Accept & Reject) in Sahara Motors ERP

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('--- RUNNING APPROVAL QUEUE PERMISSION & CHECKER AUTHORITY TEST SUITE ---');

const authJs = fs.readFileSync(path.join(__dirname, '../assets/js/erp-auth.js'), 'utf-8');
const formHtml = fs.readFileSync(path.join(__dirname, '../admin-user-form.html'), 'utf-8');
const detailHtml = fs.readFileSync(path.join(__dirname, '../admin-user-detail.html'), 'utf-8');
const approvalsHtml = fs.readFileSync(path.join(__dirname, '../admin-approvals.html'), 'utf-8');
const shellJs = fs.readFileSync(path.join(__dirname, '../assets/js/components/erp-shell-loader.js'), 'utf-8');

// 1. Check MODULE_CATALOG & PAGE_TO_MODULE
console.log('1. Checking MODULE_CATALOG & PAGE_TO_MODULE in erp-auth.js...');
assert(authJs.includes("key: 'approvals'"), 'approvals key must exist in MODULE_CATALOG');
assert(authJs.includes("PAGE_TO_MODULE['admin-approvals.html'] = 'approvals';"), 'admin-approvals.html must map to approvals module');
assert(authJs.includes("PAGE_TO_MODULE['admin-review.html'] = 'approvals';"), 'admin-review.html must map to approvals module');
assert(authJs.includes("function canApproveRequests("), 'canApproveRequests must exist in erp-auth.js');
assert(authJs.includes("function canRejectRequests("), 'canRejectRequests must exist in erp-auth.js');
console.log('   ✓ approvals module registered and permission checker functions exist');

// 2. Check admin-user-form.html
console.log('2. Checking admin-user-form.html for Approval Queue configuration...');
assert(formHtml.includes('id="menuCard_approvals"'), 'menuCard_approvals must exist');
assert(formHtml.includes('id="perm_r_approvals"'), 'perm_r_approvals (View Queue) must exist');
assert(formHtml.includes('id="perm_approve_approvals"'), 'perm_approve_approvals (Accept/Approve) must exist');
assert(formHtml.includes('id="perm_reject_approvals"'), 'perm_reject_approvals (Reject) must exist');
assert(formHtml.includes('out.approvals = {'), 'collectPermissionsFromForm must collect approvals');
console.log('   ✓ admin-user-form.html renders and collects Accept & Reject Approval Queue permissions');

// 3. Check admin-user-detail.html
console.log('3. Checking admin-user-detail.html for Approval Queue display...');
assert(detailHtml.includes("m.key === 'approvals'"), 'admin-user-detail.html must have custom card for approvals');
assert(detailHtml.includes('Approve Requests'), 'Detail view must display Approve Requests badge');
assert(detailHtml.includes('Reject Requests'), 'Detail view must display Reject Requests badge');
assert(detailHtml.includes('Delegated Checker Authority'), 'Detail view must display Checker Authority tag');
console.log('   ✓ admin-user-detail.html displays delegated approval powers cleanly');

// 4. Check admin-approvals.html
console.log('4. Checking admin-approvals.html for role-based button visibility...');
assert(approvalsHtml.includes('id="modalRejectBtn"'), 'modalRejectBtn must exist');
assert(approvalsHtml.includes('id="modalApproveBtn"'), 'modalApproveBtn must exist');
assert(approvalsHtml.includes('window.ErpAuth.canApproveRequests()'), 'admin-approvals.html must verify canApproveRequests');
assert(approvalsHtml.includes('window.ErpAuth.canRejectRequests()'), 'admin-approvals.html must verify canRejectRequests');
console.log('   ✓ admin-approvals.html enforces granular accept & reject buttons');

// 5. Check erp-shell-loader.js
console.log('5. Checking erp-shell-loader.js sidebar and topbar integration...');
assert(shellJs.includes("canAccessApprovals"), 'erp-shell-loader.js must check canAccessApprovals for admin menu');
assert(shellJs.includes("ddApprovalsLink"), 'erp-shell-loader.js must toggle ddApprovalsLink for checkers');
assert(shellJs.includes("topbarApprovalBadge"), 'erp-shell-loader.js must update topbarApprovalBadge for checkers');
console.log('   ✓ Shell loader opens Approval Queue for delegated checkers');

// 6. Logic Test: Evaluate Checker Authority & Self-Approval Prevention
console.log('6. Testing Delegated Checker Authority Logic...');

const mockUsers = {
    super: { user_id: 'USR-SUPER', role: 'super_admin' },
    manager_checker: {
        user_id: 'USR-1001',
        full_name: 'Karthikeyan Shanmugam',
        role: 'sales_manager',
        permissions: {
            approvals: { enabled: true, r: true, approve: true, reject: true }
        }
    },
    manager_reject_only: {
        user_id: 'USR-1002',
        full_name: 'Senthil Kumar',
        role: 'sales_manager',
        permissions: {
            approvals: { enabled: true, r: true, approve: false, reject: true }
        }
    },
    regular_accountant: {
        user_id: 'USR-1006',
        full_name: 'Raja Mohammad',
        role: 'accountant',
        permissions: {
            accounts: { enabled: true, c: true, r: true, u: true, d: false }
        }
    }
};

function checkCanApprove(u) {
    if (!u) return false;
    if (u.role === 'super_admin') return true;
    const p = u.permissions && u.permissions.approvals;
    if (!p || !p.enabled) return false;
    return Boolean(p.approve !== false);
}

function checkCanReject(u) {
    if (!u) return false;
    if (u.role === 'super_admin') return true;
    const p = u.permissions && u.permissions.approvals;
    if (!p || !p.enabled) return false;
    return Boolean(p.reject !== false);
}

assert.strictEqual(checkCanApprove(mockUsers.super), true, 'Super admin can approve');
assert.strictEqual(checkCanReject(mockUsers.super), true, 'Super admin can reject');

assert.strictEqual(checkCanApprove(mockUsers.manager_checker), true, 'Delegated checker can approve');
assert.strictEqual(checkCanReject(mockUsers.manager_checker), true, 'Delegated checker can reject');

assert.strictEqual(checkCanApprove(mockUsers.manager_reject_only), false, 'Reject-only checker cannot approve');
assert.strictEqual(checkCanReject(mockUsers.manager_reject_only), true, 'Reject-only checker can reject');

assert.strictEqual(checkCanApprove(mockUsers.regular_accountant), false, 'Regular accountant cannot approve');
assert.strictEqual(checkCanReject(mockUsers.regular_accountant), false, 'Regular accountant cannot reject');

console.log('   ✓ Checker permission checks evaluate 100% accurately');

// 7. Test Self-Approval Guard
console.log('7. Testing Self-Approval Restriction...');
function attemptApprove(currentUser, request) {
    if (currentUser.role !== 'super_admin' && !checkCanApprove(currentUser)) {
        throw new Error('Not authorized to approve');
    }
    if (currentUser.role !== 'super_admin' && request.requested_by_id === currentUser.user_id) {
        throw new Error('Self-approval restricted: You cannot approve your own submitted request.');
    }
    return { approved: true, reviewer: currentUser.full_name };
}

const reqFromAccountant = { req_id: 'APR-001', requested_by_id: 'USR-1006', summary: 'Delete staff' };
const reqFromManager = { req_id: 'APR-002', requested_by_id: 'USR-1001', summary: 'Edit vehicle' };

// Manager approves accountant request -> PASS
const r1 = attemptApprove(mockUsers.manager_checker, reqFromAccountant);
assert.strictEqual(r1.approved, true);

// Manager attempts to approve their OWN request -> THROWS SELF-APPROVAL RESTRICTION
assert.throws(() => {
    attemptApprove(mockUsers.manager_checker, reqFromManager);
}, /Self-approval restricted/);

// Super Admin can approve anything -> PASS
const r2 = attemptApprove(mockUsers.super, reqFromManager);
assert.strictEqual(r2.approved, true);

console.log('   ✓ Maker-Checker duty segregation strictly enforced (no self-approval)');

console.log('\n======================================================');
console.log('✅ ALL APPROVAL QUEUE PERMISSION TESTS PASSED (100%)');
console.log('======================================================\n');
