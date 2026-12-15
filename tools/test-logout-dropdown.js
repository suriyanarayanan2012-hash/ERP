const fs = require('fs');
const assert = require('assert');
const path = require('path');
const vm = require('vm');

console.log('=== Verifying Super Admin Credentials, Topbar Dropdown & Sidebar Logout ===\n');

// 1. Verify files exist and contain required markup
const rootDir = path.resolve(__dirname, '..');
const authJs = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'erp-auth.js'), 'utf8');
const shellJs = fs.readFileSync(path.join(rootDir, 'assets', 'js', 'components', 'erp-shell-loader.js'), 'utf8');
const navbarHtml = fs.readFileSync(path.join(rootDir, 'components', 'navbar.html'), 'utf8');
const sidebarHtml = fs.readFileSync(path.join(rootDir, 'components', 'sidebar.html'), 'utf8');
const loginHtml = fs.readFileSync(path.join(rootDir, 'login.html'), 'utf8');

// A. Super Admin credentials in login.html & erp-auth.js
assert(loginHtml.includes('admin123'), 'login.html must reference admin123');
assert(loginHtml.includes("value = 'admin'"), 'login.html fillDefaultAdmin must set admin');
assert(loginHtml.includes("value = 'admin123'"), 'login.html fillDefaultAdmin must set admin123');
console.log('[PASS] login.html configured with username: admin / password: admin123');

// B. Topbar User Dropdown markup & event listener
assert(navbarHtml.includes('id="topbarUserDropdownContainer"'), 'navbar.html missing #topbarUserDropdownContainer');
assert(navbarHtml.includes('id="topbarUserDropdownToggle"'), 'navbar.html missing #topbarUserDropdownToggle');
assert(navbarHtml.includes('id="topbarUserDropdownMenu"'), 'navbar.html missing #topbarUserDropdownMenu');
assert(navbarHtml.includes('id="topbarLogoutBtn"'), 'navbar.html missing #topbarLogoutBtn');
assert(navbarHtml.includes('Log Out'), 'navbar.html must have "Log Out" text');
console.log('[PASS] components/navbar.html contains complete interactive user profile dropdown & Log Out button');

// C. Sidebar Logout button
assert(sidebarHtml.includes('id="sidebarLogoutBtn"'), 'sidebar.html missing #sidebarLogoutBtn');
assert(sidebarHtml.includes('data-module="logout"'), 'sidebar.html missing data-module="logout"');
assert(sidebarHtml.includes('fa-sign-out-alt'), 'sidebar.html missing fa-sign-out-alt icon');
assert(sidebarHtml.includes('Log Out'), 'sidebar.html must have "Log Out" label');
console.log('[PASS] components/sidebar.html contains dedicated Log Out button with exit icon');

// D. Shell loader template matches
assert(shellJs.includes('topbarUserDropdownToggle'), 'erp-shell-loader.js missing topbarUserDropdownToggle');
assert(shellJs.includes('attachUserDropdownEvents'), 'erp-shell-loader.js missing attachUserDropdownEvents()');
assert(shellJs.includes('sidebarLogoutBtn'), 'erp-shell-loader.js missing sidebarLogoutBtn in SIDEBAR_TEMPLATE');
assert(shellJs.includes("mod === 'logout'"), 'erp-shell-loader.js must explicitly preserve logout button in sidebar');
console.log('[PASS] erp-shell-loader.js has standalone dropdown events & sidebar logout preservation');

// 2. Functional VM testing of Auth, Credentials, and Logout
const mockStorage = {};
const listeners = {};
const windowObj = {
    localStorage: {
        getItem(k) { return Object.prototype.hasOwnProperty.call(mockStorage, k) ? mockStorage[k] : null; },
        setItem(k, v) { mockStorage[k] = String(v); },
        removeItem(k) { delete mockStorage[k]; }
    },
    location: {
        href: 'http://localhost:5503/index.html',
        pathname: '/index.html',
        protocol: 'http:',
        origin: 'http://localhost:5503'
    },
    document: {
        querySelectorAll: () => [],
        getElementById: () => null,
        addEventListener: (event, fn) => {
            listeners[event] = listeners[event] || [];
            listeners[event].push(fn);
        }
    },
    addEventListener: () => {},
    dispatchEvent: () => true,
    CustomEvent: function(t, opt) { this.type = t; this.detail = opt ? opt.detail : null; }
};

const context = vm.createContext(windowObj);
windowObj.window = windowObj;
vm.runInContext(authJs, context);
const auth = context.window.ErpAuth;
assert(auth, 'ErpAuth must be exported to window');

(async () => {
    // Test 1: Login with admin / admin123
    console.log('\n--- Testing Authentication ---');
    const loginRes = await auth.login('admin', 'admin123');
    assert.strictEqual(loginRes.ok, true, 'Login with admin / admin123 must succeed');
    assert.strictEqual(loginRes.user.username, 'admin');
    assert.strictEqual(loginRes.user.role, 'super_admin');
    console.log('[PASS] Super Admin logged in successfully with admin / admin123');

    // Test 2: Verify Super Admin access and logout module access
    assert.strictEqual(auth.isSuperAdmin(), true, 'Must identify as Super Admin');
    assert.strictEqual(auth.hasMenuAccess('logout'), true, 'hasMenuAccess("logout") must be true');
    assert.strictEqual(auth.hasMenuAccess('admin'), true, 'Super Admin must have admin access');
    console.log('[PASS] Role and module permissions verified');

    // Test 3: Logout
    console.log('\n--- Testing Logout Flow ---');
    auth.logout();
    assert.strictEqual(mockStorage['erp_logged_out'], '1', 'Must set erp_logged_out flag');
    assert.strictEqual(mockStorage['erp_active_session'], undefined, 'Must remove active session');
    assert.strictEqual(auth.getCurrentUser(), null, 'getCurrentUser() must return null after logout');
    console.log('[PASS] Logout successfully invalidated session and set logout flag');

    // Test 4: Page guard after logout
    let redirectedTo = '';
    windowObj.location.href = 'http://localhost:5503/admin-users.html';
    windowObj.location.pathname = '/admin-users.html';
    // simulate redirect
    const guardRes = auth.applyPageGuard();
    assert.strictEqual(guardRes, false, 'applyPageGuard must block unauthenticated access');
    assert(windowObj.location.href.includes('login.html'), 'applyPageGuard must redirect unauthenticated user to login.html');
    console.log('[PASS] Page guard verified: unauthenticated user blocked and redirected to login.html');

    // Test 5: Re-login with admin / Sahara@2026 legacy
    const reloginRes = await auth.login('admin', 'Sahara@2026');
    assert.strictEqual(reloginRes.ok, true, 'Legacy password also accepted for backward compatibility');
    console.log('[PASS] Legacy password backward compatibility verified');

    console.log('\n======================================================');
    console.log('ALL SUPER ADMIN CREDENTIALS & LOGOUT TESTS PASSED 100%');
    console.log('======================================================');
})().catch(err => {
    console.error('[FAIL]', err);
    process.exit(1);
});
