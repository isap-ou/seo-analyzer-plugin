# Spec: SEO Analyzer plugin v1

Status: Superseded by [plugin-v2.md](plugin-v2.md) (2026-11-29). Implemented in v1.0.0.

## Context and goal

Users connected the SEO Analyzer MCP server by hand (`claude mcp add` or `.mcp.json`). They got no SEO skills with it. The owner wants one install step per client that gives the MCP server and the SEO-AEO-GEO Ultimate skills, in Claude and in OpenAI Codex and ChatGPT.

Owner decisions (2026-11-29):

- One plugin with a copy of the upstream skills. Codex and ChatGPT have no plugin dependencies.
- A new public repo, `isap-ou/seo-analyzer-plugin`.
- Apache-2.0.
- A bridge skill in v1.

The plugin `seo-analyzer` installs three things:

- The MCP server `seo-analyzer` at `https://seo.isap.dev/mcp`, with OAuth.
- The 27 skills of `oegeyilmaz9/seo-aeo-geo-ultimate` (Apache-2.0) at tag `v3.3.1` (`c24067b1b91eb4e11320b1bf75b43fe7a03a28d2`), plus their support files.
- One bridge skill. It makes the agent take site evidence from the seo-analyzer tools.

## User stories

- Claude Code: `/plugin install seo-analyzer --marketplace isap-ou/seo-analyzer-plugin` (Claude Code 2.1.275 or later), or `claude plugin marketplace add isap-ou/seo-analyzer-plugin` and `claude plugin install seo-analyzer@isapp`. Then the user signs in with `/mcp`.
- claude.ai: Customize > Plugins > add the GitHub marketplace, install, connect the connector.
- Codex: `codex plugin marketplace add isap-ou/seo-analyzer-plugin`, `codex plugin add seo-analyzer@isapp`, `codex mcp login seo-analyzer`.
- ChatGPT (Business, Enterprise, Edu): a workspace admin opens Admin > Plugins > Add > Import marketplace and enters the repo URL.

## Functional requirements

- FR-1 The repo root has two marketplaces: `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`.
  - Both are named `isapp`.
  - Both list one plugin, `seo-analyzer`, at `./plugins/seo-analyzer`.
- FR-2 The plugin has two manifests:
  - `.claude-plugin/plugin.json` for Claude;
  - `plugin.json` with the agent-plugins.org 1.0.0 schema and `extensions.com.openai.interface` for OpenAI.
  - Both use the name `seo-analyzer`, version `1.0.0` and license `Apache-2.0`.
- FR-3 The plugin has two MCP configs:
  - `.mcp.json` for Claude: `type` `http` and the URL.
  - `mcp.json` for OpenAI: `type` `streamable-http` and the URL.
  - Neither file holds a token or a secret.
  - `mcp.json` has no `auth` block (amended 2026-11-29). The agent-plugins 1.0.0 schema forbids extra keys in a server entry, but the OpenAI docs put `extensions["com.openai"].auth` there. The two sources disagree. We follow the schema and OpenAI's own Notion plugin, which has no `auth` block. ChatGPT and Codex are expected to find OAuth and DCR through the `WWW-Authenticate` header and the discovery documents of the hub. The docs do not confirm this for a plugin without `auth`, so AC-7 checks it.
- FR-4 The plugin root holds the upstream tree at the pinned tag, unchanged.
  - Three upstream paths are left out: `.git`, `.github` and `.claude-plugin`.
  - The plugin root is the upstream `<suite-root>`, so `${CLAUDE_PLUGIN_ROOT}/scripts`, `/docs` and `/manifests` work.
- FR-5 `plugins/seo-analyzer/UPSTREAM.json` records the repo, the tag, the commit SHA and the sync date. The sync date changes only when the commit changes.
- FR-6 `bin/sync-upstream <tag> [--allow-dirty]` does these steps (amended after review, 2026-11-29):
  - accepts only a tag name, resolved through `git/ref/tags/<tag>`. It refuses a branch, a SHA, unknown options and names with characters outside `[A-Za-z0-9._-]` or with `..`;
  - runs only in a git work tree;
  - downloads the archive of the resolved commit with `gh api`;
  - checks that the archive has `manifests/suite.json` and at least one `SKILL.md` before it copies;
  - replaces the copied files and keeps our own files (a fixed list);
  - writes `UPSTREAM.json`. The file is rewritten when the tag or the commit changes.
  - It stops when the plugin folder has uncommitted or ignored files, unless `--allow-dirty` is given.
- FR-7 The bridge skill is `plugins/seo-analyzer/skills/seo-analyzer-evidence/` (`SKILL.md` and `agents/openai.yaml`). It tells the agent to do these things (amended after review, 2026-11-29):
  - load the skill before the first seo-analyzer call, also inside a lane of the `seo` router. The router screens only its 27 skills;
  - use the seo-analyzer tools before it asks for exports;
  - pick the site with `list-sites`;
  - use the tool that maps to each type of evidence (all 38 tools of the hub);
  - ask before a paid call;
  - follow the artifact contract of the consuming skill. Save the raw output under `raw/` with its SHA-256. Fill every required field of an evidence record, with UTC date-times and `null` for an unknown source date. Use `confirmed` only for reproducible first-party measurements and `experimental` for AI-answer samples and modelled metrics. For `seo-performance`, build the normalized 1.0.0 source envelope.
- FR-8 The repo root has `README.md`, `LICENSE` (Apache-2.0) and `NOTICE`. `NOTICE` holds our line and the upstream NOTICE text.

## Acceptance criteria

- AC-1 `claude plugin validate` passes for the plugin folder and for the repo root.
- AC-2 A Claude install in a temporary `CLAUDE_CONFIG_DIR` succeeds. `claude plugin details` shows 28 skills and the MCP server `seo-analyzer`.
- AC-3 `plugin.json` and `mcp.json` are valid against the agent-plugins.org 1.0.0 schemas.
- AC-4 A Codex install in a temporary `CODEX_HOME` succeeds. `codex plugin list` shows the plugin as installed. `codex mcp list` shows the server.
- AC-5 `bin/sync-upstream v3.3.1` on the built tree changes nothing. Before the first commit, the check runs with `--allow-dirty`. A branch, a SHA, a bad name and a copy outside a git work tree are refused before any download. `diff -r` against a fresh upstream archive shows only the left-out paths and our own files.
- AC-6 A secret scan of the repo finds no token, key or Bearer value.
- AC-7 (manual, owner, after the repo is on GitHub) Two checks:
  - Claude Code installs from GitHub, the `/mcp` sign-in to prod works, and one tool call answers.
  - The ChatGPT workspace import shows the plugin, and the OAuth sign-in starts without an `auth` block in `mcp.json` (FR-3). If it does not start, add `extensions["com.openai"].auth` = `{"type": "oauth", "client": {"mode": "dcr"}}` to the server and accept that `mcp.json` then fails the agent-plugins schema.

## Non-goals

- Hub code changes: plugin install steps on the MCP access page, and the `instructions` field of the MCP server.
- A public ChatGPT directory ZIP submission, logos and icons.
- Edits to upstream skill content.
- The Codex `.seo-suite-runtime.json` locator.
- A CI workflow.

## Edge cases

- ChatGPT does not run the upstream Python validators. Those steps of the upstream skills stay provisional there.
- In Codex the skills fall back to "the absolute checkout" for `<suite-root>`. That is the plugin cache folder, and it holds the full tree.
- A user who also has the upstream plugin sees two namespaced copies of each skill.
- The hub OAuth allows the redirects of claude.ai, chatgpt.com and localhost, and issues refresh tokens. The plugin needs no hub change.
- ChatGPT Pro gets read-only MCP.
- The upstream self-checks `scripts/validate_suite.py` and `scripts/validate_claude_plugin.py` fail on the 28th skill and on our manifests. No skill runs them, and the README says so.
