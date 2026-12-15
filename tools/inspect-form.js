const fs = require('fs');
const html = fs.readFileSync('vehicle.html', 'utf8');
const formStart = html.indexOf('<form id="vehicleForm"');
const formEnd = html.indexOf('</form>');
const formHtml = html.substring(formStart, formEnd);

const regex = /<(input|select|textarea)[^>]+name="([^"]+)"[^>]*>/gi;
let match;
while ((match = regex.exec(formHtml)) !== null) {
    const isReq = match[0].includes('required');
    const idMatch = match[0].match(/id="([^"]+)"/);
    const id = idMatch ? idMatch[1] : '';
    console.log(`${match[1].padEnd(8)} | name: ${match[2].padEnd(25)} | id: ${id.padEnd(25)} | ${isReq ? 'REQUIRED' : 'optional'}`);
}
