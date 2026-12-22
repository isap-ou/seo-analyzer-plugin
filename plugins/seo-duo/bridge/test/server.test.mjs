import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const serverFile = fileURLToPath(new URL('../src/server.mjs', import.meta.url));
const fakeCodex = fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url));

const waitFor = async (condition) => {
    const end = Date.now() + 10_000;

    while (!condition()) {
        assert.ok(Date.now() < end, 'The condition did not become true in time.');
        await new Promise((resolve) => setTimeout(resolve, 25));
    }
};

const isRunning = (pid) => {
    try {
        process.kill(pid, 0);

        return true;
    } catch {
        return false;
    }
};

describe('MCP server', () => {
    let directory;
    let record;
    let bridge;
    let exited;
    let lastId;
    let waiting;

    const startBridge = async (environment = {}) => {
        bridge = spawn(process.execPath, [serverFile], {
            env: {
                PATH: process.env.PATH,
                TMPDIR: directory,
                SEO_DUO_CODEX_BIN: fakeCodex,
                FAKE_CODEX_RECORD: record,
                ...environment,
            },
            stdio: ['pipe', 'pipe', 'inherit'],
        });
        exited = new Promise((resolve) => bridge.on('exit', resolve));
        lastId = 0;
        waiting = new Map();
        createInterface({ input: bridge.stdout }).on('line', (line) => {
            const message = JSON.parse(line);
            waiting.get(message.id)?.(message.result);
        });

        await request('initialize', {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'test', version: '0' },
        });
        bridge.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
    };

    const request = (method, params) =>
        new Promise((resolve) => {
            lastId += 1;
            waiting.set(lastId, resolve);
            bridge.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: lastId, method, params })}\n`);
        });

    const call = async (name, input) => {
        const result = await request('tools/call', { name, arguments: input });

        return { isError: result.isError === true, text: result.content[0].text };
    };

    const callJson = async (name, input) => {
        const { isError, text } = await call(name, input);

        return { isError, ...JSON.parse(text) };
    };

    beforeEach(() => {
        directory = mkdtempSync(join(tmpdir(), 'seo-duo-server-test-'));
        record = join(directory, 'record.json');
    });

    afterEach(async () => {
        bridge.kill('SIGTERM');
        await exited;
        rmSync(directory, { recursive: true, force: true });
    });

    test('runs a round and gives the report', async () => {
        await startBridge();

        const started = await callJson('codex_start', { task: 'Audit example.com', paid_tools: [] });
        assert.equal(started.status, 'running');

        const result = await callJson('codex_result', { job_id: started.job_id, wait_seconds: 20 });
        assert.equal(result.isError, false);
        assert.equal(result.status, 'completed');
        assert.equal(result.report, 'Report for: Audit example.com');

        const next = await callJson('codex_continue', { thread_id: result.thread_id, prompt: 'Critique', paid_tools: [] });
        assert.equal((await callJson('codex_result', { job_id: next.job_id, wait_seconds: 20 })).report, 'Report for: Critique');
    });

    test('gives bad input, a failed job and an unknown job as errors', async () => {
        await startBridge({ FAKE_CODEX_MODE: 'fail' });

        assert.equal((await call('codex_start', { task: 'x', paid_tools: ['link-integration'] })).isError, true);
        assert.equal((await callJson('codex_continue', { thread_id: '--last', prompt: 'x', paid_tools: [] })).isError, true);
        assert.deepEqual(await callJson('codex_result', { job_id: 'none' }), {
            isError: true,
            job_id: 'none',
            status: 'not_found',
        });

        const { job_id: jobId } = await callJson('codex_start', { task: 'x', paid_tools: [] });
        const failed = await callJson('codex_result', { job_id: jobId, wait_seconds: 20 });
        assert.equal(failed.isError, true);
        assert.match(failed.message, /usage limit reached/);
    });

    for (const [name, stop] of [
        ['the client closes stdin', () => bridge.stdin.end()],
        ['the bridge gets SIGHUP', () => bridge.kill('SIGHUP')],
    ]) {
        test(`refuses a second job, and stops Codex when ${name}`, async () => {
            await startBridge({ FAKE_CODEX_MODE: 'hang' });
            const { job_id: jobId } = await callJson('codex_start', { task: 'x', paid_tools: [] });
            await waitFor(() => existsSync(record) && readFileSync(record, 'utf8').endsWith('}'));
            const { pid, cwd } = JSON.parse(readFileSync(record, 'utf8'));

            const second = await callJson('codex_start', { task: 'y', paid_tools: [] });
            assert.deepEqual([second.isError, second.status, second.job_id], [true, 'busy', jobId]);

            stop();
            await exited;

            await waitFor(() => !isRunning(pid));
            assert.equal(existsSync(cwd), false);
        });
    }
});
