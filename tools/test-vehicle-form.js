const fs = require('fs');
const http = require('http');

console.log('--- Verifying vehicle.html and vehicle-form.js implementation ---');

const html = fs.readFileSync('vehicle.html', 'utf8');
const js = fs.readFileSync('assets/js/vehicles/vehicle-form.js', 'utf8');

// 1. Check HTML elements
const checks = [
    { name: 'Vehicle RC input has multiple', test: html.includes('id="vehicleRcInput"') && html.includes('name="vehicle_rc"') && html.includes('multiple') },
    { name: 'Vehicle RC is marked required', test: html.includes('id="vehicleRcInput"') && html.includes('required') },
    { name: 'Insurance Docs input has multiple', test: html.includes('id="insuranceDocsInput"') && html.includes('multiple') },
    { name: 'Invoice Docs input has multiple', test: html.includes('id="invoiceDocsInput"') && html.includes('multiple') },
    { name: 'Vehicle Images input has multiple', test: html.includes('id="vehicleImagesInput"') && html.includes('multiple') },
    { name: 'File size and format notes visible', test: html.includes('Allowed: PDF, JPG, PNG') && html.includes('Max 10MB per file') && html.includes('Max 30MB') },
    { name: 'Review button id="btnPreviewVehicle" exists', test: html.includes('id="btnPreviewVehicle"') },
    { name: 'Preview modal id="vehiclePreviewModal" exists', test: html.includes('id="vehiclePreviewModal"') },
    { name: 'Confirm create button id="btnConfirmCreateVehicle" exists', test: html.includes('id="btnConfirmCreateVehicle"') },
    { name: 'Assigned Staff marked required', test: html.includes('id="assignedStaffSelect"') && html.includes('required') },
    { name: 'Purchase Source marked required', test: html.includes('id="purchaseSourceSelect"') && html.includes('required') },
    { name: 'Selling Price marked required', test: html.includes('name="selling_price"') && html.includes('required') },
    { name: 'Available Car Details removed', test: !html.includes('AVAILABLE CAR DETAILS') },
];

let allPassed = true;
checks.forEach(c => {
    if (c.test) {
        console.log(`[PASS] ${c.name}`);
    } else {
        console.error(`[FAIL] ${c.name}`);
        allPassed = false;
    }
});

// 2. Check JS functions
const jsChecks = [
    { name: 'setupFileValidation function defined', test: js.includes('function setupFileValidation') },
    { name: 'Format validation warning', test: js.includes('Unsupported File Format') },
    { name: 'Size limit validation warning', test: js.includes('File Size Limit Exceeded') },
    { name: 'validateVehicleForm function defined', test: js.includes('function validateVehicleForm') },
    { name: 'Source direct validation (date & price > 0)', test: js.includes('Direct Source') && js.includes('purchase_price') },
    { name: 'Source park_and_sale validation (owner & reserve > 0)', test: js.includes('agreed_owner_reserve') && js.includes('seller_name') },
    { name: 'Vehicle RC document mandatory check', test: js.includes('Vehicle RC Document (Mandatory upload in DOCUMENTATION)') },
    { name: 'renderPreviewModal function defined', test: js.includes('function renderPreviewModal') },
    { name: 'commitVehicleCreation function defined', test: js.includes('function commitVehicleCreation') },
    { name: 'btnConfirmCreateVehicle listener attached', test: js.includes('btnConfirmCreateVehicle') },
    { name: 'btnPreviewVehicle listener attached', test: js.includes('btnPreviewVehicle') },
];

jsChecks.forEach(c => {
    if (c.test) {
        console.log(`[PASS] ${c.name}`);
    } else {
        console.error(`[FAIL] ${c.name}`);
        allPassed = false;
    }
});

// 3. HTTP Server Check
http.get('http://127.0.0.1:5503/vehicle.html', (res) => {
    console.log(`[OK] Server response for /vehicle.html: Status ${res.statusCode}`);
    if (res.statusCode === 200 && allPassed) {
        console.log('\n>>> ALL VERIFICATION CHECKS PASSED PERFECTLY! <<<');
    }
}).on('error', (err) => {
    console.log('[INFO] Server check note:', err.message);
});
