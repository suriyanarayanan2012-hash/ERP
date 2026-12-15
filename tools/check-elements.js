const fs = require('fs');
const html = fs.readFileSync('vehicle.html', 'utf8');

console.log('btnPreviewVehicle:', html.includes('id="btnPreviewVehicle"'));
console.log('btnConfirmCreateVehicle:', html.includes('id="btnConfirmCreateVehicle"'));
console.log('vehiclePreviewModalBody:', html.includes('id="vehiclePreviewModalBody"'));
console.log('vehicleRcInput:', html.includes('id="vehicleRcInput"'));
console.log('insuranceDocsInput:', html.includes('id="insuranceDocsInput"'));
console.log('invoiceDocsInput:', html.includes('id="invoiceDocsInput"'));
console.log('vehicleImagesInput:', html.includes('id="vehicleImagesInput"'));
