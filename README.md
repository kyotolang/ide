# Kyoto for VS Code

Open a `.kyo` file to get syntax highlighting. With the Kyoto language server running, VS Code also shows errors and offers completion, hover information, and Go to Definition.

## Install

Install the VSIX in the VS Code host where you edit your project. For a local Windows workspace, install it locally. For a WSL workspace, connect to WSL in VS Code and install it there.

To build a VSIX from this checkout, run the packaging script from the extension directory in Bash. It needs Node.js and npm.

```sh
cd vscode
bash package-vsix.sh
```

Install the generated file using **Extensions: Install from VSIX…** in the Command Palette. Open a `.kyo` file and check that the language mode says **Kyoto**.

## Enable the language server

Build or unpack Kyoto for your workspace's platform. The compiler needs its language server files and Node.js on the workspace host's `PATH`. Open a project folder with a `kyoto.mod` at its root. [Kyoto compiler and build instructions](https://github.com/kyotolang/kyoto)

The extension looks for Kyoto in the workspace build directories and on `PATH`. For a compiler installed elsewhere, set `kyoto.compilerPath` in the workspace settings. For example, a Windows workspace can use:

```json
{
  "kyoto.compilerPath": "/path/to/kyoto.exe"
}
```

Reload the window after changing the setting. If the server fails to start, open **View: Toggle Output** and choose **Kyoto**.

## Develop the extension

Open `vscode/` in VS Code and start an Extension Development Host with F5. Rebuild the VSIX after changing the extension or its TextMate grammar. After rebuilding just the compiler, reload the editor window to restart the language server.

Completion covers local names, imported members, and visible fields of named structs. Go to Definition and diagnostics use the unsaved text in open files.

## License

See [LICENSE](vscode/LICENSE).
