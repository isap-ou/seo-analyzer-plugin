#!/usr/bin/env node
// A stand-in for the Codex CLI in the bridge tests. FAKE_CODEX_MODE selects the behavior,
// FAKE_CODEX_RECORD names a file that receives the arguments, the environment keys and the prompt.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const NEW_THREAD = '01a28541-0000-7000-8000-000000000001';
const args = process.argv.slice(2);
const mode = process.env.FAKE_CODEX_MODE ?? 'ok';
// The last line of Codex 0.178.0 when the required server answers 401 (the type names are shortened).
const REQUIRED_SERVER_SIGN_IN =
    'Error: thread/start: thread/start failed: error creating thread: Fatal error: Failed to initialize session: ' +
    'required MCP servers failed to initialize: seo-analyzer: handshaking with MCP server failed: Send message error ' +
    'Transport [codex_rmcp_client::tool_list_changes::ToolListChanges<…>] error: Auth required, when send initialize request\n';

if (args[0] === 'login' && args[1] === 'status') {
    if (process.env.FAKE_CODEX_LOGIN_RECORD) {
        writeFileSync(process.env.FAKE_CODEX_LOGIN_RECORD, JSON.stringify({ args }));
    }

    if (mode === 'login-broken') {
        process.stderr.write('Error loading config.toml: invalid value\n');
        process.exit(1);
    }

    process.stdout.write(`${process.env.FAKE_CODEX_LOGIN ?? 'Logged in using ChatGPT'}\n`);
    process.exit(0);
}

const prompt = readFileSync(0, 'utf8');

if (process.env.FAKE_CODEX_RECORD) {
    writeFileSync(
        process.env.FAKE_CODEX_RECORD,
        JSON.stringify({ args, pid: process.pid, envKeys: Object.keys(process.env), cwd: process.cwd(), prompt }),
    );
}

const writeReport = () => {
    const outputFile = args[args.indexOf('-o') + 1];
    writeFileSync(outputFile, mode === 'empty' ? '' : `Report for: ${prompt.split('\n').at(-1)}`);
};

if (mode === 'hang') {
    setTimeout(() => {}, 60_000);
} else if (mode === 'stubborn') {
    process.on('SIGTERM', () => {});
    setTimeout(() => {}, 60_000);
} else if (mode === 'fail') {
    process.stderr.write('fatal: usage limit reached\n');
    process.exit(1);
} else if (mode === 'turn-failed') {
    // Real Codex with --json writes the errors of a turn to stdout, not to stderr.
    const message = "You've hit your usage limit. Try again later.";
    process.stdout.write(`${JSON.stringify({ type: 'thread.started', thread_id: NEW_THREAD })}\n`);
    process.stdout.write(`${JSON.stringify({ type: 'turn.started' })}\n`);
    process.stdout.write(`${JSON.stringify({ type: 'error', message })}\n`);
    process.stdout.write(`${JSON.stringify({ type: 'turn.failed', error: { message } })}\n`);
    process.exit(1);
} else if (mode === 'auth-required') {
    process.stderr.write(
        'WARN codex_mcp_startup: MCP server unavailable server_name="seo-analyzer" reason="authentication required; sign in to the MCP server"\n' +
            REQUIRED_SERVER_SIGN_IN,
    );
    process.exit(1);
} else if (mode === 'auth-required-no-warning') {
    // With RUST_LOG=error in its environment, Codex writes no WARN line.
    process.stderr.write(REQUIRED_SERVER_SIGN_IN);
    process.exit(1);
} else if (mode === 'mcp-failed') {
    process.stderr.write(
        'ERROR MCP server failed server_name="seo-analyzer": connection refused\n' +
            'Error: thread/start failed: required MCP servers failed to initialize: seo-analyzer\n',
    );
    process.exit(1);
} else {
    const resumeIndex = args.indexOf('resume');
    const threadId = resumeIndex === -1 ? NEW_THREAD : args[args.length - 2];

    if (mode !== 'no-thread') {
        process.stdout.write(`${JSON.stringify({ type: 'thread.started', thread_id: threadId })}\n`);
    }

    if (mode === 'late-warning') {
        process.stderr.write(
            'WARN codex_mcp_startup: MCP server unavailable server_name="seo-analyzer" reason="authentication required; sign in to the MCP server"\n',
        );
    }

    process.stdout.write('not json progress line\n');
    writeReport();
    process.stdout.write(`${JSON.stringify({ type: 'turn.completed' })}\n`);

    if (mode === 'orphan-pipe') {
        // A child that keeps the stdout and stderr pipes of Codex open after Codex exits.
        spawn('sleep', ['30'], { stdio: ['ignore', 'inherit', 'inherit'] });
    }

    process.exit(0);
}
