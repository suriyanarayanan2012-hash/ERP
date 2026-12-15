const fs = require('fs');
const path = require('path');

const tablesDir = path.join(__dirname, '..', 'tables');
const doubleTablesDir = path.join(tablesDir, 'tables');

if (!fs.existsSync(doubleTablesDir)) {
    fs.mkdirSync(doubleTablesDir, { recursive: true });
}

// Get all html files in tables/
const tableFiles = fs.readdirSync(tablesDir).filter(f => f.endsWith('.html') && f !== 'tables');

tableFiles.forEach(file => {
    const dest = path.join(doubleTablesDir, file);
    const content = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Redirecting to ${file}...</title>
    <meta http-equiv="refresh" content="0; url=../${file}">
    <script>
        window.location.replace("../${file}" + window.location.search + window.location.hash);
    </script>
</head>
<body>
    <p>Redirecting to <a href="../${file}">${file}</a>...</p>
</body>
</html>
`;
    fs.writeFileSync(dest, content, 'utf8');
    console.log('Created double-tables stub:', file);
});

console.log('All double-tables stubs created successfully.');
