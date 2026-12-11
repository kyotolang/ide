'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const vscode = require('vscode');

class Connection {
    constructor(compiler, output, onNotification) {
        this.output = output;
        this.onNotification = onNotification;
        this.nextId = 1;
        this.pending = new Map();
        this.buffer = Buffer.alloc(0);
        this.expectedLength = null;
        this.closed = false;
        this.child = spawn(compiler, ['lsp'], { stdio: ['pipe', 'pipe', 'pipe'] });
        this.child.stdout.on('data', chunk => this.receive(chunk));
        this.child.stderr.on('data', chunk => output.append(chunk.toString('utf8')));
        this.child.on('error', error => this.stop(error));
        this.child.on('exit', code => this.stop(new Error(`Kyoto language server exited (${code})`)));
    }

    send(message) {
        if (this.closed) throw new Error('Kyoto language server is unavailable');
        const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', ...message }), 'utf8');
        this.child.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
        this.child.stdin.write(body);
    }

    request(method, params) {
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            try { this.send({ id, method, params }); }
            catch (error) { this.pending.delete(id); reject(error); }
        });
    }

    notify(method, params) {
        try { this.send({ method, params }); }
        catch (error) { this.output.appendLine(error.message); }
    }

    receive(chunk) {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        while (true) {
            if (this.expectedLength === null) {
                const end = this.buffer.indexOf('\r\n\r\n');
                if (end < 0) return;
                const match = this.buffer.subarray(0, end).toString('ascii').match(/Content-Length:\s*(\d+)/i);
                this.buffer = this.buffer.subarray(end + 4);
                if (!match) { this.output.appendLine('Invalid language server response'); return; }
                this.expectedLength = Number(match[1]);
            }
            if (this.buffer.length < this.expectedLength) return;
            const body = this.buffer.subarray(0, this.expectedLength);
            this.buffer = this.buffer.subarray(this.expectedLength);
            this.expectedLength = null;
            let message;
            try { message = JSON.parse(body.toString('utf8')); }
            catch (error) { this.output.appendLine(error.message); continue; }
            if (Object.prototype.hasOwnProperty.call(message, 'id')) {
                const pending = this.pending.get(message.id);
                if (!pending) continue;
                this.pending.delete(message.id);
                if (message.error) pending.reject(new Error(message.error.message));
                else pending.resolve(message.result);
            } else if (message.method) this.onNotification(message);
        }
    }

    stop(error) {
        if (this.closed) return;
        this.closed = true;
        this.output.appendLine(error.message);
        for (const pending of this.pending.values()) pending.reject(error);
        this.pending.clear();
    }

    dispose() {
        if (!this.closed) this.child.kill();
        this.stop(new Error('Kyoto language server stopped'));
    }
}

function findCompiler() {
    const configured = vscode.workspace.getConfiguration('kyoto').get('compilerPath', '');
    if (configured) return configured;
    const windows = process.platform === 'win32';
    const executable = windows ? 'kyoto.exe' : 'kyoto';
    const bundled = path.join(__dirname, 'bin', executable);
    if (fs.existsSync(bundled)) return bundled;
    const buildDirs = windows ? ['build-native-cmake', 'build-native', 'build'] : ['build', 'build-linux'];
    for (const folder of vscode.workspace.workspaceFolders || []) {
        for (const dir of buildDirs) {
            const candidate = path.join(folder.uri.fsPath, dir, 'bin', executable);
            if (fs.existsSync(candidate)) return candidate;
        }
    }
    return executable;
}

function toRange(value) {
    return new vscode.Range(value.start.line, value.start.character,
        value.end.line, value.end.character);
}

async function activate(context) {
    const output = vscode.window.createOutputChannel('Kyoto');
    const diagnostics = vscode.languages.createDiagnosticCollection('kyoto');
    context.subscriptions.push(output, diagnostics);
    const connection = new Connection(findCompiler(), output, message => {
        if (message.method !== 'textDocument/publishDiagnostics') return;
        const { uri, diagnostics: reported } = message.params;
        diagnostics.set(vscode.Uri.parse(uri), (reported || []).map(item => {
            const diagnostic = new vscode.Diagnostic(toRange(item.range), item.message,
                item.severity === 2 ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error);
            diagnostic.source = item.source || 'kyoto';
            return diagnostic;
        }));
    });
    context.subscriptions.push(connection);
    try {
        await connection.request('initialize', {
            processId: process.pid,
            rootUri: vscode.workspace.workspaceFolders?.[0]?.uri.toString() || null,
            capabilities: {},
        });
    } catch (error) {
        output.appendLine(error.message);
        vscode.window.showWarningMessage('Kyoto language server could not start. Set kyoto.compilerPath to the Linux compiler path.');
        return;
    }
    connection.notify('initialized', {});

    const selector = { language: 'kyoto', scheme: 'file' };
    const isKyoto = document => document.languageId === 'kyoto' && document.uri.scheme === 'file';
    const open = document => connection.notify('textDocument/didOpen', {
        textDocument: {
            uri: document.uri.toString(), languageId: 'kyoto',
            version: document.version, text: document.getText(),
        },
    });
    for (const document of vscode.workspace.textDocuments) if (isKyoto(document)) open(document);
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(document => {
        if (isKyoto(document)) open(document);
    }));
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(event => {
        if (!isKyoto(event.document)) return;
        connection.notify('textDocument/didChange', {
            textDocument: { uri: event.document.uri.toString(), version: event.document.version },
            contentChanges: [{ text: event.document.getText() }],
        });
    }));
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(document => {
        if (isKyoto(document))
            connection.notify('textDocument/didSave', { textDocument: { uri: document.uri.toString() } });
    }));
    context.subscriptions.push(vscode.workspace.onDidCloseTextDocument(document => {
        if (!isKyoto(document)) return;
        connection.notify('textDocument/didClose', { textDocument: { uri: document.uri.toString() } });
        diagnostics.delete(document.uri);
    }));

    context.subscriptions.push(vscode.languages.registerCompletionItemProvider(selector, {
        async provideCompletionItems(document, position) {
            const items = await connection.request('textDocument/completion', {
                textDocument: { uri: document.uri.toString() }, position,
            });
            return (items || []).map(item => {
                const completion = new vscode.CompletionItem(item.label, item.kind);
                completion.detail = item.detail;
                return completion;
            });
        },
    }, ':', '.'));
    context.subscriptions.push(vscode.languages.registerHoverProvider(selector, {
        async provideHover(document, position) {
            const hover = await connection.request('textDocument/hover', {
                textDocument: { uri: document.uri.toString() }, position,
            });
            return hover ? new vscode.Hover(new vscode.MarkdownString(hover.contents.value)) : null;
        },
    }));
    context.subscriptions.push(vscode.languages.registerDefinitionProvider(selector, {
        async provideDefinition(document, position) {
            const definition = await connection.request('textDocument/definition', {
                textDocument: { uri: document.uri.toString() }, position,
            });
            return definition ? new vscode.Location(vscode.Uri.parse(definition.uri), toRange(definition.range)) : null;
        },
    }));
}

module.exports = { activate };
