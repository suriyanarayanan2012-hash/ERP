const fs = require('fs');

// 1. Edit assets/js/erp-core.js
let coreJs = fs.readFileSync('assets/js/erp-core.js', 'utf8');
const p1 = coreJs.indexOf('function getDefaultNotifications() {');
const p2 = coreJs.indexOf('function upsertAutoNotifications() {', p1);

if (p1 !== -1 && p2 !== -1) {
    const replacement = 'function getDefaultNotifications() {\n        return [];\n    }\n\n    ';
    coreJs = coreJs.substring(0, p1) + replacement + coreJs.substring(p2);
    fs.writeFileSync('assets/js/erp-core.js', coreJs, 'utf8');
    console.log('Emptied getDefaultNotifications in assets/js/erp-core.js');
} else {
    console.error('Could not find getDefaultNotifications boundaries');
}

// 2. Edit index.html
let indexHtml = fs.readFileSync('index.html', 'utf8');

// Replace default HTML initial percentages in Module Performance
indexHtml = indexHtml.replace(
    '<span class="fw-bold text-dark" id="perfVehicle" style="font-size: 13.5px;">100%</span>',
    '<span class="fw-bold text-dark" id="perfVehicle" style="font-size: 13.5px;">0%</span>'
);
indexHtml = indexHtml.replace(
    '<div id="perfVehicleBar" class="progress-bar" role="progressbar" style="width: 100%; background-color: #0066ff; border-radius: 6px;"></div>',
    '<div id="perfVehicleBar" class="progress-bar" role="progressbar" style="width: 0%; background-color: #0066ff; border-radius: 6px;"></div>'
);
indexHtml = indexHtml.replace(
    '<span class="fw-bold text-dark" id="perfCustomer" style="font-size: 13.5px;">100%</span>',
    '<span class="fw-bold text-dark" id="perfCustomer" style="font-size: 13.5px;">0%</span>'
);
indexHtml = indexHtml.replace(
    '<div id="perfCustomerBar" class="progress-bar" role="progressbar" style="width: 100%; background-color: #10b981; border-radius: 6px;"></div>',
    '<div id="perfCustomerBar" class="progress-bar" role="progressbar" style="width: 0%; background-color: #10b981; border-radius: 6px;"></div>'
);
indexHtml = indexHtml.replace(
    '<span class="fw-bold text-dark" id="perfLead" style="font-size: 13.5px;">13%</span>',
    '<span class="fw-bold text-dark" id="perfLead" style="font-size: 13.5px;">0%</span>'
);
indexHtml = indexHtml.replace(
    '<div id="perfLeadBar" class="progress-bar" role="progressbar" style="width: 13%; background-color: #f59e0b; border-radius: 6px;"></div>',
    '<div id="perfLeadBar" class="progress-bar" role="progressbar" style="width: 0%; background-color: #f59e0b; border-radius: 6px;"></div>'
);
indexHtml = indexHtml.replace(
    '<span class="fw-bold text-dark" id="perfAdCoverage" style="font-size: 13.5px;">50%</span>',
    '<span class="fw-bold text-dark" id="perfAdCoverage" style="font-size: 13.5px;">0%</span>'
);
indexHtml = indexHtml.replace(
    '<div id="perfAdCoverageBar" class="progress-bar" role="progressbar" style="width: 50%; background-color: #ea580c; border-radius: 6px;"></div>',
    '<div id="perfAdCoverageBar" class="progress-bar" role="progressbar" style="width: 0%; background-color: #ea580c; border-radius: 6px;"></div>'
);

// Replace alertFeed logic in index.html to handle empty alerts
const oldAlertFeed = `                const alertFeed = document.getElementById('dashboardAlertFeed');
                if (alertFeed) {
                    alertFeed.innerHTML = notifs.slice(0, 5).map(n => {`;

const newAlertFeed = `                const alertFeed = document.getElementById('dashboardAlertFeed');
                if (alertFeed) {
                    if (notifs.length === 0) {
                        alertFeed.innerHTML = \`
                            <div class="text-center py-4 text-muted">
                                <i class="bi bi-bell-slash fs-2 d-block mb-2 text-secondary opacity-50"></i>
                                <span class="fw-bold d-block" style="font-size: 14px;">No Recent Alerts</span>
                                <small class="text-secondary" style="font-size: 12px;">Alerts for insurance, follow-ups, and deliveries will appear here automatically.</small>
                            </div>
                        \`;
                    } else {
                        alertFeed.innerHTML = notifs.slice(0, 5).map(n => {`;

if (indexHtml.includes(oldAlertFeed)) {
    indexHtml = indexHtml.replace(oldAlertFeed, newAlertFeed);
    indexHtml = indexHtml.replace(
        `.join('');\n                }\n\n                // ============================================`,
        `.join('');\n                    }\n                }\n\n                // ============================================`
    );
    console.log('Updated alertFeed in index.html');
}

// Replace module performance calculations in index.html
const oldPerfBlock = `                const completeVehicles = periodVehicles.filter(v => v.make && v.model && v.purchase_price).length;
                const vehiclePct = periodVehicles.length > 0 ? Math.round((completeVehicles / periodVehicles.length) * 100) : 100;
                const elPerfVeh = document.getElementById('perfVehicle');
                const elPerfVehBar = document.getElementById('perfVehicleBar');
                if (elPerfVeh) elPerfVeh.innerText = \`\${vehiclePct}%\`;
                if (elPerfVehBar) elPerfVehBar.style.width = \`\${vehiclePct}%\`;

                const elPerfCust = document.getElementById('perfCustomer');
                const elPerfCustBar = document.getElementById('perfCustomerBar');
                if (elPerfCust) elPerfCust.innerText = \`100%\`;
                if (elPerfCustBar) elPerfCustBar.style.width = \`100%\`;

                const closedLeads = periodLeads.filter(l => (l.status || '').toLowerCase() === 'converted' || (l.status || '').toLowerCase() === 'negotiation').length;
                const leadPct = periodLeads.length > 0 ? Math.round((closedLeads / periodLeads.length) * 100) : 50;
                const elPerfLead = document.getElementById('perfLead');
                const elPerfLeadBar = document.getElementById('perfLeadBar');
                if (elPerfLead) elPerfLead.innerText = \`\${leadPct}%\`;
                if (elPerfLeadBar) elPerfLeadBar.style.width = \`\${leadPct}%\`;

                const adStockNos = new Set(activeAds.map(a => a.vehicle_stock_no));
                const coveredStock = availableVehicles.filter(v => adStockNos.has(v.stock_no)).length;
                const adCoveragePct = availableVehicles.length > 0 ? Math.round((coveredStock / availableVehicles.length) * 100) : 50;
                const elPerfAd = document.getElementById('perfAdCoverage');
                const elPerfAdBar = document.getElementById('perfAdCoverageBar');
                if (elPerfAd) elPerfAd.innerText = \`\${adCoveragePct}%\`;
                if (elPerfAdBar) elPerfAdBar.style.width = \`\${adCoveragePct}%\`;`;

const newPerfBlock = `                const completeVehicles = periodVehicles.filter(v => v.make && v.model && v.purchase_price).length;
                const vehiclePct = periodVehicles.length > 0 ? Math.round((completeVehicles / periodVehicles.length) * 100) : 0;
                const elPerfVeh = document.getElementById('perfVehicle');
                const elPerfVehBar = document.getElementById('perfVehicleBar');
                if (elPerfVeh) elPerfVeh.innerText = \`\${vehiclePct}%\`;
                if (elPerfVehBar) elPerfVehBar.style.width = \`\${vehiclePct}%\`;

                const allCustomerData = Array.isArray(SaharaERP.read('customer_data')) ? SaharaERP.read('customer_data') : [];
                const completeCustomers = allCustomerData.filter(c => c.name && (c.phone || c.cpr_cr)).length;
                const customerPct = allCustomerData.length > 0 ? Math.round((completeCustomers / allCustomerData.length) * 100) : 0;
                const elPerfCust = document.getElementById('perfCustomer');
                const elPerfCustBar = document.getElementById('perfCustomerBar');
                if (elPerfCust) elPerfCust.innerText = \`\${customerPct}%\`;
                if (elPerfCustBar) elPerfCustBar.style.width = \`\${customerPct}%\`;

                const closedLeads = periodLeads.filter(l => (l.status || '').toLowerCase() === 'converted' || (l.status || '').toLowerCase() === 'negotiation').length;
                const leadPct = periodLeads.length > 0 ? Math.round((closedLeads / periodLeads.length) * 100) : 0;
                const elPerfLead = document.getElementById('perfLead');
                const elPerfLeadBar = document.getElementById('perfLeadBar');
                if (elPerfLead) elPerfLead.innerText = \`\${leadPct}%\`;
                if (elPerfLeadBar) elPerfLeadBar.style.width = \`\${leadPct}%\`;

                const adStockNos = new Set(activeAds.map(a => a.vehicle_stock_no));
                const coveredStock = availableVehicles.filter(v => adStockNos.has(v.stock_no)).length;
                const adCoveragePct = availableVehicles.length > 0 ? Math.round((coveredStock / availableVehicles.length) * 100) : 0;
                const elPerfAd = document.getElementById('perfAdCoverage');
                const elPerfAdBar = document.getElementById('perfAdCoverageBar');
                if (elPerfAd) elPerfAd.innerText = \`\${adCoveragePct}%\`;
                if (elPerfAdBar) elPerfAdBar.style.width = \`\${adCoveragePct}%\`;`;

if (indexHtml.includes(oldPerfBlock)) {
    indexHtml = indexHtml.replace(oldPerfBlock, newPerfBlock);
    console.log('Updated module performance calculations in index.html');
}

fs.writeFileSync('index.html', indexHtml, 'utf8');
console.log('index.html saved.');

// 3. Update version in erp-shell-loader.js and erp-api.js
let shellJs = fs.readFileSync('assets/js/components/erp-shell-loader.js', 'utf8');
shellJs = shellJs.replace(/var CURRENT_VERSION = '[^']+';/, "var CURRENT_VERSION = 'v14_zero_alerts_20261126';");
fs.writeFileSync('assets/js/components/erp-shell-loader.js', shellJs, 'utf8');

let apiJs = fs.readFileSync('assets/js/erp-api.js', 'utf8');
apiJs = apiJs.replace(/const PURGE_KEY = '[^']+';/, "const PURGE_KEY = 'sahara_db_clean_2026_v14';");
fs.writeFileSync('assets/js/erp-api.js', apiJs, 'utf8');

console.log('Updated cache busters to v14.');
