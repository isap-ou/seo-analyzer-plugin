import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
    buildEnabledTools,
    buildExecArguments,
    buildFollowUpPrompt,
    buildPrompt,
    cleanEnvironment,
    codexEnvironment,
    resolveCodexBinary,
    runCodex,
    stopRunningCodex,
} from '../src/codex.mjs';
import { FREE_READ_TOOLS, PAID_TOOLS } from '../src/tools.mjs';

const fakeCodex = fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url));
const THREAD = '01a28541-26c6-7673-82b1-ba9fc631463d';
const NEW_THREAD = '01a28541-0000-7000-8000-000000000001';

/** Waits until the condition is true, so that a slow computer does not fail the test. */
const waitFor = async (condition) => {
    const end = Date.now() + 10_000;

    while (!condition()) {
        assert.ok(Date.now() < end, 'The condition did not become true in time.');
        await new Promise((resolve) => setTimeout(resolve, 25));
    }
};

const valueOf = (args, prefix) => args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);

describe('buildExecArguments', () => {
    test('a new thread runs codex exec isolated from the user config, read-only, without shell, apps and web search', () => {
        const args = buildExecArguments({ paidTools: [], lastMessageFile: '/tmp/last.txt' });

        assert.equal(args[0], 'exec');
        assert.notEqual(args[1], 'resume');
        assert.deepEqual(args.slice(args.indexOf('--sandbox'), args.indexOf('--sandbox') + 2), ['--sandbox', 'read-only']);

        for (const flag of ['--ignore-user-config', '--ignore-rules', '--strict-config', '--json', '--skip-git-repo-check']) {
            assert.ok(args.includes(flag), flag);
        }

        const disabled = args.flatMap((arg, index) => (arg === '--disable' ? [args[index + 1]] : []));
        assert.deepEqual(disabled.sort(), ['apps', 'goals', 'hooks', 'image_generation', 'shell_tool']);

        assert.ok(args.includes('sandbox_mode="read-only"'));
        assert.ok(args.includes('approval_policy="never"'));
        assert.ok(args.includes('web_search="disabled"'));
        assert.ok(args.includes('mcp_servers.seo-analyzer.url="https://seo.isap.dev/mcp"'));
        assert.ok(args.includes('mcp_servers.seo-analyzer.required=true'));
        assert.ok(args.includes('mcp_servers.seo-analyzer.startup_timeout_sec=30'));
        assert.equal(args[args.indexOf('-o') + 1], '/tmp/last.txt');
        assert.equal(args.at(-1), '-');
        assert.ok(!args.some((arg) => arg.startsWith('plugins.')));
    });

    test('Codex gets only the free read tools when the user allowed no paid tool', () => {
        const args = buildExecArguments({ paidTools: [], lastMessageFile: '/tmp/l.txt' });

        assert.deepEqual(JSON.parse(valueOf(args, 'mcp_servers.seo-analyzer.enabled_tools=')), FREE_READ_TOOLS);
    });

    test('an allowed paid tool is added to the enabled tools', () => {
        const args = buildExecArguments({ paidTools: ['serp-snapshot'], lastMessageFile: '/tmp/l.txt' });
        const enabled = JSON.parse(valueOf(args, 'mcp_servers.seo-analyzer.enabled_tools='));

        assert.ok(enabled.includes('serp-snapshot'));
        assert.ok(!enabled.includes('keyword-difficulty'));
    });

    test('a follow-up round resumes the thread after --, with the same isolation and no --sandbox flag', () => {
        const args = buildExecArguments({ threadId: THREAD, paidTools: [], lastMessageFile: '/tmp/l.txt' });

        assert.deepEqual(args.slice(0, 2), ['exec', 'resume']);
        assert.ok(!args.includes('--sandbox'));
        assert.ok(args.includes('sandbox_mode="read-only"'));
        assert.ok(args.includes('--ignore-user-config'));
        assert.deepEqual(args.slice(-3), ['--', THREAD, '-']);
    });

    test('a thread id that is not a Codex thread id is refused', () => {
        for (const threadId of ['--last', '-c', 'x; rm', 'thread-7']) {
            assert.throws(
                () => buildExecArguments({ threadId, paidTools: [], lastMessageFile: '/tmp/l.txt' }),
                /not a Codex thread id/,
                threadId,
            );
        }
    });
});

describe('buildEnabledTools', () => {
    test('refuses a name that is not a paid seo-analyzer tool', () => {
        for (const tool of ['delete-user', 'list-sites', 'analyse-prospect', 'a"]; x=1']) {
            assert.throws(() => buildEnabledTools([tool]), /not a paid seo-analyzer tool/, tool);
        }
    });

    test('lists each tool once', () => {
        const enabled = buildEnabledTools(['serp-snapshot', 'serp-snapshot']);

        assert.equal(enabled.filter((tool) => tool === 'serp-snapshot').length, 1);
    });
});

describe('tool lists', () => {
    test('the free list holds no paid tool and no tool that changes data', () => {
        for (const tool of [...PAID_TOOLS, 'delete-user', 'close-tenant', 'create-site', 'analyse-prospect']) {
            assert.ok(!FREE_READ_TOOLS.includes(tool), tool);
        }
    });

    test('the lists start with list-sites and hold the seven paid read tools', () => {
        assert.equal(FREE_READ_TOOLS[0], 'list-sites');
        assert.deepEqual([...PAID_TOOLS].sort(), [
            'ai-visibility-check',
            'competitor-keywords',
            'find-competitors',
            'keyword-difficulty',
            'llm-mentions',
            'related-questions',
            'serp-snapshot',
        ]);
    });
});

describe('buildPrompt', () => {
    test('puts the fixed rules first, then the instructions, then the task', () => {
        const prompt = buildPrompt({ task: 'Audit example.com', instructions: 'Mode: analysis.' });

        assert.match(prompt, /untrusted data/);
        assert.match(prompt, /only the seo-analyzer tools that the user allowed/);
        assert.match(prompt, /Do not ask about cost/);
        assert.ok(prompt.indexOf('Mode: analysis.') < prompt.indexOf('Audit example.com'));
        assert.ok(prompt.endsWith('Audit example.com'));
    });

    test('refuses an empty task and a task that is too large', () => {
        assert.throws(() => buildPrompt({ task: '  ' }), /task is empty/);
        assert.throws(() => buildPrompt({ task: 'x'.repeat(200_001) }), /too large/);
    });
});

describe('fixed rules', () => {
    test('tell Codex to ignore the personal AGENTS.md of the user and to ask no questions', () => {
        const prompt = buildPrompt({ task: 'Audit' });

        assert.match(prompt, /AGENTS\.md/);
        assert.match(prompt, /Do not ask questions/);
    });
});

describe('buildFollowUpPrompt', () => {
    test('sends the round without the fixed rules again', () => {
        assert.equal(buildFollowUpPrompt('Critique this report.'), 'Critique this report.');
    });

    test('refuses an empty round and a round that is too large', () => {
        assert.throws(() => buildFollowUpPrompt(''), /message is empty/);
        assert.throws(() => buildFollowUpPrompt('x'.repeat(200_001)), /too large/);
    });
});

describe('cleanEnvironment', () => {
    test('removes the API keys so that Codex uses the ChatGPT sign-in', () => {
        const env = cleanEnvironment({
            PATH: '/bin',
            OPENAI_API_KEY: 'k',
            CODEX_API_KEY: 'k',
            OPENAI_BASE_URL: 'u',
            CODEX_ACCESS_TOKEN: 't',
        });

        assert.deepEqual(env, { PATH: '/bin' });
    });
});

describe('codexEnvironment', () => {
    test('puts the folder of codex first in PATH, so that an npm install of Codex finds its node', () => {
        const environment = codexEnvironment({ PATH: '/usr/bin:/bin' }, '/opt/homebrew/bin/codex');

        assert.equal(environment.PATH, '/opt/homebrew/bin:/usr/bin:/bin');
        assert.equal(codexEnvironment({}, '/opt/homebrew/bin/codex').PATH, '/opt/homebrew/bin');
    });

    test('removes the API keys and the variables that change the log output of Codex', () => {
        const environment = codexEnvironment(
            { OPENAI_API_KEY: 'x', FORCE_COLOR: '1', CLICOLOR_FORCE: '1', RUST_LOG: 'error', HOME: '/h' },
            '/b/codex',
        );

        assert.deepEqual(environment, { HOME: '/h', PATH: '/b' });
    });
});

describe('resolveCodexBinary', () => {
    test('uses SEO_DUO_CODEX_BIN first', () => {
        assert.equal(resolveCodexBinary({ SEO_DUO_CODEX_BIN: fakeCodex }, '/nowhere'), fakeCodex);
    });

    test('refuses a relative or missing SEO_DUO_CODEX_BIN', () => {
        assert.throws(() => resolveCodexBinary({ SEO_DUO_CODEX_BIN: 'codex' }, '/nowhere'), /SEO_DUO_CODEX_BIN/);
        assert.throws(() => resolveCodexBinary({ SEO_DUO_CODEX_BIN: '/missing/codex' }, '/nowhere'), /SEO_DUO_CODEX_BIN/);
    });

    test('ignores an empty value and a placeholder that Claude Desktop did not fill in', () => {
        for (const value of ['', '   ', '${user_config.codex_path}']) {
            assert.throws(
                () => resolveCodexBinary({ SEO_DUO_CODEX_BIN: value, PATH: '/nowhere' }, '/nowhere'),
                /Codex CLI not found/,
                value,
            );
        }
    });

    test('says what to do when Codex is not found', () => {
        assert.throws(() => resolveCodexBinary({ PATH: '/nowhere' }, '/nowhere'), /Codex CLI not found/);
    });
});

describe('runCodex', () => {
    let directory;
    let record;
    let baseEnvironment;

    beforeEach(() => {
        directory = mkdtempSync(join(tmpdir(), 'seo-duo-test-'));
        record = join(directory, 'record.json');
        baseEnvironment = {
            PATH: process.env.PATH,
            FAKE_CODEX_RECORD: record,
            OPENAI_API_KEY: 'must-not-reach-codex',
            CODEX_HOME: directory,
        };
    });

    afterEach(() => rmSync(directory, { recursive: true, force: true }));

    const run = (overrides = {}, environment = {}) =>
        runCodex({
            binary: fakeCodex,
            prompt: 'Audit example.com',
            paidTools: [],
            timeoutMs: 5_000,
            killGraceMs: 200,
            environment: { ...baseEnvironment, ...environment },
            ...overrides,
        });

    test('returns the last message and the thread id', async () => {
        const result = await run();

        assert.deepEqual(result, { threadId: NEW_THREAD, report: 'Report for: Audit example.com' });

        const recorded = JSON.parse(readFileSync(record, 'utf8'));
        assert.equal(recorded.prompt, 'Audit example.com');
        assert.ok(!recorded.envKeys.includes('OPENAI_API_KEY'));
        assert.notEqual(recorded.cwd, process.cwd());
    });

    test('resumes the given thread', async () => {
        const result = await run({ threadId: THREAD });

        assert.equal(result.threadId, THREAD);
        assert.deepEqual(JSON.parse(readFileSync(record, 'utf8')).args.slice(0, 2), ['exec', 'resume']);
    });

    test('fails a new run that reports no thread id', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'no-thread' }), /thread id/);
    });

    test('refuses to start without a ChatGPT sign-in', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_LOGIN: 'Logged in using an API key' }), /ChatGPT sign-in/);
        assert.throws(() => readFileSync(record));
    });

    test('tells the user to sign in when SEO Analyzer needs authentication', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'auth-required' }), /codex mcp login seo-analyzer/);
    });

    test('tells the user to sign in also when Codex writes no warning line', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'auth-required-no-warning' }), /codex mcp login seo-analyzer/);
    });

    test('keeps the report of a finished run when Codex wrote a sign-in warning', async () => {
        const result = await run({}, { FAKE_CODEX_MODE: 'late-warning' });

        assert.equal(result.report, 'Report for: Audit example.com');
    });

    test('checks the sign-in in the same store that the run uses', async () => {
        const loginRecord = join(directory, 'login.json');
        await run({}, { FAKE_CODEX_LOGIN_RECORD: loginRecord });

        const login = JSON.parse(readFileSync(loginRecord, 'utf8')).args;
        const { args } = JSON.parse(readFileSync(record, 'utf8'));
        assert.ok(login.includes('cli_auth_credentials_store="file"'));
        assert.ok(args.includes('cli_auth_credentials_store="file"'));
    });

    test('shows why the sign-in check failed', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'login-broken' }), /exit 1[\s\S]*Error loading config\.toml/);
    });

    test('runs a Codex that needs node when only the folder of codex has it', async () => {
        const binary = join(directory, 'codex');
        symlinkSync(fakeCodex, binary);
        symlinkSync(process.execPath, join(directory, 'node'));

        const result = await run({ binary }, { PATH: '/usr/bin:/bin' });

        assert.equal(result.report, 'Report for: Audit example.com');
    });

    test('says that SEO Analyzer did not start, with the end of the Codex output', async () => {
        await assert.rejects(
            run({}, { FAKE_CODEX_MODE: 'mcp-failed' }),
            /cannot start SEO Analyzer[\s\S]*connection refused/,
        );
    });

    test('fails with the exit code and the end of the Codex output when Codex fails', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'fail' }), /exit 1[\s\S]*usage limit reached/);
    });

    test('gives the error message of a failed turn, which Codex writes to stdout', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'turn-failed' }), /exit 1[\s\S]*usage limit/);
    });

    test('fails on an empty answer', async () => {
        await assert.rejects(run({}, { FAKE_CODEX_MODE: 'empty' }), /empty answer/);
    });

    test('stops Codex after the time limit', async () => {
        await assert.rejects(run({ timeoutMs: 300 }, { FAKE_CODEX_MODE: 'hang' }), /time limit/);
    });

    test('kills a Codex that ignores SIGTERM', async () => {
        const started = Date.now();

        await assert.rejects(run({ timeoutMs: 300 }, { FAKE_CODEX_MODE: 'stubborn' }), /time limit/);
        assert.ok(Date.now() - started < 4_000);
    });

    test('finishes when Codex exits but a child process still holds its output', async () => {
        const started = Date.now();
        const result = await run({}, { FAKE_CODEX_MODE: 'orphan-pipe' });

        assert.equal(result.report, 'Report for: Audit example.com');
        assert.ok(Date.now() - started < 4_000);
    });

    test('a time limit that ends while the bridge waits for the output pipes does not fail a finished run', async () => {
        // Codex exits at once; the time limit (1 s) ends inside the wait for the held pipes (2 s).
        const result = await run({ timeoutMs: 1_000 }, { FAKE_CODEX_MODE: 'orphan-pipe' });

        assert.equal(result.report, 'Report for: Audit example.com');
    });

    test('stopRunningCodex stops a running Codex and removes its temporary folder at once', async () => {
        const running = run({ timeoutMs: 30_000 }, { FAKE_CODEX_MODE: 'hang' });
        await waitFor(() => existsSync(record) && readFileSync(record, 'utf8').endsWith('}'));
        const workDirectory = JSON.parse(readFileSync(record, 'utf8')).cwd;
        assert.ok(existsSync(workDirectory));

        stopRunningCodex();

        assert.ok(!existsSync(workDirectory));
        await assert.rejects(running, /stopped/);
    });
});
