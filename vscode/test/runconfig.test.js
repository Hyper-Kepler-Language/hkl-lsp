// Tests for the parts of build/run/debug that need no editor.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { bundledPrograms, makeRunnable, compilerCandidates, outputFor, buildArgs, nativeDebugConfig } = require('../runconfig');

const exeSuffix = process.platform === 'win32' ? '.exe' : '';
const file = path.join('work', 'app', 'main.hkl');

// The program goes into `build` next to the file; each kind of build has its own name.
assert.strictEqual(outputFor(file, 'plain'), path.join('work', 'app', 'build', `main${exeSuffix}`));
assert.strictEqual(outputFor(file, 'debug'), path.join('work', 'app', 'build', `main-debug${exeSuffix}`));
assert.strictEqual(outputFor(file, 'release'), path.join('work', 'app', 'build', `main-release${exeSuffix}`));

assert.deepStrictEqual(buildArgs(file, 'out', 'plain'), ['build', file, '-o', 'out']);
assert.deepStrictEqual(buildArgs(file, 'out', 'debug'), ['build', file, '-o', 'out', '--debug']);
assert.deepStrictEqual(buildArgs(file, 'out', 'release'), ['build', file, '-o', 'out', '--release']);

// The compiler that comes with the extension is preferred over a local build.
const candidates = compilerCandidates(path.join('ext'), [path.join('folder')]);
assert.ok(candidates[0].startsWith(path.join('ext', 'server')));
assert.ok(candidates.includes(path.join('folder', 'build', `hklc${exeSuffix}`)));

// The debugger that takes over depends on the platform and on what is installed.
const launch = { name: 'Run', exe: 'main.exe', args: ['a'], cwd: 'dir', stopAtEntry: false };
assert.strictEqual(nativeDebugConfig({ cpptools: true, codelldb: true }, launch, 'win32').type, 'cppvsdbg');
assert.strictEqual(nativeDebugConfig({ cpptools: false, codelldb: true }, launch, 'win32').type, 'lldb');
assert.strictEqual(nativeDebugConfig({ cpptools: true, codelldb: true }, launch, 'linux').type, 'lldb');
const gdb = nativeDebugConfig({ cpptools: true, codelldb: false }, launch, 'linux');
assert.deepStrictEqual([gdb.type, gdb.MIMode, gdb.program, gdb.args, gdb.cwd], ['cppdbg', 'gdb', 'main.exe', ['a'], 'dir']);
assert.strictEqual(nativeDebugConfig({ cpptools: true, codelldb: false }, launch, 'darwin').MIMode, 'lldb');
assert.strictEqual(nativeDebugConfig({ cpptools: false, codelldb: false }, launch, 'win32'), undefined);

// The programs in the extension's `server` folder are marked runnable when unpacking
// lost that; a program that is not there is no error.
const programs = bundledPrograms(path.join('ext'));
assert.deepStrictEqual(programs, [path.join('ext', 'server', `hkl-lsp${exeSuffix}`), path.join('ext', 'server', `hklc${exeSuffix}`)]);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'hkl-runnable-'));
try {
    const program = path.join(scratch, 'hklc');
    fs.writeFileSync(program, '');
    fs.chmodSync(program, 0o644);
    makeRunnable([program, path.join(scratch, 'missing')]);
    if (process.platform !== 'win32') {
        assert.strictEqual(fs.statSync(program).mode & 0o777, 0o755);
    }
} finally {
    fs.rmSync(scratch, { recursive: true, force: true });
}

console.log('runconfig tests passed');
