// The parts of building and running that need no editor: the programs that come with
// the extension, where the compiler is looked for, what it is called with, where the
// program goes, and which debugger takes over.
// Kept apart from `run.js` so that they can be tested with plain node.

const fs = require('fs');
const path = require('path');

const WINDOWS = process.platform === 'win32';
const COMPILER = WINDOWS ? 'hklc.exe' : 'hklc';
const SERVER = WINDOWS ? 'hkl-lsp.exe' : 'hkl-lsp';

/** The programs that come with the extension, in its `server` folder. */
function bundledPrograms(extensionPath) {
    return [path.join(extensionPath, 'server', SERVER), path.join(extensionPath, 'server', COMPILER)];
}

/**
 * Makes sure each of `files` may be run. A `.vsix` is a zip, and unpacking it may lose
 * that a file is a program: on Linux and macOS the file is then marked so (0o755).
 * A file that is not there is left alone. Windows has no such mark.
 */
function makeRunnable(files, platform = process.platform) {
    if (platform === 'win32') {
        return;
    }
    for (const file of files) {
        try {
            fs.accessSync(file, fs.constants.X_OK);
        } catch (error) {
            if (error.code === 'ENOENT') {
                continue;
            }
            try {
                fs.chmodSync(file, 0o755);
            } catch (chmodError) {
                console.warn(`hkl: cannot make ${file} runnable: ${chmodError}`);
            }
        }
    }
}

/**
 * The places the compiler may be, best first: the one that comes with the extension,
 * then one built in the compiler's source tree (the extension's own, or an open
 * folder) by `bootstrap.ps1`: `build/hklc.exe`.
 */
function compilerCandidates(extensionPath, folders) {
    const candidates = [path.join(extensionPath, 'server', COMPILER)];
    const roots = [path.join(extensionPath, '..', '..'), ...folders];
    for (const root of roots) {
        candidates.push(path.join(root, 'build', COMPILER));
    }
    return candidates;
}

/**
 * Where the program built from `file` goes: a `build` folder next to it. Each kind of
 * build has its own name, so a debug build does not replace the normal one.
 * `kind` is 'plain', 'release' or 'debug'.
 */
function outputFor(file, kind) {
    const name = path.basename(file, path.extname(file));
    const suffix = kind === 'plain' ? '' : `-${kind}`;
    return path.join(path.dirname(file), 'build', `${name}${suffix}${WINDOWS ? '.exe' : ''}`);
}

/** The arguments `hklc` is called with to build `file` into `exe`. */
function buildArgs(file, exe, kind) {
    const args = ['build', file, '-o', exe];
    if (kind !== 'plain') {
        args.push(`--${kind}`);
    }
    return args;
}

/**
 * The launch configuration that hands a built program to a debugger for native code.
 * `installed` says which debugger extensions there are: `{ cpptools, codelldb }`.
 * Gives `undefined` when there is none.
 */
function nativeDebugConfig(installed, launch, platform = process.platform) {
    const { name, exe, args, cwd, stopAtEntry } = launch;
    const cpp = () => {
        if (platform === 'win32') {
            // clang builds for the Visual Studio debugger on Windows.
            return { type: 'cppvsdbg', request: 'launch', name, program: exe, args, cwd, stopAtEntry, environment: [], console: 'integratedTerminal' };
        }
        const MIMode = platform === 'darwin' ? 'lldb' : 'gdb';
        return { type: 'cppdbg', request: 'launch', name, program: exe, args, cwd, stopAtEntry, environment: [], externalConsole: false, MIMode };
    };
    const lldb = () => ({ type: 'lldb', request: 'launch', name, program: exe, args, cwd, stopOnEntry: stopAtEntry });
    if (platform === 'win32') {
        return installed.cpptools ? cpp() : installed.codelldb ? lldb() : undefined;
    }
    return installed.codelldb ? lldb() : installed.cpptools ? cpp() : undefined;
}

module.exports = { COMPILER, SERVER, bundledPrograms, makeRunnable, compilerCandidates, outputFor, buildArgs, nativeDebugConfig };
