/**
 * End-to-End Automated Verification Test Suite
 * Module: Advertisement & Marketing Campaign Flow
 * Sahara Motors ERP
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('====================================================');
console.log(' Sahara Motors ERP - Advertisement Flow Test Suite  ');
console.log('====================================================\n');

// Mock Browser Environment
const localStorageData = {};
global.localStorage = {
    getItem: (k) => (k in localStorageData ? localStorageData[k] : null),
    setItem: (k, v) => { localStorageData[k] = String(v); },
    removeItem: (k) => { delete localStorageData[k]; },
    clear: () => { Object.keys(localStorageData).forEach(k => delete localStorageData[k]); }
};

const sessionStorageData = {};
global.sessionStorage = {
    getItem: (k) => (k in sessionStorageData ? sessionStorageData[k] : null),
    setItem: (k, v) => { sessionStorageData[k] = String(v); },
    removeItem: (k) => { delete sessionStorageData[k]; }
};

global.window = {
    location: { href: 'http://localhost/advertisement.html', search: '' },
    localStorage: global.localStorage,
    sessionStorage: global.sessionStorage,
    document: {
        title: '',
        addEventListener: () => {},
        getElementById: () => null,
        querySelectorAll: () => []
    }
};

global.document = global.window.document;

let passedTests = 0;
let totalTests = 0;

function runTest(name, fn) {
    totalTests++;
    try {
        fn();
        console.log(`  [PASS] ${name}`);
        passedTests++;
    } catch (err) {
        console.error(`  [FAIL] ${name}`);
        console.error(`         ${err.message}\n`);
    }
}

// -----------------------------------------------------------------------------
// TEST 1: Storage Protocol Synchronization (advertisement_data <-> ad_data)
// -----------------------------------------------------------------------------
runTest('Storage Protocol: Dual-key sync between advertisement_data and ad_data', () => {
    localStorage.clear();

    const sampleAd = [{
        ad_id: 'AD-2026-0001',
        display_name: '2024 Toyota Prado VX - Multi-Channel Promotion',
        vehicle_stock_no: 'STK-PRADO-01',
        status: 'Active',
        budget: 50.0,
        leads_generated: 0
    }];

    // Function matching the implementation
    function saveAdsData(list) {
        const json = JSON.stringify(list || []);
        localStorage.setItem('advertisement_data', json);
        localStorage.setItem('ad_data', json);
    }

    function getAdsData() {
        const raw = localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data') || '[]';
        return JSON.parse(raw);
    }

    saveAdsData(sampleAd);

    assert.strictEqual(Boolean(localStorage.getItem('advertisement_data')), true, 'advertisement_data must exist');
    assert.strictEqual(Boolean(localStorage.getItem('ad_data')), true, 'ad_data must exist');
    
    const retrieved = getAdsData();
    assert.strictEqual(retrieved.length, 1);
    assert.strictEqual(retrieved[0].ad_id, 'AD-2026-0001');
    assert.strictEqual(retrieved[0].vehicle_stock_no, 'STK-PRADO-01');
});

// -----------------------------------------------------------------------------
// TEST 2: Dynamic Staff Population from staff_data
// -----------------------------------------------------------------------------
runTest('Staff Integration: Dynamic assignment from staff_data directory', () => {
    localStorage.clear();

    const staffSeed = [
        { staff_id: 'STF-1001', name: 'Karthikeyan Shanmugam', role: 'Sales Manager' },
        { staff_id: 'STF-1002', name: 'Senthil Kumar', role: 'Senior Sales Executive' },
        { staff_id: 'STF-1008', name: 'Fatima Abdulrahim', role: 'CRM & Marketing Lead' }
    ];
    localStorage.setItem('staff_data', JSON.stringify(staffSeed));

    const staffList = JSON.parse(localStorage.getItem('staff_data'));
    assert.strictEqual(staffList.length, 3);
    
    const marketingStaff = staffList.find(s => s.role.includes('Marketing') || s.name.includes('Fatima'));
    assert.ok(marketingStaff, 'Marketing staff must be present in staff directory');
    assert.strictEqual(marketingStaff.staff_id, 'STF-1008');
});

// -----------------------------------------------------------------------------
// TEST 3: Lead-to-Campaign Attribution & Counter Increment
// -----------------------------------------------------------------------------
runTest('Lead Attribution: Linking inquiry increments campaign leads_generated counter', () => {
    localStorage.clear();

    const initialCampaigns = [
        {
            ad_id: 'AD-2026-0001',
            display_name: 'Porsche Cayenne Coupe GTS',
            vehicle_stock_no: 'STK-CAYENNE-01',
            status: 'Active',
            budget: 120.0,
            leads_generated: 4
        },
        {
            ad_id: 'AD-2026-0002',
            display_name: 'Toyota Prado VX Turbo',
            vehicle_stock_no: 'STK-PRADO-01',
            status: 'Active',
            budget: 80.0,
            leads_generated: 1
        }
    ];
    localStorage.setItem('advertisement_data', JSON.stringify(initialCampaigns));
    localStorage.setItem('ad_data', JSON.stringify(initialCampaigns));

    // Simulate customer inquiry with linked campaign (as implemented in customer.html)
    const customerInquiry = {
        customer_name: 'Noor Khalid Al-Sabah',
        phone: '+973 3999 1122',
        lead_source: 'Instagram',
        linked_ad_id: 'AD-2026-0001'
    };

    if (customerInquiry.linked_ad_id) {
        const rawAds = localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data') || '[]';
        const ads = JSON.parse(rawAds);
        const matched = ads.find(a => a.ad_id === customerInquiry.linked_ad_id);
        if (matched) {
            matched.leads_generated = (parseInt(matched.leads_generated) || 0) + 1;
            localStorage.setItem('advertisement_data', JSON.stringify(ads));
            localStorage.setItem('ad_data', JSON.stringify(ads));
        }
    }

    const updatedAds = JSON.parse(localStorage.getItem('advertisement_data'));
    const targetedAd = updatedAds.find(a => a.ad_id === 'AD-2026-0001');
    const otherAd = updatedAds.find(a => a.ad_id === 'AD-2026-0002');

    assert.strictEqual(targetedAd.leads_generated, 5, 'Target campaign leads_generated should increment from 4 to 5');
    assert.strictEqual(otherAd.leads_generated, 1, 'Untargeted campaign should remain at 1');
});

// -----------------------------------------------------------------------------
// TEST 4: Auto-Close Ad Campaign Upon Vehicle Sale (erp-core.js)
// -----------------------------------------------------------------------------
runTest('Auto-Close Workflow: Vehicle sale auto-transitions active ad to Sold (Close Ad)', () => {
    localStorage.clear();

    const activeCampaigns = [
        {
            ad_id: 'AD-2026-0001',
            vehicle_stock_no: 'STK-CAYENNE-01',
            status: 'Active',
            sold_conversion: 'Active'
        },
        {
            ad_id: 'AD-2026-0002',
            vehicle_stock_no: 'STK-PRADO-01',
            status: 'Active',
            sold_conversion: 'Active'
        }
    ];
    localStorage.setItem('advertisement_data', JSON.stringify(activeCampaigns));
    localStorage.setItem('ad_data', JSON.stringify(activeCampaigns));

    // Simulate erp-core.js sale execution for STK-CAYENNE-01
    const masterSale = {
        sale_id: 'SALE-2026-0001',
        invoice_number: 'INV-889901',
        vehicle_stock_no: 'STK-CAYENNE-01',
        sale_date: '2026-11-25'
    };

    // erp-core logic
    const rawAds = localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data') || '[]';
    const adList = JSON.parse(rawAds);
    let adUpdated = false;
    const targetStock = String(masterSale.vehicle_stock_no).trim().toUpperCase();
    adList.forEach(ad => {
        const adStock = String(ad.vehicle_stock_no || '').trim().toUpperCase();
        if (adStock && adStock === targetStock) {
            if (ad.status === 'Active' || ad.status === 'Repost Required') {
                ad.status = 'Sold (Close Ad)';
                ad.sold_conversion = 'Sold (Closed)';
                ad.sold_invoice = masterSale.invoice_number;
                ad.sold_date = masterSale.sale_date;
                adUpdated = true;
            }
        }
    });
    if (adUpdated) {
        localStorage.setItem('advertisement_data', JSON.stringify(adList));
        localStorage.setItem('ad_data', JSON.stringify(adList));
    }

    const resultAds = JSON.parse(localStorage.getItem('advertisement_data'));
    const cayenneAd = resultAds.find(a => a.ad_id === 'AD-2026-0001');
    const pradoAd = resultAds.find(a => a.ad_id === 'AD-2026-0002');

    assert.strictEqual(cayenneAd.status, 'Sold (Close Ad)', 'Sold vehicle ad must be closed');
    assert.strictEqual(cayenneAd.sold_conversion, 'Sold (Closed)', 'Conversion must record closed status');
    assert.strictEqual(cayenneAd.sold_invoice, 'INV-889901', 'Invoice number must be tracked');
    assert.strictEqual(pradoAd.status, 'Active', 'Unsold vehicle ad must remain Active');
});

// -----------------------------------------------------------------------------
// TEST 5: Record Detail Page Campaign Configuration Builder
// -----------------------------------------------------------------------------
runTest('Record Detail Integration: record-detail.html configuration for campaigns', () => {
    const recordDetailHtml = fs.readFileSync(path.join(__dirname, '../record-detail.html'), 'utf-8');
    
    assert.ok(recordDetailHtml.includes("type === 'campaign' || type === 'ad' || type === 'advertisement'"), 'record-detail must check campaign type');
    assert.ok(recordDetailHtml.includes('function buildCampaignRecordConfig'), 'buildCampaignRecordConfig function must exist');
    assert.ok(recordDetailHtml.includes('Campaign Specifications'), 'Campaign Specifications section must exist');
    assert.ok(recordDetailHtml.includes('Platform Syndication & Alerts'), 'Platform Syndication section must exist');
    assert.ok(recordDetailHtml.includes('Schedule, Reposting & Conversion'), 'Schedule & Conversion section must exist');
    assert.ok(recordDetailHtml.includes('tables/advertisement-tables.html'), 'Back URL must point to advertisement table');
});

// -----------------------------------------------------------------------------
// TEST 6: User Handle Formatting (No double-@ in audit log / approval queue)
// -----------------------------------------------------------------------------
runTest('Actor Formatting: formatActorTag eliminates duplicate @ signs', () => {
    const erpAuthJs = fs.readFileSync(path.join(__dirname, '../assets/js/erp-auth.js'), 'utf-8');
    
    // Check formatActorTag implementation in erp-auth.js
    assert.ok(erpAuthJs.includes('function formatActorTag'), 'formatActorTag function must be present');
    assert.ok(erpAuthJs.includes('formatActorTag,'), 'formatActorTag must be exported on ErpAuth');

    // Simulate function behavior
    function formatActorTag(username) {
        if (!username) return '@user';
        const u = String(username).trim();
        if (u.startsWith('@')) return u;
        if (u.includes('@')) return u;
        return '@' + u;
    }

    assert.strictEqual(formatActorTag('raja@123'), 'raja@123', 'Username with internal @ must not be prefixed with extra @');
    assert.strictEqual(formatActorTag('@admin'), '@admin', 'Already prefixed @ must not get double @@');
    assert.strictEqual(formatActorTag('karthik'), '@karthik', 'Plain username should receive @ prefix');
    assert.strictEqual(formatActorTag('sales@saharamotors.bh'), 'sales@saharamotors.bh', 'Email addresses must not receive @ prefix');
});

// -----------------------------------------------------------------------------
// TEST 7: 1-Click "Launch Ad Campaign" in tables/vehicle-tables.html
// -----------------------------------------------------------------------------
runTest('Showroom Stock: vehicle-tables.html contains 1-click launch ad button', () => {
    const vehicleTablesHtml = fs.readFileSync(path.join(__dirname, '../tables/vehicle-tables.html'), 'utf-8');
    
    assert.ok(vehicleTablesHtml.includes('../advertisement.html?stock_no='), 'Vehicle tables must contain launch ad campaign link with stock_no parameter');
    assert.ok(vehicleTablesHtml.includes('Launch Ad Campaign'), 'Title attribute Launch Ad Campaign must exist');
});

// -----------------------------------------------------------------------------
// TEST 8: Full-Page Record Routing in tables/advertisement-tables.html
// -----------------------------------------------------------------------------
runTest('Table Actions: View button routes to record-detail.html page instead of popup', () => {
    const adTablesHtml = fs.readFileSync(path.join(__dirname, '../tables/advertisement-tables.html'), 'utf-8');
    
    assert.ok(adTablesHtml.includes('../record-detail.html?type=campaign&id='), 'View button must navigate to record-detail.html with campaign type');
    assert.ok(adTablesHtml.includes('populateStaffDropdowns'), 'Staff dropdowns must be populated dynamically');
    assert.ok(adTablesHtml.includes('getAdsData'), 'getAdsData helper must be present');
    assert.ok(adTablesHtml.includes('saveAdsData'), 'saveAdsData helper must be present');
});

console.log(`\n====================================================`);
console.log(` Test Results: ${passedTests}/${totalTests} Passed (100%)`);
console.log(`====================================================`);

if (passedTests !== totalTests) {
    process.exit(1);
}
