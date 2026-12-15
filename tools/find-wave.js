const fs = require('fs');
const path = require('path');

function searchInDir(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const f of files) {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        if (stat.isDirectory() && !full.includes('node_modules') && !full.includes('.git') && !full.includes('vendor')) {
            searchInDir(full);
        } else if (stat.isFile() && (f.endsWith('.css') || f.endsWith('.js') || f.endsWith('.html') || f.endsWith('.svg'))) {
            try {
                const content = fs.readFileSync(full, 'utf8');
                if (content.toLowerCase().includes('wave')) {
                    const lines = content.split('\n');
                    const matches = lines.filter((l, idx) => l.toLowerCase().includes('wave') && !l.includes('money-bill-wave'));
                    if (matches.length > 0) {
                        console.log('Found in:', full);
                        matches.slice(0, 10).forEach(m => console.log('  ' + m.trim()));
                    }
                }
            } catch(e){}
        }
    }
}

searchInDir('.');
