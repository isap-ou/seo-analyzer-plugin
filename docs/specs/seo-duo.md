# Spec: SEO Duo, an optional plugin for Claude and Codex

Status: Implemented (approved 2026-12-17, amended 2026-12-17 and 2026-12-22 after the reviews)

## Context and goal

Some users have Claude and also a ChatGPT plan with Codex. For them, SEO Duo gives a second, independent opinion. Claude and Codex do the same task independently and at the same time. Each model gets its own data from SEO Analyzer, so a gap in the data collection of one model does not become a gap in the work of the other. Then each model critiques the other, at most two rounds, and Claude gives one final answer. SEO Duo covers SEO, AEO and GEO analysis and content.

SEO Duo is optional. A user without Codex keeps the plugins as they are.

SEO Duo extends `docs/specs/plugin-v2.md` FR-2: SEO Duo adds two entries to the Claude marketplace (`seo-duo` and `humanizer`). The Codex marketplace does not change.

A prototype from ChatGPT used a Python bridge. It was not used. The facts below were checked on 2026-12-17 with Codex CLI 0.178.0:

- `codex mcp-server` is removed (https://learn.chatgpt.com/docs/mcp-server). Its replacement `app-server` is not an MCP server and is experimental.
- `codex exec --json` prints a `thread.started` event with `thread_id`. `-o <file>` writes the last message. `codex exec resume <id>` continues the thread; it has no `--sandbox` flag, so `-c sandbox_mode="read-only"` sets the sandbox. It accepts `--last` and `--dangerously-bypass-approvals-and-sandbox`, so a thread id must never be read as a flag.
- With the user's Codex config, `codex exec` starts the turn before a remote MCP server of a plugin is ready: `MCP server unavailable server_name="seo-analyzer" reason="startup still pending; omitted from this turn"`. Codex then used another connector. The sandbox does not limit MCP servers and apps: Codex saw about 200 tools of other servers and apps, and the SEO Analyzer tools that change settings.
- `--ignore-user-config` with a server that the bridge declares (`mcp_servers.seo-analyzer.url`, `required=true`, `startup_timeout_sec`, `enabled_tools`) works: Codex waits for the server, uses the OAuth sign-in of `codex mcp login seo-analyzer` and the ChatGPT sign-in, and sees only the enabled tools. `--ignore-rules`, `--strict-config` and `--` before the thread id work for `exec` and `exec resume`. Without the SEO Analyzer sign-in, Codex exits with `authentication required` and `required MCP servers failed to initialize`.
- Claude Desktop has its own Node.js for `.mcpb` extensions, and the dependencies go inside the file (https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop, https://github.com/modelcontextprotocol/mcpb). An optional `user_config` field without a value and without a `default` stays an unfilled `${user_config.<key>}` placeholder (`@anthropic-ai/mcpb` `dist/shared/config.js`).

## Decisions (owner, 2026-12-17)

- A separate plugin `seo-duo`, for Claude only. A local server that needs the Codex CLI must not reach users of `seo-analyzer` who have no Codex, and must not reach Codex and ChatGPT.
- The bridge is written in Node and bundled into one file. No Python, no npm package.
- Paid tools: one question at the start of each run. The answer holds for both models. No cost report.
- Content: independent briefs, then one draft with critique, then Humanizer, then a fact check.
- Humanizer by blader is linked, not copied (owner decision of 2026-11-29 for the skills of other authors).
- After the review: Codex runs isolated from the user's Codex config, with a fixed allowlist of SEO Analyzer tools in the bridge. A new read tool of the hub reaches Codex only with a plugin release.
- Round 0 and the content briefs run at the same time: Claude starts Codex first and reads its work only after its own is written.

## Functional requirements

- FR-1 `plugins/seo-duo/.claude-plugin/plugin.json`: name `seo-duo`, version `1.0.0`, `dependencies: ["seo-analyzer", "humanizer"]`. `.mcp.json`: the stdio server `seo-duo`, `node ${CLAUDE_PLUGIN_ROOT}/bridge/dist/server.mjs`.
- FR-2 `.claude-plugin/marketplace.json` lists `seo-duo` (`./plugins/seo-duo`) and `humanizer` (github `blader/humanizer`, `ref` `v5.0.0`, `sha` `a7d8ee075f06e624024beac0d4485b179a5e16ab`). `.agents/plugins/marketplace.json` does not change.
- FR-3 The bridge has three tools:
  - `codex_start(task, instructions?, paid_tools)` starts a new Codex thread and returns a `job_id`. The prompt is a fixed block of rules, then the instructions, then the task.
  - `codex_continue(thread_id, prompt, paid_tools)` sends the next round to the same thread and returns a `job_id`. The prompt goes without the fixed rules.
  - `codex_result(job_id, wait_seconds ≤ 50)` waits up to `wait_seconds` and returns `running`, `completed` (`report`, `thread_id`), `failed` (`message`) or `not_found`.
  - `paid_tools` holds only names of the seven paid tools (FR-4). `thread_id` must be a UUID. A bad input, `busy`, `failed` and `not_found` come back with `isError: true`. `busy` gives the `job_id` of the running job.
- FR-4 The bridge runs `codex exec` or `codex exec resume -- <thread_id>` with `--ignore-user-config`, `--ignore-rules`, `--strict-config`, `--json`, `--skip-git-repo-check`, `--disable` for `shell_tool`, `apps`, `image_generation`, `goals` and `hooks`, `-o <tmp file>`, and with `-c`: `sandbox_mode="read-only"`, `approval_policy="never"`, `web_search="disabled"`, `cli_auth_credentials_store="file"`, `mcp_servers.seo-analyzer.url="https://seo.isap.dev/mcp"`, `mcp_servers.seo-analyzer.required=true`, `mcp_servers.seo-analyzer.startup_timeout_sec=30` and `mcp_servers.seo-analyzer.enabled_tools`. A new thread also gets `--sandbox read-only`. The prompt goes through stdin. Codex runs in a new temporary folder.
  - `enabled_tools` is the list `FREE_READ_TOOLS` of `bridge/src/tools.mjs` (the 36 SEO tools of the hub with `#[IsReadOnly]` and no cost, plus `site-details`) and the `paid_tools` of the run. The paid tools are `ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords`. The panel tools that change something and the prospect tools are never enabled.
- FR-5 Protection:
  - Before each run, `codex login status` must say "Logged in using ChatGPT". Else the bridge refuses, with the exit code and the end of the output of Codex. The check uses `cli_auth_credentials_store="file"`, as the run does, because the run ignores the user's config.
  - The bridge removes `OPENAI_API_KEY`, `CODEX_API_KEY`, `OPENAI_BASE_URL` and `CODEX_ACCESS_TOKEN` from the environment of Codex. It also removes `FORCE_COLOR`, `CLICOLOR_FORCE` and `RUST_LOG`, because the bridge reads the log output of Codex. The folder of `codex` comes first in `PATH`, so that an npm install of Codex finds its `node`.
  - One job runs at a time; a second start returns `busy`. The bridge keeps at most 8 jobs in memory.
  - Codex runs in its own process group. After 15 minutes the bridge sends SIGTERM to the group, and SIGKILL 5 seconds later. When Codex exits but a process of its group still holds the output, the run ends 2 seconds later and the group is killed; the time limit does not apply after the exit. When the bridge exits (stdin closes, SIGINT, SIGTERM or SIGHUP), it kills every running Codex and removes its temporary folder.
  - A run that exits with 0 and has a report is completed, whatever Codex wrote to stderr.
  - When Codex reports `authentication required` or `Auth required` for seo-analyzer, the job fails with the instruction to run `codex mcp login seo-analyzer`. When the required server fails for another reason, or Codex exits with an error, the message holds the last 1000 characters of the stderr of Codex and of the message of its last `error` or `turn.failed` event. With `--json`, Codex writes these events (for example a usage limit) to stdout.
  - A new run without a `thread.started` event fails, because the next round could not continue it.
  - The path of `codex` is `SEO_DUO_CODEX_BIN` (absolute), else `~/.local/bin/codex`, `/opt/homebrew/bin/codex`, `/usr/local/bin/codex`, else the absolute folders of `PATH`. An empty value and an unfilled `${…}` placeholder count as not set.
  - The bridge writes nothing to disk except the temporary `-o` file, which it removes.
- FR-6 `plugins/seo-duo/mcpb/manifest.json` (manifest 0.3): server type `node`, entry `server/server.mjs`, optional `user_config` `codex_path` (type `file`, `default` `""`) passed as `SEO_DUO_CODEX_BIN`, platform `darwin`. `npm run pack` in `bridge/` builds `dist/` and then `seo-duo-<version>.mcpb` with the manifest, the server, `THIRD_PARTY_LICENSES.txt`, `LICENSE` and `NOTICE`. It stops when the versions of the manifest, `bridge/package.json` and `.claude-plugin/plugin.json` differ.
- FR-7 The skill `seo-duo`:
  - checks the tools, loads `seo-analyzer-evidence`, calls `list-sites`;
  - asks one question about the paid tools and sends the allowed ones as `paid_tools`; the question offers only the paid tools that Claude sees in its own seo-analyzer tool list (the hub hides a paid tool when its feature is off, for example `llm-mentions`), and it is skipped when Claude sees none of them; no more cost questions and no cost report in the run; no prospect tools and no tool that changes something;
  - analysis: round 0 starts Codex first with only the task; Claude does its own analysis while Codex works and calls `codex_result` only after its own conclusion is written; round 1 is the critique; round 2 only for open disagreements;
  - content: independent briefs at the same time (same rule), critique (at most 2 rounds), one brief, a draft by Claude, a check by Codex (at most 2 rounds), the `humanizer` skill, a fact check against the draft;
  - final answer: only claims with evidence; dropped claims go out; open disagreements show both positions; a missing Codex round is said clearly.
- FR-8 `README.md` has the section "Optional: SEO Duo (Claude + Codex)": requirements, paid tools, install in Claude Code and Claude Desktop (with the dependencies and the duplicate-tools note), use, updates (also the Humanizer pin by hand and the tool list), licenses. `npm run build` writes `dist/server.mjs` and `dist/THIRD_PARTY_LICENSES.txt`, and stops when a bundled package has no license file. `NOTICE` names Humanizer and the bundle licenses. `.github/workflows/seo-duo-bridge.yml` runs the tests, checks that both `dist/` files are committed and are the build of `src/`, and validates the manifest.

## Acceptance criteria

- AC-1 `claude plugin validate` passes for the repo root and for `plugins/seo-duo`.
- AC-2 In a temporary `CLAUDE_CONFIG_DIR`, with the marketplace added from the local checkout, `claude plugin install seo-duo@isapp` installs `seo-duo`, `seo-analyzer`, `seo-aeo-geo-ultimate` and `humanizer`. `claude mcp list` shows `plugin:seo-duo:seo-duo` as connected.
- AC-3 `npm test` in `plugins/seo-duo/bridge` passes with a fake `codex` program.
- AC-4 `mcpb validate` passes and `npm run pack` gives the `.mcpb` file with five files.
- AC-5 (manual) Through the built bridge with the real Codex: Codex calls `list-sites`; a paid tool outside `paid_tools` and a tool that changes something are not available; `codex_continue` keeps the context of the thread. Then a SEO Duo run in Claude Code on a test site follows FR-7.
- AC-6 (manual) In Claude Desktop Chat, with the `.mcpb` installed, the `codex_*` tools show next to SEO Analyzer and a run passes.

## Non-goals

- Changes to the hub `seo.isap.dev`.
- An npm package.
- A bot that moves the Humanizer pin. The pin moves by hand.
- Windows and Linux for the `.mcpb`.
- Codex or ChatGPT as the leading client.
- A bridge check that stops Claude from reading the round-0 work of Codex early. The skill rule is the guard.

## Risks

- R-1 The time limit of an MCP tool call in Claude Desktop is not known. The jobs and `wait_seconds ≤ 50` keep each call short.
- R-2 When the plugin is also installed in Claude Desktop, its stdio server can start next to the `.mcpb`, with two sets of `codex_*` tools. The README says to keep the extension. AC-6 checks this.
- R-3 The format of the `codex exec --json` events and the flags of Codex can change between Codex versions. The bridge reads only `thread.started`, `error` and `turn.failed`; the tests use a fake output; a live run checks each new Codex version.
- R-4 The tool list in the bridge can fall behind the hub. A new read tool needs a plugin release.
- R-5 Codex keeps its own internal tools (for example sub-agents, a JavaScript runner and `apply_patch`). The read-only sandbox stops them from writing.
- R-6 Both models read SEO Analyzer at the same time with one account. The live run checks the limits of Google.
- R-7 `--ignore-user-config` does not stop Codex from loading the personal `AGENTS.md` of the user. We found no Codex setting that stops it. The fixed rules tell Codex to ignore those rules.
