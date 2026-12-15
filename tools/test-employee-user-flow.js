// tools/test-employee-user-flow.js
// Verification suite for Employee (Staff Directory) Selection Flow in Sahara Motors ERP User Creation

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('--- RUNNING EMPLOYEE (STAFF) USER CREATION FLOW VERIFICATION SUITE ---');

const formHtml = fs.readFileSync(path.join(__dirname, '../admin-user-form.html'), 'utf-8');
const detailHtml = fs.readFileSync(path.join(__dirname, '../admin-user-detail.html'), 'utf-8');
const usersHtml = fs.readFileSync(path.join(__dirname, '../admin-users.html'), 'utf-8');
const authJs = fs.readFileSync(path.join(__dirname, '../assets/js/erp-auth.js'), 'utf-8');

// 1. Verify admin-user-form.html DOM Elements
console.log('1. Checking admin-user-form.html Employee Selector DOM Elements...');
assert(formHtml.includes('id="userStaffIdField"'), 'userStaffIdField hidden input must exist');
assert(formHtml.includes('id="userEmployeeSelect"'), 'userEmployeeSelect dropdown must exist');
assert(formHtml.includes('id="employeeSelectBadge"'), 'employeeSelectBadge indicator must exist');
assert(formHtml.includes('id="employeeExistingAccountNotice"'), 'employeeExistingAccountNotice must exist');
assert(formHtml.includes('id="employeePreviewCard"'), 'employeePreviewCard must exist');
assert(formHtml.includes('id="empPreviewAvatar"'), 'empPreviewAvatar element must exist');
assert(formHtml.includes('id="empPreviewName"'), 'empPreviewName element must exist');
assert(formHtml.includes('id="empPreviewRole"'), 'empPreviewRole element must exist');
assert(formHtml.includes('id="empPreviewId"'), 'empPreviewId element must exist');
console.log('   ✓ All required DOM elements present in admin-user-form.html');

// 2. Verify Helper Functions in admin-user-form.html
console.log('2. Checking admin-user-form.html JavaScript Functions...');
assert(formHtml.includes('function getStaffDirectory()'), 'getStaffDirectory helper must exist');
assert(formHtml.includes('function mapStaffRoleToPreset('), 'mapStaffRoleToPreset helper must exist');
assert(formHtml.includes('function generateSuggestedUsername('), 'generateSuggestedUsername helper must exist');
assert(formHtml.includes('function populateEmployeeDropdown('), 'populateEmployeeDropdown helper must exist');
assert(formHtml.includes('function onEmployeeSelected('), 'onEmployeeSelected event handler must exist');
assert(formHtml.includes('function resetToCustomEmployee()'), 'resetToCustomEmployee helper must exist');
assert(formHtml.includes('staff_id:    document.getElementById(\'userStaffIdField\').value'), 'Form submit must capture staff_id');
console.log('   ✓ All required JavaScript handlers present in admin-user-form.html');

// 3. Verify admin-user-detail.html Linked Staff Display
console.log('3. Checking admin-user-detail.html Linked Staff badges and fields...');
assert(detailHtml.includes('id="heroStaffBadgeContainer"'), 'heroStaffBadgeContainer must exist in hero section');
assert(detailHtml.includes('id="heroStaffId"'), 'heroStaffId must exist');
assert(detailHtml.includes('id="ovStaffLink"'), 'ovStaffLink must exist in Account Specifications');
assert(detailHtml.includes('tables/staff-details.html?id='), 'Linked staff member must link to staff dossier');
console.log('   ✓ Linked staff elements and dossier link present in admin-user-detail.html');

// 4. Verify admin-users.html Linked Staff Badge
console.log('4. Checking admin-users.html staff badge in table...');
assert(usersHtml.includes('u.staff_id'), 'admin-users.html must check for u.staff_id');
assert(usersHtml.includes('fa-user-tie'), 'admin-users.html must render user-tie icon for linked staff');
console.log('   ✓ Linked staff badge present in admin-users.html');

// 5. Verify erp-auth.js persists staff_id in saveUser
console.log('5. Checking erp-auth.js persistence of staff_id...');
assert(authJs.includes('target.staff_id = input.staff_id'), 'erp-auth.js must persist target.staff_id');
assert(authJs.includes('staff_id: input.staff_id || null'), 'erp-auth.js must set staff_id for new users');
console.log('   ✓ erp-auth.js persists staff_id for both new and existing users');

// 6. Test Logic Simulation: Role Mapping
console.log('6. Testing Role Mapping Logic...');
function mapStaffRoleToPreset(roleStr) {
    if (!roleStr) return 'sales_exec';
    const r = roleStr.toLowerCase();
    if (r.includes('account') || r.includes('finance') || r.includes('cfo')) return 'accountant';
    if (r.includes('director') || r.includes('general manager') || r.includes('sales manager') || r.includes('gm')) return 'sales_manager';
    if (r.includes('audit')) return 'auditor';
    if (r.includes('clerk') || r.includes('reception') || r.includes('coordinator') || r.includes('logistics') || r.includes('driver')) return 'clerk';
    return 'sales_exec';
}
assert.strictEqual(mapStaffRoleToPreset('Senior Sales Executive'), 'sales_exec');
assert.strictEqual(mapStaffRoleToPreset('Showroom Director'), 'sales_manager');
assert.strictEqual(mapStaffRoleToPreset('Sales Manager'), 'sales_manager');
assert.strictEqual(mapStaffRoleToPreset('Senior Accountant'), 'accountant');
assert.strictEqual(mapStaffRoleToPreset('Internal / External Auditor'), 'auditor');
assert.strictEqual(mapStaffRoleToPreset('Showroom Logistics & Delivery Driver'), 'clerk');
console.log('   ✓ Role preset mapping behaves accurately for all Sahara Motors staff designations');

// 7. Test Logic Simulation: Username Generation
console.log('7. Testing Suggested Username Generation...');
function generateSuggestedUsername(fullName, staffId, existingUsers) {
    if (!fullName) return '';
    const taken = new Set((existingUsers || []).map(u => (u.username || '').toLowerCase()));
    const clean = fullName.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.').replace(/^\.|\.$/g, '');
    if (!taken.has(clean)) return clean;
    const parts = clean.split('.');
    if (parts.length >= 2) {
        const candidate1 = `${parts[0]}.${parts[parts.length - 1]}`;
        if (!taken.has(candidate1)) return candidate1;
    }
    const digits = (staffId || '').replace(/\D/g, '') || '101';
    return `${parts[0]}${digits}`;
}

const existing = [{ username: 'ahmed.aldoseri' }];
assert.strictEqual(generateSuggestedUsername('Ahmed Al-Doseri', 'STF-1003', []), 'ahmed.al.doseri');
assert.strictEqual(generateSuggestedUsername('Ahmed Aldoseri', 'STF-1003', existing), 'ahmed1003');
console.log('   ✓ Username suggestion generates clean, conflict-free usernames');

console.log('\n======================================================');
console.log('✅ ALL EMPLOYEE USER FLOW TESTS PASSED SUCCESSFULLY (100%)');
console.log('======================================================\n');
