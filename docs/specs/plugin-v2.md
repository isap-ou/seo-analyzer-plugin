# Spec: SEO Analyzer plugin v2 (no copy of the upstream skills)

Status: Implemented (2026-11-29)

Supersedes: [plugin-v1.md](plugin-v1.md)

## Context and goal

v1.0.0 held an unmodified copy of `oegeyilmaz9/seo-aeo-geo-ultimate` v3.3.1 in `plugins/seo-analyzer/`. The owner does not want files of another developer in this repo. The goal stays the same: one place that gives the SEO Analyzer MCP server, our bridge skill and the upstream skills.

The place is the marketplace `isapp`. It lists two plugins: ours and a link to the upstream repo. A test on 2026-11-29 in temporary config folders showed that this works. Claude Code installed both plugins with one command through `dependencies`. Codex installed the upstream plugin from a `url` source.

## Functional requirements

- FR-1 `plugins/seo-analyzer/` holds only our files: `.claude-plugin/plugin.json`, `plugin.json`, `.mcp.json`, `mcp.json` and `skills/seo-analyzer-evidence/`. `UPSTREAM.json` and `bin/sync-upstream` are removed.
- FR-2 `.claude-plugin/marketplace.json` lists two plugins:
  - `seo-analyzer` at `./plugins/seo-analyzer`;
  - `seo-aeo-geo-ultimate` with a `github` source: repo `oegeyilmaz9/seo-aeo-geo-ultimate`, `ref` `v3.3.1`, `sha` `c24067b1b91eb4e11320b1bf75b43fe7a03a28d2`.
  - The upstream entry carries its display fields (description, author, license, homepage). Claude shows only the entry fields before install when the source is not a relative path.
- FR-3 `.agents/plugins/marketplace.json` lists the same two plugins. The upstream entry uses a `url` source: `https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate.git`, `ref` `v3.3.1`.
- FR-4 Our `.claude-plugin/plugin.json` declares `"dependencies": ["seo-aeo-geo-ultimate"]`. The bare name resolves in the same marketplace. It has no version range, because the upstream tags are `v3.3.1` and not `seo-aeo-geo-ultimate--v3.3.1`, so a range cannot resolve. The `sha` of the marketplace entry pins the version.
- FR-5 Both plugin manifests have version `2.0.0`. Their descriptions say that the skills come from the SEO-AEO-GEO Ultimate plugin by its author. The MCP configs do not change (v1 FR-3 holds, including no `auth` block in `mcp.json`).
- FR-6 In the bridge skill, `<suite-root>` is the root folder of the installed SEO-AEO-GEO Ultimate plugin. The agent resolves it as the consuming upstream skill says, not with the `${CLAUDE_PLUGIN_ROOT}` of our plugin. The evidence rules of v1 FR-7 do not change.
- FR-7 `README.md` gives the install steps per client, how a user gets updates, and how the bot moves the upstream pin. `NOTICE` holds our line and a note that the marketplace points to the upstream plugin and does not copy it.
- FR-8 A bot moves the upstream pin (amended 2026-11-29, owner decision "Bot moves pin to releases"). `.github/scripts/bump-upstream.sh` does these steps:
  - reads the latest upstream release (`releases/latest`); without releases, the highest `vX.Y.Z` tag. It refuses a tag of another form;
  - resolves the tag to its commit SHA through the commits endpoint, which dereferences annotated tags;
  - stops with "no change" when both marketplace files already have this `ref` (and `sha` in the Claude file);
  - stops with an error when the new tag is lower than the current pin, or when the tagged tree has no `.claude-plugin/plugin.json` with name `seo-aeo-geo-ultimate`;
  - sets `ref` and `sha` in `.claude-plugin/marketplace.json` and `ref` in `.agents/plugins/marketplace.json` with `jq`, and checks that both files parse.
  - `.github/workflows/bump-upstream.yml` runs the script every day (`schedule`) and on `workflow_dispatch`, with `permissions: contents: write`. On a change it commits to `main` with the `GITHUB_TOKEN` as "Pin seo-aeo-geo-ultimate to vX.Y.Z". No pull request.
  - The bot does not change the version of `seo-analyzer`. Claude Code takes a plugin's version from its own manifest first (https://code.claude.com/docs/en/plugins/loading.md, "How Claude Code computes the version"). The upstream entry is a separate plugin, so its new `version` reaches users without a change to our manifests.

## Acceptance criteria

- AC-1 `claude plugin validate` passes for the repo root and for `plugins/seo-analyzer`.
- AC-2 In a temporary `CLAUDE_CONFIG_DIR`, with the marketplace added from the local checkout, `claude plugin install seo-analyzer@isapp` installs both plugins. The cache holds 1 skill for `seo-analyzer` and 27 skills for `seo-aeo-geo-ultimate`. `claude mcp list` shows `plugin:seo-analyzer:seo-analyzer`.
- AC-3 `plugin.json` and `mcp.json` are valid against the agent-plugins.org 1.0.0 schemas.
- AC-4 In a temporary `CODEX_HOME`, `codex plugin add` succeeds for both plugins. `codex mcp list` shows `seo-analyzer`.
- AC-5 `git ls-files plugins/seo-analyzer` lists only the FR-1 files. The repo has no `bin/` folder.
- AC-6 A secret scan of the repo finds no token, key or Bearer value.
- AC-7 (manual, owner, after merge and push) Two checks:
  - Claude Code installs from GitHub, the `/mcp` sign-in to prod works, and one tool call answers.
  - The ChatGPT workspace import shows both plugins, and the OAuth sign-in starts. If it does not start, apply the v1 AC-7 fallback.
- AC-8 The bump script, run locally against the real upstream:
  - with the current pin, prints "no change" and leaves both files unchanged;
  - on a temporary copy pinned to `v3.3.0`, moves the pin to the latest release with its commit SHA. The result is byte-identical to the hand-written pin, and `claude plugin validate` passes;
  - on a copy pinned above the latest release, stops with an error.
  - The workflow YAML parses. `actionlint` runs when it is available.

## Non-goals

- A rewrite of the git history. The copy stays in commit `96f5dbc` and tag `v1.0.0`.
- Edits to the upstream plugin.
- A logo, an icon and a submission to a plugin directory.
- Hub changes. The hub install steps for Codex need a second `codex plugin add`; the hub session gets a note.

## Edge cases

- claude.ai and ChatGPT may not install a dependency on their own. The README tells the user to install both plugins there.
- A user who removes `seo-aeo-geo-ultimate` keeps `seo-analyzer`. The bridge skill then tells the user to install the upstream plugin.
- Auto-update is off by default for a third-party marketplace in Claude Code (https://code.claude.com/docs/en/plugins/loading.md, "Which marketplaces and plugins auto-update"). A moved pin reaches a Claude Code user only after the user turns auto-update on or updates the marketplace by hand. The README says how.
- A bot commit goes to `main` without review. The bot does not check that `seo-analyzer-evidence` still matches a new upstream version; the maintainer checks it after the commit.
- The author can move or delete the tag `v3.3.1`. Claude Code checks out the `sha`, so the Claude install still works while the commit exists. The Codex entry uses the tag and stops working if the tag goes away.
- A user who also has the upstream plugin from the author's own marketplace sees two copies of each upstream skill.
