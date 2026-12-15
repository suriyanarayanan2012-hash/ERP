const { execSync } = require('child_process');

try {
    const tasklist = execSync('tasklist /fi "imagename eq php.exe" /fo csv /nh').toString();
    const pids = tasklist.split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
            const parts = line.split(',');
            return parts[1] ? parts[1].replace(/"/g, '') : null;
        })
        .filter(Boolean);

    console.log('Active PHP PIDs:', pids);

    for (const pid of pids) {
        try {
            const cmd = execSync(`powershell -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}').CommandLine"`).toString().trim();
            console.log(`PID ${pid}: ${cmd}`);
        } catch (e) {
            console.log(`PID ${pid}: (unknown)`);
        }
    }
} catch (e) {
    console.error(e.message);
}
