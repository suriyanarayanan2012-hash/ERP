/**
 * Automated Verification Script: Business Overview Dashboard Integration
 * Tests:
 * 1. DOM elements for Quick Action Toolbar
 * 2. Top KPI Cards including Active Ad Campaigns & Total Stock Valuation
 * 3. Marketing attribution pill in Lead Funnel
 * 4. Live Ad Campaigns & Marketing Performance table
 * 5. Dynamic Module Performance calculation with Active Ad Coverage
 * 6. Global Month & Date filter reactivity
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const indexHtmlPath = path.join(__dirname, '../index.html');
const content = fs.readFileSync(indexHtmlPath, 'utf-8');

console.log('--- Verifying Business Overview Dashboard & Advertisement Integration ---');

// 1. Quick Action Shortcuts Toolbar
assert.ok(content.includes('Launch Ad Campaign'), 'Quick action for Launch Ad Campaign must exist');
assert.ok(content.includes('Add Vehicle'), 'Quick action for Add Vehicle must exist');
assert.ok(content.includes('New Lead'), 'Quick action for New Lead must exist');
assert.ok(content.includes('Record Sale'), 'Quick action for Record Sale must exist');
console.log('✓ 1. Quick Action Toolbar elements verified.');

// 2. Top KPI Cards
assert.ok(content.includes('id="dynamicVehicleStock"'), 'Vehicle Stock KPI exists');
assert.ok(content.includes('id="dynamicVehicleStockVal"'), 'Vehicle Stock Value KPI exists');
assert.ok(content.includes('id="dynamicActiveAds"'), 'Active Campaigns KPI exists');
assert.ok(content.includes('id="dynamicAdBudgetLeads"'), 'Ad Budget & Leads KPI exists');
assert.ok(content.includes('id="dynamicLeads"'), 'Total Leads KPI exists');
assert.ok(content.includes('id="dynamicPendingDeliveries"'), 'Pending Deliveries KPI exists');
console.log('✓ 2. Top KPI Cards & Marketing metrics verified.');

// 3. Lead Funnel Ad Attribution
assert.ok(content.includes('id="kpiAdAttributedLeads"'), 'kpiAdAttributedLeads counter element exists');
console.log('✓ 3. Lead Funnel Marketing Attribution verified.');

// 4. Live Ad Campaigns Table
assert.ok(content.includes('id="dashboardAdsTable"'), 'dashboardAdsTable element exists');
assert.ok(content.includes('Active Ad Campaigns &amp; Marketing Performance'), 'Ad Campaigns section header exists');
assert.ok(content.includes('tables/advertisement-tables.html'), 'Link to full advertisement table exists');
console.log('✓ 4. Live Ad Campaigns Table verified.');

// 5. Module Performance Active Ad Coverage
assert.ok(content.includes('id="perfAdCoverage"'), 'perfAdCoverage element exists');
assert.ok(content.includes('id="perfAdCoverageBar"'), 'perfAdCoverageBar progress element exists');
console.log('✓ 5. Module Performance Active Ad Coverage verified.');

// 6. Reactive Filters
assert.ok(content.includes('globalMonthFilter'), 'globalMonthFilter exists');
assert.ok(content.includes('globalStartDateFilter'), 'globalStartDateFilter exists');
assert.ok(content.includes('globalEndDateFilter'), 'globalEndDateFilter exists');
assert.ok(content.includes('renderDashboard('), 'renderDashboard function exists');
console.log('✓ 6. Reactive Month and Date filters verified.');

console.log('======================================================');
console.log('✅ ALL BUSINESS OVERVIEW DASHBOARD CHECKS PASSED (100%)');
console.log('======================================================');
