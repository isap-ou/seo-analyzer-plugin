# Spec: Microsoft Clarity evidence in seo-analyzer-evidence (v2.2.0)

Status: Implemented (2026-12-02)

## Context and goal

On 2026-12-02 the owner chose option 2: the hub gets no Clarity code. The skill `seo-analyzer-evidence` uses the Microsoft Clarity MCP server that the user connects next to SEO Analyzer. The owner's condition: the agent first checks that the site has its own Clarity project.

Verified facts (2026-12-02):
- The Clarity MCP server (`microsoft/clarity-mcp-server`) in token mode serves one Clarity project. The user picks the server name. On this machine there are three: `Microsoft Clarity` (isapp.be), `clarity-advokat` and `clarity-appin` (`~/.claude.json`).
- `query-analytics-dashboard` returns `{query, data[], dataErrorType}`. `query` is the interpreted query text. Page rows hold full URLs (`https://isapp.be/...`). A 30-day period works.
- `list-session-recordings` returns sessions of single visitors: a player link, a timeline with page URLs and the texts of clicks.

## Functional requirements

- FR-1 `SKILL.md` gets a section "Microsoft Clarity". Clarity is a separate MCP server, not a seo-analyzer tool. The agent finds a Clarity server by its tools `query-analytics-dashboard` and `list-session-recordings`, not by the server name.
- FR-2 Site check before any Clarity data:
  - a. No Clarity server in the client: record the limitation "Microsoft Clarity is not connected" and continue without it. Tell the user about Clarity only when the task needs behavior data.
  - b. For each Clarity server, call `query-analytics-dashboard` once with "Top 3 pages by sessions for the last 30 days".
  - c. A server belongs to the site when the host of a returned URL equals the domain of the site from `list-sites`. A `www.` prefix does not count on either side. Another subdomain is another host.
  - d. No server matches, or every server returns no rows or an error: record the limitation "No Clarity project with data for <site>". Use no Clarity data for this site.
  - e. Never use the data of a server whose URLs have another host. If two servers match, ask the user which one to use.
  - f. Keep the match for the rest of the task. Do not repeat the check.
- FR-3 The evidence map gets two rows:
  - UX signals of pages: dead clicks, rage clicks, quickbacks, excessive scroll, scroll depth, engagement time, JavaScript errors, sessions by channel → `query-analytics-dashboard` (Clarity);
  - examples of sessions on one page or with one issue → `list-session-recordings` (Clarity).
  - Use rule: one metric in one question, the full page URL and an explicit period.
- FR-4 Evidence records of Clarity: `engine` `Microsoft Clarity`, `surface` `Clarity dashboard`, `source_title` "Microsoft Clarity dashboard of <site>". `observation_method` holds the server name, the tool, the asked question and the returned `query` text. When the returned `query` has another metric, period or URL than the question, record that as a limitation.
- FR-5 Classification: the Clarity dashboard aggregates are `confirmed`. Session recordings are not evidence records.
- FR-6 Boundaries: session recordings hold data of single visitors. Only aggregates go into work documents and `raw/`. Give recording links and timelines to the user only in chat (owner decision 2026-12-02).
- FR-7 The frontmatter `description` names Microsoft Clarity as an optional separate server that the skill checks for each site. It stays under 1024 characters.
- FR-8 Both manifests (`plugins/seo-analyzer/.claude-plugin/plugin.json`, `plugins/seo-analyzer/plugin.json`) get version `2.2.0`.
- FR-9 `README.md`, section "Use", gets one paragraph: the user can connect a Microsoft Clarity MCP server for a site (link to `microsoft/clarity-mcp-server`). The skill uses it only after the site check.

## Acceptance criteria

- AC-1 `SKILL.md` holds FR-1 to FR-7 (read the diff).
- AC-2 Dry run of the FR-2 check for isapp.be on this machine: `Microsoft Clarity` matches; `clarity-advokat` and `clarity-appin` do not match (tool outputs in the report).
- AC-3 `jq . <file>` passes for both manifests, and both show `2.2.0`.
- AC-4 The frontmatter parses as YAML, and `description` is shorter than 1024 characters.
- AC-5 The new text is in Simplified Technical English: one idea per sentence, active voice, under about 20 words.

## Non-goals

- No code in the hub `seo.isap.dev`. No Clarity Data Export API.
- No Clarity AI Visibility tools (they need OAuth mode).
- No change to the marketplace files, the upstream pin or `agents/openai.yaml`.
- No tag and no GitHub release. The owner asks for them separately.

## Edge cases

- The site has traffic but none in the last 30 days: no match, limitation per FR-2d.
- A Clarity server in OAuth mode has more tools. The skill relies only on the two tool names.
- A Clarity call fails with an error: record it as a limitation. Do not guess the data.

## Open questions

None.
