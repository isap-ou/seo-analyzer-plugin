import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import packageJson from '../package.json' with { type: 'json' };
import {
    buildFollowUpPrompt,
    buildPrompt,
    checkRunInput,
    resolveCodexBinary,
    runCodex,
    stopRunningCodex,
} from './codex.mjs';
import { JobStore } from './jobs.mjs';
import { PAID_TOOLS } from './tools.mjs';

/**
 * The SEO Duo bridge: a local stdio MCP server that lets Claude ask Codex for an independent second opinion.
 * Claude Code starts it from the seo-duo plugin; Claude Desktop starts it from the seo-duo .mcpb extension.
 */

const RUN_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_WAIT_SECONDS = 50;

const jobs = new JobStore();
const server = new McpServer(
    { name: 'seo-duo', version: packageJson.version },
    {
        instructions:
            'Use these tools only inside the seo-duo skill. Codex reads site data itself through its own seo-analyzer ' +
            'connection, limited to read tools and the paid tools that the user allowed. Start a job, then wait for ' +
            'it with codex_result. Never start a second job while one runs.',
    },
);

const paidToolsSchema = z
    .array(z.enum(PAID_TOOLS))
    .describe(
        'The paid seo-analyzer tools that the user allowed for this run. Codex cannot see the other paid tools. ' +
            'An empty list means that the user allowed no paid tool.',
    );

const reply = (result, isError = false) => ({
    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    ...(isError ? { isError: true } : {}),
});

/**
 * @param {() => string} preparePrompt
 * @param {{ threadId?: string, paidTools: string[] }} options
 */
const startJob = (preparePrompt, { threadId, paidTools }) => {
    try {
        checkRunInput({ threadId, paidTools });

        const binary = resolveCodexBinary(process.env);
        const prompt = preparePrompt();
        const started = jobs.start(() =>
            runCodex({
                binary,
                prompt,
                threadId,
                paidTools,
                environment: process.env,
                timeoutMs: RUN_TIMEOUT_MS,
            }),
        );

        return reply(started, started.status === 'busy');
    } catch (error) {
        return reply({ status: 'failed', message: error instanceof Error ? error.message : String(error) }, true);
    }
};

server.registerTool(
    'codex_start',
    {
        title: 'Start an independent Codex analysis',
        description:
            'Starts a new Codex thread for SEO Duo. Codex works without the conclusions of Claude: give it only the ' +
            'task, never your own findings. It uses the ChatGPT plan of the user. Returns a job_id. Do your own ' +
            'analysis while Codex works, and call codex_result only after your own conclusion is written.',
        inputSchema: {
            task: z.string().describe('The task for Codex: site, period, goal and the expected output format.'),
            instructions: z
                .string()
                .optional()
                .describe('The SEO Duo mode and round rules for Codex, from the seo-duo skill.'),
            paid_tools: paidToolsSchema,
        },
    },
    async ({ task, instructions, paid_tools: paidTools }) =>
        startJob(() => buildPrompt({ task, instructions }), { paidTools }),
);

server.registerTool(
    'codex_continue',
    {
        title: 'Continue the Codex thread',
        description:
            'Sends the next round to the same Codex thread, for example the conclusion of Claude for critique. ' +
            'Codex keeps the context of the earlier rounds. Returns a job_id; then call codex_result.',
        inputSchema: {
            thread_id: z.string().min(1).describe('The thread_id from the result of the earlier round.'),
            prompt: z.string().describe('The message for this round.'),
            paid_tools: paidToolsSchema,
        },
    },
    async ({ thread_id: threadId, prompt, paid_tools: paidTools }) =>
        startJob(() => buildFollowUpPrompt(prompt), { threadId, paidTools }),
);

server.registerTool(
    'codex_result',
    {
        title: 'Get the Codex result',
        description:
            'Waits up to wait_seconds for a job, then gives its status: running, completed (report and thread_id), ' +
            'failed (message) or not_found. While it is running, call it again.',
        inputSchema: {
            job_id: z.string().min(1),
            wait_seconds: z.number().min(0).max(MAX_WAIT_SECONDS).optional(),
        },
    },
    async ({ job_id: jobId, wait_seconds: waitSeconds }) => {
        const result = await jobs.wait(jobId, waitSeconds ?? MAX_WAIT_SECONDS);

        return reply(result, result.status === 'failed' || result.status === 'not_found');
    },
);

// When the client closes the bridge, no Codex run may continue on the user's plan.
const shutDown = () => {
    stopRunningCodex();
    process.exit(0);
};

// Codex runs in its own session (detached), so a hangup of the terminal does not reach it: the bridge stops it.
process.on('exit', stopRunningCodex);
process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
process.on('SIGHUP', shutDown);
process.stdin.on('end', shutDown);
process.stdin.on('close', shutDown);

await server.connect(new StdioServerTransport());
