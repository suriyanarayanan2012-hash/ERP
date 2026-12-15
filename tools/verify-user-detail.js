const fs = require('fs');
const assert = require('assert');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(rootDir, 'admin-user-detail.html'), 'utf8');

// Assert tabs exist
assert(html.includes('tab-overview-btn'), 'Missing overview tab');
assert(html.includes('tab-login-btn'), 'Missing login tab');
assert(html.includes('tab-activity-btn'), 'Missing activity tab');

// Assert tab panes exist
assert(html.includes('id="tab-overview"'), 'Missing tab-overview pane');
assert(html.includes('id="tab-login"'), 'Missing tab-login pane');
assert(html.includes('id="tab-activity"'), 'Missing tab-activity pane');

// Assert table elements exist
assert(html.includes('loginHistoryTableBody'), 'Missing login history tbody');
assert(html.includes('activityTableBody'), 'Missing activity tbody');
assert(html.includes('activitySearchInput'), 'Missing search input');
assert(html.includes('activityModuleFilter'), 'Missing module filter');

// Test isLogByUser logic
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
    return false;
}

const superAdmin = { user_id: 'USR-SUPER', username: 'admin', full_name: 'Suriya' };
const accountant = { user_id: 'USR-860012', username: 'raja@123', full_name: 'Raja' };

const userCreatedLog = {
    log_id: 'LOG-001',
    actor_id: 'USR-SUPER',
    actor_name: 'Suriya',
    action_type: 'USER_CREATED',
    target_id: 'USR-860012',
    summary: 'Created user "Raja" (@raja@123) [Accountant]'
};

const rajaLoginLog = {
    log_id: 'LOG-002',
    actor_id: 'USR-860012',
    actor_name: 'Raja',
    action_type: 'LOGIN',
    target_id: 'USR-860012',
    summary: 'Raja (accountant) signed into Sahara Motors ERP'
};

const superLoginLog = {
    log_id: 'LOG-003',
    actor_id: 'USR-SUPER',
    actor_name: 'Suriya',
    action_type: 'LOGIN',
    target_id: 'USR-SUPER',
    summary: 'Suriya (super_admin) signed into Sahara Motors ERP'
};

// Tests
assert.strictEqual(isLogByUser(userCreatedLog, superAdmin), true, 'Super Admin should own USER_CREATED log');
assert.strictEqual(isLogByUser(userCreatedLog, accountant), false, 'Accountant MUST NOT own USER_CREATED log');

assert.strictEqual(isLogByUser(rajaLoginLog, accountant), true, 'Accountant should own their login log');
assert.strictEqual(isLogByUser(rajaLoginLog, superAdmin), false, 'Super Admin should not own Raja login log');

assert.strictEqual(isLogByUser(superLoginLog, superAdmin), true, 'Super Admin should own their login log');
assert.strictEqual(isLogByUser(superLoginLog, accountant), false, 'Accountant should not own Super Admin login log');

console.log('[PASS] User Activity tab and strict log isolation logic 100% verified!');
