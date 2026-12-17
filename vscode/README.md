# hkl for Visual Studio Code

Support for the [hkl](https://github.com/Hyper-Kepler-Language/hkl) programming language
in VS Code.

## What it does

- **Highlighting.** A grammar colours `.hkl` files as soon as they open. The language
  server then refines the colours: it tells types, enums, interfaces, parameters,
  fields and methods apart.
- **Errors while you type.** The language server runs the compiler's own parser, type
  checker and borrow checker on every change, so the editor shows what `hklc check`
  would report. Imports of the package, of its dependencies and of the standard
  library are followed.
- **Hover, go to definition, outline and completion.** Within an `import`, completion
  offers the modules of the standard library after `import std::`, the program's own
  modules and packages after `import `, and the names a module offers within
  `import std::text::{ }`.
- **Build, run and debug** the open file, with no `launch.json` or `tasks.json`:
  - Ctrl+Shift+B offers the tasks `hkl: build`, `hkl: run` and `hkl: check`.
  - Ctrl+F5 builds the file and runs the program in a terminal.
  - F5 builds with `hklc build --debug` and starts the program under a debugger.
    Breakpoints in `.hkl` files stop there.

  The same is behind the run button in the editor title and the commands
  `hkl: Build File`, `hkl: Run File` and `hkl: Debug File`. Programs are built into a
  `build` folder next to the main file.

## What it needs

The compiler (`hklc`) and the language server (`hkl-lsp`) come inside the extension.
There is a package for each system: Windows (x64, arm64), Linux (x64, arm64, also
Alpine) and macOS (x64, arm64). VS Code picks the right one.

- Building a program needs `clang` on the PATH, as for `hklc build`.
- Stepping through a program with F5 needs a debugger for native code: the C/C++
  extension (`ms-vscode.cpptools`) or CodeLLDB (`vadimcn.vscode-lldb`). Without one,
  F5 runs the program and says so.

Highlighting and errors while typing need nothing else.

## Settings

| Setting | Default | What it does |
|---|---|---|
| `hkl.server.path` | empty | Path to the `hkl-lsp` program. Empty: the one in the extension, then one built in the hkl source tree (`build/hkl-lsp`), then `hkl-lsp` on the PATH. |
| `hkl.compiler.path` | empty | Path to the `hklc` compiler, used to build, run and debug. Empty: the one in the extension, then one built in the hkl source tree (`build/hklc`), then `hklc` on the PATH. |

A `launch.json` entry of type `hkl` takes `program` (default `${file}`), `args`, `cwd`,
`release` and `stopAtEntry`. A `tasks.json` entry of type `hkl` takes `command`
(`build`, `run` or `check`), `file` and `release`.

The command `hkl: Restart Language Server` starts the server again, for instance after
building a new one.

## Limits

- After a syntax error, only that error is shown. Type errors come back once the file
  parses.
- Go to definition does not find local variables. For a method or field it offers
  every declaration of that name.
- An error inside an imported file is shown at the `import` that brings it in.

## Versions

The extension has the version of the hkl release it comes from, and carries that
release's compiler and language server. A new release updates installed copies.

## Links

- The language and the compiler: https://github.com/Hyper-Kepler-Language/hkl
- The language server and this extension: https://github.com/Hyper-Kepler-Language/hkl-lsp
- Problems: https://github.com/Hyper-Kepler-Language/hkl-lsp/issues
