/**
 * Automated Verification Script: Tabs & DOM Safety
 * Verifies that tab switching in accounting-dashboard.html and admin-user-detail.html
 * does not trigger Bootstrap selector-engine null errors.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('=== Running Tab Switching & DOM Safety Verification ===\n');

// 1. Inspect accounting-dashboard.html
const accountingHtmlPath = path.join(__dirname, '..', 'accounting-dashboard.html');
const accountingHtml = fs.readFileSync(accountingHtmlPath, 'utf8');

console.log('1. Checking accounting-dashboard.html markup...');

// Check container has .nav class
const tabsContainerMatch = accountingHtml.match(/<ul[^>]+id=["']accountingTabs["'][^>]*>/i);
if (!tabsContainerMatch) {
    console.error('FAIL: #accountingTabs container not found as <ul id="accountingTabs">!');
    process.exit(1);
}
if (!tabsContainerMatch[0].includes('class=') || !tabsContainerMatch[0].includes('nav')) {
    console.error('FAIL: #accountingTabs must have .nav class to satisfy Bootstrap containers!');
    process.exit(1);
}
console.log('   [PASS] #accountingTabs is <ul class="nav nav-pills ..."> (Bootstrap safe container)');

// Check buttons do NOT have data-bs-toggle="pill"
const accountingTabsBlockMatch = accountingHtml.match(/<ul[^>]+id=["']accountingTabs["'][\s\S]*?<\/ul>/i);
if (!accountingTabsBlockMatch) {
    console.error('FAIL: Could not extract #accountingTabs block!');
    process.exit(1);
}
const tabsBlock = accountingTabsBlockMatch[0];
if (tabsBlock.includes('data-bs-toggle="pill"')) {
    console.error('FAIL: buttons still have data-bs-toggle="pill" which triggers selector-engine.js!');
    process.exit(1);
}
console.log('   [PASS] All tab buttons are free from data-bs-toggle="pill"');

// 2. Load accounting-dashboard.js into simulated DOM and test activateAccountingTab
console.log('\n2. Testing activateAccountingTab function execution...');
const jsPath = path.join(__dirname, '..', 'assets', 'js', 'accounting', 'accounting-dashboard.js');
const jsCode = fs.readFileSync(jsPath, 'utf8');

// Ensure no bootstrap.Tab.getOrCreateInstance remains in activateAccountingTab
if (jsCode.includes('bootstrap.Tab.getOrCreateInstance')) {
    console.error('FAIL: bootstrap.Tab.getOrCreateInstance still present in accounting-dashboard.js!');
    process.exit(1);
}
console.log('   [PASS] Bootstrap Tab instance call safely removed from activateAccountingTab');

// Create mock DOM for tab testing
const tabStates = {
    buttons: {
        'tab-our-account-btn': { active: false, target: '#tab-our-account' },
        'tab-gov-vat-btn': { active: true, target: '#tab-gov-vat' },
        'tab-settlements-btn': { active: false, target: '#tab-settlements' },
        'tab-petty-overheads-btn': { active: false, target: '#tab-petty-overheads' }
    },
    panes: {
        '#tab-our-account': { show: false, display: 'none' },
        '#tab-gov-vat': { show: true, display: 'block' },
        '#tab-settlements': { show: false, display: 'none' },
        '#tab-petty-overheads': { show: false, display: 'none' }
    }
};

const mockOtherElements = {
    'tab-our-account-item': { style: { display: 'none', setProperty: (k, v) => { mockOtherElements['tab-our-account-item'].style[k] = v; } } },
    'kpiOurProfitCard': { style: { display: 'none' } },
    'btnCompareLedgers': { style: { display: 'none' } },
    'vaultStatusIndicator': { style: { display: 'none' } }
};

const makeMockButton = (id) => ({
    id,
    getAttribute: (attr) => (attr === 'data-bs-target' ? tabStates.buttons[id].target : null),
    classList: {
        add: (cls) => { if (cls === 'active') tabStates.buttons[id].active = true; },
        remove: (cls) => { if (cls === 'active') tabStates.buttons[id].active = false; },
        contains: (cls) => (cls === 'active' ? tabStates.buttons[id].active : false)
    },
    style: { display: '', setProperty: (k, v) => {} },
    setAttribute: () => {}
});

const makeMockPane = (sel) => ({
    classList: {
        add: (cls) => { if (cls === 'active' || cls === 'show') tabStates.panes[sel].show = true; },
        remove: (cls) => { if (cls === 'active' || cls === 'show') tabStates.panes[sel].show = false; },
        contains: (cls) => (cls === 'active' || cls === 'show' ? tabStates.panes[sel].show : false)
    },
    style: {
        set display(v) { tabStates.panes[sel].display = v; },
        get display() { return tabStates.panes[sel].display; }
    }
});

const mockDoc = {
    getElementById: (id) => (tabStates.buttons[id] ? makeMockButton(id) : (mockOtherElements[id] || null)),
    querySelectorAll: (sel) => {
        if (sel === '#accountingTabs button') {
            return Object.keys(tabStates.buttons).map(id => makeMockButton(id));
        }
        if (sel === '#accountingTabContent .tab-pane') {
            return Object.keys(tabStates.panes).map(s => makeMockPane(s));
        }
        return [];
    },
    querySelector: (sel) => (tabStates.panes[sel] ? makeMockPane(sel) : null),
    addEventListener: () => {}
};

const sandbox = {
    window: {
        location: { hash: '', search: '', pathname: '/accounting-dashboard.html' },
        localStorage: { getItem: () => '[]', setItem: () => {} },
        sessionStorage: { getItem: () => null, setItem: () => {} },
        document: mockDoc,
        Swal: { fire: () => {} }
    },
    document: mockDoc,
    console: console,
    setTimeout: () => {}
};
sandbox.window.window = sandbox.window;

vm.createContext(sandbox);
vm.runInContext(jsCode, sandbox);

const activateTab = sandbox.window.activateAccountingTab;
assert(typeof activateTab === 'function', 'activateAccountingTab must be exposed to window');

// Test switching to each tab
const tabsToTest = [
    { id: 'tab-settlements-btn', target: '#tab-settlements' },
    { id: 'tab-petty-overheads-btn', target: '#tab-petty-overheads' },
    { id: 'tab-our-account-btn', target: '#tab-our-account' },
    { id: 'tab-gov-vat-btn', target: '#tab-gov-vat' }
];

tabsToTest.forEach(t => {
    const btn = makeMockButton(t.id);
    activateTab(btn);

    assert(tabStates.buttons[t.id].active === true, `Button #${t.id} must be active`);
    assert(tabStates.panes[t.target].show === true, `Target pane ${t.target} must be active`);
    assert(tabStates.panes[t.target].display === 'block', `Target pane ${t.target} display must be block`);

    // Ensure all other tabs are deactivated
    Object.keys(tabStates.buttons).forEach(otherId => {
        if (otherId !== t.id) {
            assert(tabStates.buttons[otherId].active === false, `Other button #${otherId} must be inactive`);
        }
    });

    console.log(`   [PASS] Tab #${t.id} activated cleanly -> Pane ${t.target} visible (display: block)`);
});

// 3. Verify admin-user-detail.html markup & tabs
console.log('\n3. Checking admin-user-detail.html markup & fallback tab handler...');
const adminUserHtmlPath = path.join(__dirname, '..', 'admin-user-detail.html');
const adminUserHtml = fs.readFileSync(adminUserHtmlPath, 'utf8');

const userTabsMatch = adminUserHtml.match(/<ul[^>]+id=["']userTabs["'][^>]*>/i);
if (!userTabsMatch) {
    console.error('FAIL: #userTabs not found in admin-user-detail.html!');
    process.exit(1);
}
if (!userTabsMatch[0].includes('nav')) {
    console.error('FAIL: #userTabs must have .nav class!');
    process.exit(1);
}
console.log('   [PASS] #userTabs has .nav class');

// Check that Resilient Tab Switcher Fallback is present in admin-user-detail.html
if (!adminUserHtml.includes('Resilient Tab Switcher Fallback')) {
    console.error('FAIL: Resilient Tab Switcher Fallback missing from admin-user-detail.html!');
    process.exit(1);
}
console.log('   [PASS] Resilient Tab Switcher Fallback present in admin-user-detail.html');

console.log('\n======================================================');
console.log('ALL TAB SWITCHING & DOM SAFETY CHECKS PASSED 100%!');
console.log('======================================================\n');
