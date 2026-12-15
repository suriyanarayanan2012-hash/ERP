/**
 * Automated Verification Script: Business Overview Date & Month Filter Engine
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const indexHtmlPath = path.join(__dirname, '../index.html');
const content = fs.readFileSync(indexHtmlPath, 'utf-8');

console.log('--- Verifying Business Overview Date & Month Filter Engine ---');

// 1. Check all elements exist
assert.ok(content.includes('id="globalMonthFilter"'), 'globalMonthFilter must exist');
assert.ok(content.includes('id="globalStartDateFilter"'), 'globalStartDateFilter must exist');
assert.ok(content.includes('id="globalEndDateFilter"'), 'globalEndDateFilter must exist');
assert.ok(content.includes('renderDashboard('), 'renderDashboard function must exist');

// 2. Check dynamic month regex and last-day calculation
assert.ok(content.includes('/^\\d{4}-\\d{2}$/'), 'Universal YYYY-MM month parser must exist');
assert.ok(content.includes('new Date(y, m, 0).getDate()'), 'Dynamic last day of month computation must exist');

// 3. Check bi-directional sync
assert.ok(content.includes('handleCustomDateInput'), 'handleCustomDateInput bi-directional sync handler must exist');

// 4. Check dealership lead filtering rules (created in range, followup in range, or active pipeline)
assert.ok(content.includes('createdInRange'), 'Leads created in range check must exist');
assert.ok(content.includes('followupInRange'), 'Follow-up scheduled in range check must exist');
assert.ok(content.includes('activeDuringPeriod'), 'Active showroom pipeline during period check must exist');

// 5. Check dynamic chart bucketing
assert.ok(content.includes('Jan\', \'Feb\', \'Mar'), '12-month graph bucketing must exist');
assert.ok(content.includes('Week 1\', \'Week 2\', \'Week 3\', \'Week 4'), 'Weekly graph bucketing must exist');

// 6. Check empty states
assert.ok(content.includes('No advertising campaigns found for the selected period'), 'Ad table empty state must exist');
assert.ok(content.includes('No transactions recorded for the selected period'), 'Transaction table empty state must exist');
assert.ok(content.includes('No upcoming follow-ups scheduled for the selected period'), 'Follow-up table empty state must exist');

console.log('✓ Script source checks passed.');

// 7. Extract and execute renderDashboard logic in node sandbox to verify numeric correctness
const vm = require('vm');

const mockStorage = {};
const mockWindow = {
    Chartist: {
        Line: function (selector, data, options) {
            mockWindow.lastChartData = data;
        },
        Interpolation: {
            cardinal: () => () => {}
        }
    }
};

const domElements = {
    dynamicVehicleStock: { innerText: '' },
    dynamicVehicleStockVal: { innerText: '' },
    dynamicActiveAds: { innerText: '' },
    dynamicAdBudgetLeads: { innerText: '' },
    dynamicLeads: { innerText: '' },
    dynamicLeadSubtext: { innerText: '' },
    dynamicPendingDeliveries: { innerText: '' },
    kpiLeadNew: { innerText: '' },
    kpiLeadFollowup: { innerText: '' },
    kpiLeadNegotiation: { innerText: '' },
    kpiLeadConverted: { innerText: '' },
    kpiOverdueFollowups: { innerText: '' },
    kpiAdAttributedLeads: { innerText: '' },
    dashboardAdsTable: { innerHTML: '' },
    dashboardTxnTable: { innerHTML: '' },
    dashboardFollowupTable: { innerHTML: '' },
    dashboardAlertFeed: { innerHTML: '' },
    perfVehicle: { innerText: '' },
    perfVehicleBar: { style: { width: '' } },
    perfCustomer: { innerText: '' },
    perfCustomerBar: { style: { width: '' } },
    perfLead: { innerText: '' },
    perfLeadBar: { style: { width: '' } },
    perfAdCoverage: { innerText: '' },
    perfAdCoverageBar: { style: { width: '' } },
    globalMonthFilter: { value: '2026-11', addEventListener: () => {} },
    globalStartDateFilter: { value: '2026-11-01', addEventListener: () => {} },
    globalEndDateFilter: { value: '2026-11-30', addEventListener: () => {} }
};

const mockDocument = {
    getElementById: (id) => domElements[id] || null,
    querySelector: (sel) => (sel === '.ct-chart-sales-value' ? {} : null),
    addEventListener: () => {}
};

const mockSaharaERP = {
    read: (key) => mockStorage[key] || [],
    write: (key, val) => { mockStorage[key] = val; },
    renderNotificationBell: () => {}
};

// Extract JS body inside DOMContentLoaded wrapped in a function so top-level return is valid
const scriptMatch = content.match(/document\.addEventListener\('DOMContentLoaded', function \(\) \{([\s\S]*?)\}\);[\s\r\n]*<\/script>/);
assert.ok(scriptMatch, 'DOMContentLoaded handler extracted');

const sandbox = {
    document: mockDocument,
    window: mockWindow,
    SaharaERP: mockSaharaERP,
    console: console,
    Chartist: mockWindow.Chartist
};

vm.createContext(sandbox);
vm.runInContext(`
let renderDashboardFunc;
(function() {
    ${scriptMatch[1].replace('function renderDashboard(', 'renderDashboardFunc = function(')}
})();
function renderDashboard(m, s, e) {
    return renderDashboardFunc(m, s, e);
}
`, sandbox);

console.log('✓ Dashboard script executed without runtime errors in Node VM.');

// Verify initial render (November 2026)
console.log('Checking November 2026 initial state:');
console.log('  Vehicle Stock:', domElements.dynamicVehicleStock.innerText);
console.log('  Active Ads:', domElements.dynamicActiveAds.innerText);
console.log('  Total Leads:', domElements.dynamicLeads.innerText);
console.log('  Active Follow-ups subtext:', domElements.dynamicLeadSubtext.innerText);

assert.ok(parseInt(domElements.dynamicVehicleStock.innerText) >= 8, 'Vehicle stock must be >= 8 units');
assert.ok(parseInt(domElements.dynamicActiveAds.innerText) >= 4, 'Active campaigns must be >= 4');
assert.ok(parseInt(domElements.dynamicLeads.innerText) >= 6, 'Total leads must be >= 6 in November');
assert.ok(parseInt(domElements.dynamicLeadSubtext.innerText.replace(/\D/g, '')) >= 5, 'Active followups must be >= 5');

// Test Case: Single-day selection (2026-11-21 to 2026-11-21) - User's exact screenshot scenario!
console.log('\nTesting User Scenario: Single Day 2026-11-21 to 2026-11-21:');
vm.runInContext("renderDashboard('custom', '2026-11-21', '2026-11-21')", sandbox);
console.log('  Total Leads on 2026-11-21:', domElements.dynamicLeads.innerText);
console.log('  Active Follow-ups on 2026-11-21:', domElements.dynamicLeadSubtext.innerText);
console.log('  Active Ads on 2026-11-21:', domElements.dynamicActiveAds.innerText);
console.log('  Vehicle Stock on 2026-11-21:', domElements.dynamicVehicleStock.innerText);

assert.ok(parseInt(domElements.dynamicLeads.innerText) > 0, 'Total leads must NEVER be 0 enquiries when active pipeline exists on 2026-11-21');
assert.ok(parseInt(domElements.dynamicLeadSubtext.innerText.replace(/\D/g, '')) > 0, 'Active follow-ups must NEVER be 0 on 2026-11-21');

// Test Case: October 2026 selection
console.log('\nTesting October 2026 (2026-10-01 to 2026-10-31):');
vm.runInContext("renderDashboard('2026-10', '2026-10-01', '2026-10-31')", sandbox);
console.log('  Total Leads in Oct:', domElements.dynamicLeads.innerText);
console.log('  Active Ads in Oct:', domElements.dynamicActiveAds.innerText);
assert.ok(parseInt(domElements.dynamicLeads.innerText) >= 2, 'October must show October leads');

// Test Case: All Months
console.log('\nTesting All Months (2026-01-01 to 2026-12-31):');
vm.runInContext("renderDashboard('all', '2026-01-01', '2026-12-31')", sandbox);
console.log('  Total Leads in All Months:', domElements.dynamicLeads.innerText);
assert.ok(parseInt(domElements.dynamicLeads.innerText) >= 10, 'All Months must aggregate all leads');
assert.strictEqual(JSON.stringify(mockWindow.lastChartData.labels), JSON.stringify(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']), 'Graph must use 12 months for All Months');

console.log('================================================================');
console.log('✅ ALL DYNAMIC DATE AND MONTH FILTERING VERIFICATIONS PASSED (100%)');
console.log('================================================================');
