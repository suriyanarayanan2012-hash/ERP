const http = require('http');

const BASE_URL = 'http://127.0.0.1:8000/api';

const endpoints = [
    { method: 'GET', path: '/health', name: 'Health Check' },
    { method: 'GET', path: '/vehicles', name: 'Vehicles List' },
    { method: 'GET', path: '/vehicles/next-id', name: 'Next Vehicle ID' },
    { method: 'GET', path: '/sales', name: 'Sales List' },
    { method: 'GET', path: '/accounting/kpis', name: 'Accounting KPIs' },
    { method: 'GET', path: '/accounting/our-account', name: 'Our Account Ledger' },
    { method: 'GET', path: '/accounting/gov-vat', name: 'Gov VAT Ledger' },
    { method: 'GET', path: '/accounting/consignor-settlements', name: 'Consignor Settlements' },
    { method: 'GET', path: '/accounting/petty-cash', name: 'Petty Cash' },
    { method: 'GET', path: '/accounting/overheads', name: 'Overheads' },
    { method: 'GET', path: '/staff', name: 'Staff List' },
    { method: 'GET', path: '/staff/next-id', name: 'Next Staff ID' },
    { method: 'GET', path: '/payroll', name: 'Payroll Records' },
    { method: 'GET', path: '/customers', name: 'Customers List' },
    { method: 'GET', path: '/crm/leads', name: 'CRM Leads' },
    { method: 'GET', path: '/crm/leads/next-id', name: 'Next Lead ID' },
];

async function run() {
    console.log('Testing Laravel 12 API Endpoints on ' + BASE_URL + '...\n');
    let passed = 0;
    let failed = 0;

    for (const ep of endpoints) {
        const url = BASE_URL + ep.path;
        try {
            const start = Date.now();
            const res = await fetch(url, {
                method: ep.method,
                headers: { 'Accept': 'application/json' }
            });
            const duration = Date.now() - start;
            const data = await res.json().catch(() => null);

            if (res.ok) {
                let detail = '';
                if (Array.isArray(data)) {
                    detail = `Array (${data.length} items)`;
                } else if (data && Array.isArray(data.data)) {
                    detail = `Paginated data: ${data.data.length} items (Total: ${data.total || data.data.length})`;
                } else if (data && typeof data === 'object') {
                    detail = `Object keys: ${Object.keys(data).slice(0, 4).join(', ')}`;
                }
                console.log(`[PASS] ${ep.method} ${ep.path.padEnd(35)} -> HTTP ${res.status} (${duration}ms) | ${detail}`);
                passed++;
            } else {
                console.log(`[FAIL] ${ep.method} ${ep.path.padEnd(35)} -> HTTP ${res.status}: ${JSON.stringify(data)}`);
                failed++;
            }
        } catch (err) {
            console.log(`[ERR ] ${ep.method} ${ep.path.padEnd(35)} -> ${err.message}`);
            failed++;
        }
    }

    console.log(`\nResults: ${passed} passed, ${failed} failed.`);
}

run();
