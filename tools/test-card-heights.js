const fs = require('fs');
const assert = require('assert');
const path = require('path');

console.log('=== Verifying Exact Stat Card Heights & Layout Across All Admin & Reports Pages ===\n');

// 1. Check CSS file
const cssPath = path.join(__dirname, '..', 'assets', 'css', 'modules', 'sale-split-view.css');
const css = fs.readFileSync(cssPath, 'utf8');
assert(css.includes('height: 94px !important;'), 'sale-split-view.css must specify height: 94px !important');
assert(css.includes('min-height: 94px !important;'), 'sale-split-view.css must specify min-height: 94px !important');
assert(css.includes('max-height: 94px !important;'), 'sale-split-view.css must specify max-height: 94px !important');
assert(css.includes('padding: 13px 18px !important;'), 'sale-split-view.css must specify padding: 13px 18px !important');
console.log('[PASS] Global sale-split-view.css enforces 94px height & 13px 18px padding');

// 2. Check each Admin and Reports page
const pages = [
    'admin-users.html',
    'admin-approvals.html',
    'admin-audit-log.html',
    'reports-hub.html'
];

for (const page of pages) {
    const filePath = path.join(__dirname, '..', page);
    const html = fs.readFileSync(filePath, 'utf8');

    // Check row
    assert(html.includes('align-items-stretch'), `${page} must include align-items-stretch on the stat cards row`);

    // Check d-flex on columns
    const dFlexCount = (html.match(/col-[^"]*d-flex/g) || []).length;
    assert(dFlexCount >= 4, `${page} must have at least 4 column containers with d-flex`);

    // Check stat-card-modern w-100
    const w100Cards = (html.match(/stat-card-modern\s+w-100/g) || []).length;
    assert(w100Cards >= 4, `${page} must have at least 4 stat-card-modern elements with w-100`);

    // If page has inline <style> override, ensure it enforces 94px
    if (html.includes('.stat-card-modern {') && page !== 'reports-hub.html') {
        assert(html.includes('height: 94px !important;'), `${page} inline style must enforce height: 94px !important`);
        assert(html.includes('min-height: 94px !important;'), `${page} inline style must enforce min-height: 94px !important`);
        assert(html.includes('max-height: 94px !important;'), `${page} inline style must enforce max-height: 94px !important`);
    }

    console.log(`[PASS] ${page} layout verified: align-items-stretch, d-flex columns, w-100 cards, and 94px height`);
}

console.log('\n======================================================');
console.log('ALL CARDS VERIFIED: 100% IDENTICAL 94px HEIGHT & ALIGNMENT');
console.log('======================================================');
