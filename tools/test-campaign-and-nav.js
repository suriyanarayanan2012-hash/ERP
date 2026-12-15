const http = require('http');
const fs = require('fs');
const assert = require('assert');

async function testAll() {
    const urls = [
        'http://127.0.0.1:5503/tables/advertisement-tables.html',
        'http://127.0.0.1:5503/accounting-dashboard.html',
        'http://127.0.0.1:5503/tables/accounting-dashboard.html',
        'http://127.0.0.1:5503/tables/sale-tables.html',
        'http://127.0.0.1:5503/tables/tables/sale-tables.html'
    ];

    for (const u of urls) {
        await new Promise((resolve, reject) => {
            http.get(u, res => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    console.log(`[HTTP ${res.statusCode}] ${u} (${body.length} bytes)`);
                    assert.strictEqual(res.statusCode, 200, `Expected status 200 for ${u}`);
                    resolve();
                });
            }).on('error', reject);
        });
    }

    // Verify advertisement-tables.html contents
    const html = fs.readFileSync('tables/advertisement-tables.html', 'utf8');
    assert(html.includes('Campaign Management'), 'Missing Campaign Management title');
    assert(html.includes('Active &amp; Legacy Campaign Records') || html.includes('Active & Legacy Campaign Records'), 'Missing card title');
    assert(html.includes('No Campaign Records Found'), 'Missing empty state title');
    assert(html.includes('There are no campaigns matching your current filters.'), 'Missing empty state subtitle');
    assert(html.includes('Showing 0 to 0 of 0 entries'), 'Missing footer count');
    assert(html.includes('AD ID'), 'Missing AD ID column');
    assert(html.includes('STOCK NO'), 'Missing STOCK NO column');
    assert(html.includes('CAMPAIGN TITLE'), 'Missing CAMPAIGN TITLE column');
    assert(html.includes('DATES (START / EXPIRY)'), 'Missing DATES column');
    assert(html.includes('REPOST DATE'), 'Missing REPOST DATE column');
    assert(html.includes('PLATFORMS'), 'Missing PLATFORMS column');
    assert(html.includes('ASSIGNED STAFF'), 'Missing ASSIGNED STAFF column');
    assert(html.includes('BUDGET (BHD)'), 'Missing BUDGET column');
    assert(html.includes('STATUS'), 'Missing STATUS column');
    assert(html.includes('ACTION'), 'Missing ACTION column');
    console.log('\n[ALL CHECKS PASSED] Campaign Management UI and navigation endpoints verified 100%!');
}

testAll().catch(err => {
    console.error('Verification failed:', err.message);
    process.exit(1);
});
