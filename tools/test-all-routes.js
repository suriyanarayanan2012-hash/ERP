const BASE_URL = 'http://127.0.0.1:8000/api';

async function testAll() {
    console.log('Testing ALL Sahara Motors API Endpoints on ' + BASE_URL + '...\n');

    const tests = [
        { method: 'GET', path: '/health' },
        { method: 'GET', path: '/vehicles' },
        { method: 'GET', path: '/sales' },
        { method: 'GET', path: '/staff' },
        { method: 'GET', path: '/payroll' },
        { method: 'GET', path: '/customers' },
        { method: 'GET', path: '/crm/leads' },
        { method: 'GET', path: '/accounting/kpis' },
        { method: 'GET', path: '/accounting/our-account' },
        { method: 'GET', path: '/accounting/gov-vat' },
        { method: 'GET', path: '/accounting/consignor-settlements' },
        { method: 'GET', path: '/accounting/petty-cash' },
        { method: 'GET', path: '/accounting/overheads' },
        { method: 'GET', path: '/admin/users' },
        { method: 'POST', path: '/admin/login', body: { username: 'admin', password: 'admin123' } },
        { method: 'GET', path: '/admin/approvals' },
        { method: 'GET', path: '/admin/audit-logs' },
        { method: 'GET', path: '/insurance' },
        { method: 'GET', path: '/advertisements' },
    ];

    let passed = 0;
    let failed = 0;

    for (const t of tests) {
        try {
            const start = Date.now();
            const opts = {
                method: t.method,
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            };
            if (t.body) {
                opts.body = JSON.stringify(t.body);
            }

            const res = await fetch(BASE_URL + t.path, opts);
            const duration = Date.now() - start;
            const data = await res.json().catch(() => null);

            if (res.ok) {
                console.log(`[PASS] ${t.method.padEnd(5)} ${t.path.padEnd(35)} -> HTTP ${res.status} (${duration}ms)`);
                passed++;
            } else {
                console.log(`[FAIL] ${t.method.padEnd(5)} ${t.path.padEnd(35)} -> HTTP ${res.status}:`, data);
                failed++;
            }
        } catch (err) {
            console.log(`[ERR ] ${t.method.padEnd(5)} ${t.path.padEnd(35)} -> ${err.message}`);
            failed++;
        }
    }

    console.log(`\nRoute Verification: ${passed} passed, ${failed} failed.`);
}

testAll();
