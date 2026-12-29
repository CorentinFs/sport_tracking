const { spawnSync } = require('node:child_process');
const { copyFileSync } = require('node:fs');
const path = require('node:path');

const appDirectory = path.resolve(__dirname, '..');
const backendDirectory = path.resolve(appDirectory, '..', 'sport_tracking_api');
const isWindows = process.platform === 'win32';
const mavenCommand = isWindows ? process.env.ComSpec || 'cmd.exe' : './mvnw';
const mavenArguments = isWindows
    ? ['/d', '/s', '/c', 'call mvnw.cmd clean package']
    : ['clean', 'package'];
const result = spawnSync(mavenCommand, mavenArguments, {
    cwd: backendDirectory,
    stdio: 'inherit',
});

if (result.error) {
    throw result.error;
}
if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
} else {
    const backendJar = path.join(backendDirectory, 'target', 'tracking-1.0.0-SNAPSHOT.jar');
    const packagedJar = path.join(appDirectory, 'src', 'target', 'tracking-1.0.0-SNAPSHOT.jar');
    copyFileSync(backendJar, packagedJar);
}
