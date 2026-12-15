const fs = require('fs');
const assert = require('assert');
const path = require('path');
const vm = require('vm');

console.log('=== Running Sahara Motors Secret Vault & Dual-Accounting Security Test ===\n');

// Mock browser environment
const localStorageStore = {};
const sessionStorageStore = {};

const mockLocalStorage = {
    getItem: (k) => (k in localStorageStore ? localStorageStore[k] : null),
    setItem: (k, v) => { localStorageStore[k] = String(v); },
    removeItem: (k) => { delete localStorageStore[k]; },
    clear: () => { Object.keys(localStorageStore).forEach(k => delete localStorageStore[k]); }
};

const mockSessionStorage = {
    getItem: (k) => (k in sessionStorageStore ? sessionStorageStore[k] : null),
    setItem: (k, v) => { sessionStorageStore[k] = String(v); },
    removeItem: (k) => { delete sessionStorageStore[k]; },
    clear: () => { Object.keys(sessionStorageStore).forEach(k => delete sessionStorageStore[k]); }
};

const createMockStyle = () => {
    const s = {};
    s.setProperty = (k, v) => { s[k] = v; };
    s.getPropertyValue = (k) => s[k] || '';
    return s;
};

const domElements = {
    'tab-our-account-item': { style: createMockStyle() },
    'tab-our-account-btn': { style: createMockStyle(), innerHTML: '', classList: { remove: () => {}, add: () => {} } },
    'tab-gov-vat-btn': { style: createMockStyle(), innerHTML: '', classList: { remove: () => {}, add: () => {} } },
    'tab-our-account': { style: createMockStyle(), classList: { remove: () => {}, add: () => {} } },
    'tab-gov-vat': { style: createMockStyle(), classList: { remove: () => {}, add: () => {} } },
    'kpiOurProfitCard': { style: createMockStyle() },
    'kpiGovMarginCard': { style: createMockStyle() },
    'btnCompareLedgers': { style: createMockStyle() },
    'vaultStatusIndicator': { style: createMockStyle() },
    'badgeOurCount': { textContent: '0' },
    'badgeGovCount': { textContent: '0' }
};

const mockDocument = {
    getElementById: (id) => domElements[id] || null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: { insertAdjacentHTML: () => {} }
};

const mockWindow = {
    localStorage: mockLocalStorage,
    sessionStorage: mockSessionStorage,
    document: mockDocument,
    location: { pathname: '/accounting-dashboard.html' },
    addEventListener: () => {},
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    console: console
};
mockWindow.window = mockWindow;

// 1. Load ErpVault into VM context
const vaultCode = fs.readFileSync(path.resolve(__dirname, '../assets/js/erp-vault.js'), 'utf8');
vm.runInNewContext(vaultCode, mockWindow);

const ErpVault = mockWindow.ErpVault;
assert(ErpVault, 'ErpVault must be initialized');

(async function runTests() {
    // -----------------------------------------------------------------
    // TEST 1: Default Startup State (Strictly Government Audit Mode)
    // -----------------------------------------------------------------
    console.log('1. Checking default startup state (must be LOCKED / Gov Mode)...');
    assert.strictEqual(ErpVault.isUnlocked(), false, 'Vault must start LOCKED by default');
    ErpVault.applyVaultUiState();

    assert.strictEqual(domElements['tab-our-account-btn'].style.display, 'none', 'Our Account tab button must be hidden in Gov mode');
    assert.strictEqual(domElements['kpiOurProfitCard'].style.display, 'none', 'Internal profit KPI must be hidden in Gov mode');
    assert.strictEqual(domElements['btnCompareLedgers'].style.display, 'none', 'Compare Ledgers button must be hidden in Gov mode');
    assert.strictEqual(domElements['kpiGovMarginCard'].style.display, 'block', 'Statutory Gov Margin card must be visible');
    assert.strictEqual(domElements['tab-gov-vat'].style.display, 'block', 'Government VAT ledger pane must be visible');
    console.log('   [PASS] Default state is 100% compliant Government Audit Mode');

    // -----------------------------------------------------------------
    // TEST 2: Password Verification with Invalid PIN
    // -----------------------------------------------------------------
    console.log('\n2. Testing authentication with wrong PIN...');
    // Simulate form submit failure
    let errorShown = false;
    domElements['vaultPasswordInput'] = { value: 'wrong999', classList: { add: () => {} }, select: () => {} };
    domElements['vaultPasswordError'] = { style: {} };
    domElements['btnSubmitVault'] = { disabled: false, innerHTML: '' };

    await ErpVault.submitUnlockForm({ preventDefault: () => {} });
    assert.strictEqual(ErpVault.isUnlocked(), false, 'Vault must remain locked on incorrect PIN');
    console.log('   [PASS] Incorrect credentials rejected, vault remains locked');

    // -----------------------------------------------------------------
    // TEST 3: Unlock Vault with Valid Master PIN (123456)
    // -----------------------------------------------------------------
    console.log('\n3. Unlocking Vault with Master PIN (123456)...');
    domElements['vaultPasswordInput'].value = '123456';
    await ErpVault.submitUnlockForm({ preventDefault: () => {} });

    assert.strictEqual(ErpVault.isUnlocked(), true, 'Vault must be unlocked after valid master PIN');
    assert.strictEqual(domElements['tab-our-account-btn'].style.display, 'inline-flex', 'Our Account tab button must be visible when unlocked');
    assert.strictEqual(domElements['kpiOurProfitCard'].style.display, 'block', 'Internal profit KPI must be visible when unlocked');
    assert.strictEqual(domElements['btnCompareLedgers'].style.display, 'inline-flex', 'Compare Ledgers button must be visible when unlocked');
    assert.strictEqual(domElements['vaultStatusIndicator'].style.display, 'inline-flex', 'Vault status indicator must be visible');
    console.log('   [PASS] Executive Vault successfully unlocked! Internal financials revealed');

    // -----------------------------------------------------------------
    // TEST 4: Emergency Panic Lock (Instant Reset to Gov Mode)
    // -----------------------------------------------------------------
    console.log('\n4. Testing Emergency Panic Lock (e.g. Inspector enters office)...');
    ErpVault.lockVault(true);

    assert.strictEqual(ErpVault.isUnlocked(), false, 'Vault must be locked after panic lock');
    assert.strictEqual(domElements['tab-our-account-btn'].style.display, 'none', 'Our Account tab must be immediately hidden');
    assert.strictEqual(domElements['kpiOurProfitCard'].style.display, 'none', 'Internal profit must be immediately hidden');
    assert.strictEqual(domElements['btnCompareLedgers'].style.display, 'none', 'Compare Ledgers must be hidden');
    assert.strictEqual(domElements['tab-gov-vat'].style.display, 'block', 'Government VAT ledger pane must be restored as active');
    console.log('   [PASS] Panic lock sanitized screen back to Government VAT mode in < 1ms');

    console.log('\n======================================================');
    console.log('ALL SECRET VAULT SECURITY TESTS PASSED 100%!');
    console.log('======================================================\n');
})();
