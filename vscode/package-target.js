// Packs the extension for one system: a .vsix with that system's compiler and
// language server in `server/`. The release workflow runs it once per system.
//
//   node package-target.js <target> <version> <folder> [--pre-release] [-o <file>]
//
//   <target>   a VS Code target: win32-x64, win32-arm64, linux-x64, linux-arm64,
//              alpine-x64, alpine-arm64, darwin-x64, darwin-arm64
//   <version>  the version of the package, major.minor.patch (the Marketplace takes
//              nothing after it); package.json is not changed
//   <folder>   the folder with that system's hklc and hkl-lsp (hklc.exe and
//              hkl-lsp.exe for Windows), as in the archives of a release
//   -o <file>  where the package goes; by default hkl-<target>-<version>.vsix here
//
// The Linux programs are static (musl), so linux-* and alpine-* take the same ones.
// For a package of this machine only, with no target, `npm run package` is enough.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const TARGETS = ['win32-x64', 'win32-arm64', 'linux-x64', 'linux-arm64', 'alpine-x64', 'alpine-arm64', 'darwin-x64', 'darwin-arm64'];
const USAGE = 'usage: node package-target.js <target> <version> <folder> [--pre-release] [-o <file>]';

function fail(message) {
    console.error(message);
    process.exit(2);
}

const positional = [];
let out;
let preRelease = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--pre-release') {
        preRelease = true;
    } else if (args[i] === '-o' || args[i] === '--out') {
        out = args[++i];
        if (!out) {
            fail(USAGE);
        }
    } else if (args[i].startsWith('-')) {
        fail(`unknown option ${args[i]}\n${USAGE}`);
    } else {
        positional.push(args[i]);
    }
}
if (positional.length !== 3) {
    fail(USAGE);
}
const [target, version, folder] = positional;
if (!TARGETS.includes(target)) {
    fail(`unknown target ${target}: one of ${TARGETS.join(', ')}`);
}
if (!/^\d+\.\d+\.\d+$/.test(version)) {
    fail(`the version must be major.minor.patch, such as 0.3.0, not ${version}: the Marketplace takes no more`);
}

const here = __dirname;
const ending = target.startsWith('win32-') ? '.exe' : '';
const programs = [`hklc${ending}`, `hkl-lsp${ending}`];
for (const program of programs) {
    if (!fs.existsSync(path.join(folder, program))) {
        fail(`${path.join(folder, program)} is not there: ${target} needs ${programs.join(' and ')}`);
    }
}

// Only this system's programs go into the package.
const server = path.join(here, 'server');
fs.rmSync(server, { recursive: true, force: true });
fs.mkdirSync(server, { recursive: true });
for (const program of programs) {
    const copy = path.join(server, program);
    fs.copyFileSync(path.join(folder, program), copy);
    // Kept in the package where the file system has the mark (not on Windows); the
    // extension sets it at start where unpacking loses it.
    fs.chmodSync(copy, 0o755);
}

out = path.resolve(out ?? `hkl-${target}-${version}.vsix`);
const vsce = path.join(here, 'node_modules', '@vscode', 'vsce', 'vsce');
if (!fs.existsSync(vsce)) {
    fail(`vsce is not installed: run npm install in ${here}`);
}
// The version goes into the package only: package.json stays as it is, and there is
// no commit or tag.
const vsceArgs = [vsce, 'package', version, '--no-update-package-json', '--no-git-tag-version', '--no-dependencies', '--target', target, '-o', out];
if (preRelease) {
    vsceArgs.push('--pre-release');
}
console.log(`== ${target} ${version}${preRelease ? ' (pre-release)' : ''}: ${out}`);
const result = spawnSync(process.execPath, vsceArgs, { cwd: here, stdio: 'inherit' });
if (result.error) {
    fail(`vsce did not run: ${result.error.message}`);
}
process.exit(result.status ?? 1);
