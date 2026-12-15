/**
 * Automated Verification Script: Topbar Notification Bell & Dropdown Engine
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const shellLoaderPath = path.join(__dirname, '../assets/js/components/erp-shell-loader.js');
const cssPath = path.join(__dirname, '../css/erp-custom.css');

const shellJs = fs.readFileSync(shellLoaderPath, 'utf-8');
const cssContent = fs.readFileSync(cssPath, 'utf-8');

console.log('--- Verifying Topbar Notification Bell & Dropdown Implementation ---');

// 1. Check CSS isolation rules
assert.ok(cssContent.includes('#topbarApprovalBadge'), 'CSS must include #topbarApprovalBadge styles');
assert.ok(cssContent.includes('.topbar-bell-badge'), 'CSS must include .topbar-bell-badge styles');
assert.ok(cssContent.includes('#topbarApprovalBadge[data-count="0"]'), 'CSS must include rule to hide zero-count badges');
assert.ok(cssContent.includes('.topbar-notification-menu'), 'CSS must style the modern dropdown menu');
assert.ok(cssContent.includes('.topbar-notification-item'), 'CSS must style dropdown items');
console.log('✓ 1. CSS styling and zero-state hiding verified.');

// 2. Check HTML template in shell loader
assert.ok(shellJs.includes('topbarBellDropdownContainer'), 'Dropdown container must exist in shell loader');
assert.ok(shellJs.includes('topbarBellLink'), 'topbarBellLink must exist');
assert.ok(shellJs.includes('topbarApprovalBadge'), 'topbarApprovalBadge must exist');
assert.ok(shellJs.includes('topbar-bell-badge'), 'Badge must have topbar-bell-badge class');
assert.ok(shellJs.includes('topbarBellMenu'), 'Dropdown menu #topbarBellMenu must exist');
assert.ok(shellJs.includes('topbarMarkAllReadBtn'), 'Mark all read button must exist');
assert.ok(shellJs.includes('topbarNotificationList'), 'List container must exist');
assert.ok(shellJs.includes('topbarFooterApprovalsLink'), 'Footer approvals link must exist');
console.log('✓ 2. HTML template and dropdown structure verified.');

// 3. Check JS event handlers & logic
assert.ok(shellJs.includes('attachNotificationDropdownEvents'), 'attachNotificationDropdownEvents must exist');
assert.ok(shellJs.includes('populateNotificationDropdown'), 'populateNotificationDropdown must exist');
assert.ok(shellJs.includes('markAllNotificationsAsRead'), 'markAllNotificationsAsRead must exist');
assert.ok(shellJs.includes('refreshApprovalBadge'), 'refreshApprovalBadge must exist');
assert.ok(shellJs.includes('setProperty(\'display\', \'none\', \'important\')'), 'display: none !important must be set when count is 0');
assert.ok(shellJs.includes('setProperty(\'display\', \'inline-flex\', \'important\')'), 'display: inline-flex !important must be set when count > 0');
console.log('✓ 3. JS interactive functions and strict visibility control verified.');

// 4. Test simulated badge counting and zero-state behavior
const vm = require('vm');

const domElements = {
    topbarApprovalBadge: {
        attributes: {},
        style: {
            display: '',
            setProperty: function(prop, val) { this[prop] = val; }
        },
        setAttribute: function(name, val) { this.attributes[name] = val; },
        getAttribute: function(name) { return this.attributes[name]; },
        textContent: ''
    },
    topbarNotificationDropdownBadge: { textContent: '' },
    topbarBellLink: { addEventListener: () => {}, setAttribute: () => {} },
    topbarBellMenu: { style: { display: 'none' }, classList: { add: () => {}, remove: () => {} } },
    topbarMarkAllReadBtn: { addEventListener: () => {} },
    topbarNotificationList: { innerHTML: '', querySelectorAll: () => [] }
};

const mockDocument = {
    getElementById: (id) => domElements[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    head: { appendChild: () => {} }
};

const mockLocalStorage = {
    'notification_data': JSON.stringify([
        { id: 'NT-1', title: 'Ad repost', message: 'Repost required', read: false },
        { id: 'NT-2', title: 'Insurance due', message: 'Insurance due soon', read: false }
    ]),
    'sahara_approval_requests': JSON.stringify([
        { req_id: 'APR-101', summary: 'Delete staff STF-001', status: 'Pending', action: 'DELETE' }
    ])
};

const mockErpAuth = {
    isSuperAdmin: () => true,
    hasMenuAccess: () => true,
    canApproveRequests: () => true,
    getPendingApprovalCount: () => 1,
    getApprovals: () => [{ req_id: 'APR-101', summary: 'Delete staff STF-001', status: 'Pending', action: 'DELETE', maker_username: 'Raja' }]
};

const mockSaharaERP = {
    read: (key) => JSON.parse(mockLocalStorage[key] || '[]'),
    write: (key, val) => { mockLocalStorage[key] = JSON.stringify(val); }
};

const sandbox = {
    window: {
        ErpAuth: mockErpAuth,
        SaharaERP: mockSaharaERP,
        localStorage: {
            getItem: (k) => mockLocalStorage[k],
            setItem: (k, v) => { mockLocalStorage[k] = v; }
        }
    },
    document: mockDocument,
    console: console,
    localStorage: {
        getItem: (k) => mockLocalStorage[k],
        setItem: (k, v) => { mockLocalStorage[k] = v; }
    }
};

vm.createContext(sandbox);

// Extract the refreshApprovalBadge and populateNotificationDropdown function bodies
const extractSnippet = `
function getAppBaseUrl() { return ''; }
function getPathPrefixes() { return { root: '' }; }
${shellJs.slice(shellJs.indexOf('function refreshApprovalBadge()'), shellJs.indexOf('function ensureAuthAndApply()'))}
${shellJs.slice(shellJs.indexOf('function populateNotificationDropdown()'), shellJs.indexOf('// Ensure Font Awesome'))}
`;

vm.runInContext(extractSnippet, sandbox);

// Scenario A: When unread notifications (2) + pending approvals (1) = total 3
vm.runInContext('refreshApprovalBadge()', sandbox);
const badgeEl = domElements.topbarApprovalBadge;
console.log('Scenario A (Active alerts present):');
console.log('  Badge text:', badgeEl.textContent);
console.log('  data-count attribute:', badgeEl.getAttribute('data-count'));
console.log('  Badge display style:', badgeEl.style.display);

assert.strictEqual(badgeEl.textContent, '3', 'Badge must show 3 when 1 approval + 2 notifications exist');
assert.strictEqual(badgeEl.getAttribute('data-count'), '3');
assert.strictEqual(badgeEl.style.display, 'inline-flex');

// Scenario B: Populate dropdown content
vm.runInContext('populateNotificationDropdown()', sandbox);
const listHtml = domElements.topbarNotificationList.innerHTML;
console.log('Scenario B (Dropdown HTML content):');
assert.ok(listHtml.includes('Pending Approvals (1)'), 'Dropdown must show Pending Approvals section');
assert.ok(listHtml.includes('Delete staff STF-001'), 'Dropdown must show approval item summary');
assert.ok(listHtml.includes('System Alerts'), 'Dropdown must show System Alerts section');
assert.ok(listHtml.includes('Ad repost'), 'Dropdown must list active notifications');
console.log('✓ Dropdown renders approval and alert items with badges.');

// Scenario C: Mark all as read & zero pending approvals -> Zero state!
mockErpAuth.getPendingApprovalCount = () => 0;
mockErpAuth.getApprovals = () => [];
vm.runInContext('markAllNotificationsAsRead()', sandbox);

console.log('Scenario C (After Mark All Read & Zero Approvals):');
console.log('  Badge text:', badgeEl.textContent);
console.log('  data-count attribute:', badgeEl.getAttribute('data-count'));
console.log('  Badge display style:', badgeEl.style.display);

assert.strictEqual(badgeEl.textContent, '0');
assert.strictEqual(badgeEl.getAttribute('data-count'), '0');
assert.strictEqual(badgeEl.style.display, 'none');

// Scenario D: When notification list is completely empty -> Empty state message
mockLocalStorage['notification_data'] = '[]';
vm.runInContext('populateNotificationDropdown()', sandbox);
const emptyListHtml = domElements.topbarNotificationList.innerHTML;
assert.ok(emptyListHtml.includes('No new alerts'), 'Empty state message must render when 0 notifications');
console.log('✓ Zero-state verified: Badge completely hidden, empty state shown in dropdown when no alerts.');

console.log('================================================================');
console.log('✅ ALL NOTIFICATION BELL & DROPDOWN CHECKS PASSED (100%)');
console.log('================================================================');
