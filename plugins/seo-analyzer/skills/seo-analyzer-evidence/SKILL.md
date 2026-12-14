---
name: seo-analyzer-evidence
description: Load before the first seo-analyzer MCP tool call, also inside a lane of the seo router. Use when an SEO, AEO, GEO, keyword, AI-visibility or site-audit task needs data about a site and the seo-analyzer tools are connected. Get the site data from the seo-analyzer tools (Search Console, Bing Webmaster Tools, GA4, Google Ads, Cloudflare, PageSpeed and CrUX, DataForSEO, the site connector) before you ask the user for exports, crawls or screenshots. Ask before a paid call, and turn each tool result into the evidence format of the skill that uses it. When a separate Microsoft Clarity MCP server is connected, first check that its project belongs to the site, then take the UX signals of pages from it.
---

# SEO Analyzer evidence

The seo-analyzer MCP server reads live data of the sites that the user can access in SEO Analyzer (https://seo.isap.dev). This skill tells you which tool gives which evidence, and how to turn a tool result into evidence for the skills of the SEO-AEO-GEO Ultimate plugin. That plugin is a separate plugin by Oegeyilmaz9 in the same marketplace.

The `seo` router screens its own 27 skills and does not list this skill. Load this skill yourself when a lane needs site data, and keep its rules for every seo-analyzer call in that lane.

## When to use the tools

1. Before you ask the user for a Search Console, Bing Webmaster Tools, GA4 or Google Ads export, a crawl, page HTML or a sitemap, check if a seo-analyzer tool gives the same data. Ask the user only when no tool gives it.
2. Use only the tools that the client shows. A tool can be off for a site or a tenant, or the site can lack the connection that the tool needs. When a tool is missing or returns an error, record that as a limitation. Do not guess the data.
3. Call `list-sites` first. Use the domain of a site as the `site` input of the other tools. If the user has more than one site and the task does not name one, ask which site.
4. Do not invent tool names or inputs. Read the input schema of each tool in the client.
5. When a tool fails because a connection is missing or broken, read the status with the panel tools `site-details`, `hub-dashboard` or `list-credentials` before you ask the user. These tools only read. The other panel tools change the settings in SEO Analyzer, and `check-integration` stores a new status too. Never call such a tool without the user's yes.

## Evidence map

| Evidence that a skill needs | Tool |
|---|---|
| Google clicks, impressions, CTR, position by query, page, country, device, date or search appearance; brand and non-brand sums with the query dimension | `search-analytics` |
| Top pages by clicks | `top-pages` |
| Queries of one page, with brand and non-brand sums | `page-queries` |
| Queries of one page whose words are not on the page | `content-gap` |
| Quick wins of one page: non-brand queries at position 4 to 20, a low CTR in the top 3, the top query not in the title, H1 or meta description, a missing, short or long title and description | `page-opportunities` |
| Query changes against the period before: improved, declined, new and lost queries, position bands, brand and non-brand totals, clicks per device and country | `query-changes` |
| Index state, canonical, crawl and robots data of one URL in Google | `inspect-url` |
| Index state of many URLs (max 20 a call, or from the sitemap) | `indexing-status` |
| Google sitemap errors and warnings | `sitemaps-status` |
| Bing clicks, impressions and positions by query or page | `bing-search-performance` |
| Bing crawl errors and URLs with crawl issues | `bing-crawl-issues` |
| Bing index state and traffic of URLs under a folder | `bing-index-explorer` |
| Bing details of one URL | `bing-url-info` |
| Bing sitemaps and feeds | `bing-sitemaps` |
| Inbound links (backlinks) that Bing sees | `bing-inbound-links` |
| Core Web Vitals of real users over time | `crux-history` |
| Core Web Vitals of real users from Cloudflare Web Analytics: LCP, INP, CLS, FCP and TTFB for the site, and LCP, INP and CLS by page and device. Also for a small site without CrUX data | `cloudflare-web-vitals` |
| Lighthouse scores, Core Web Vitals and fixes of one URL | `page-speed-insights` |
| Keyword ideas with search volume and bids (Google Ads Keyword Planner) | `keyword-ideas` |
| Real searches that showed the ads of the site, by campaign, ad group and landing page, with clicks, impressions, CTR, cost and conversions (Google Ads Search campaigns) | `search-terms` |
| How people phrase searches (Google autocomplete) | `google-autocomplete` |
| Relative demand in Bing | `bing-keyword-stats`, `bing-related-keywords` |
| "People Also Ask" questions and related searches | `related-questions` |
| Keyword difficulty, intent, volume, CPC | `keyword-difficulty` |
| Who ranks now, SERP features, Google AI Overview citations | `serp-snapshot` |
| Organic competitors | `find-competitors` |
| Keywords of competitors (gap, shared, all) | `competitor-keywords` |
| Brand mentions and citations in AI answers now (a live check) | `ai-visibility-check` |
| AI visibility trends from stored weekly runs, share of voice against competitors (all engines and each engine), the leaderboard of recommended companies, the period before | `ai-visibility-report` |
| Real ChatGPT and AI Overview answers that mention the site or brand | `llm-mentions` |
| Visits from AI assistants (GA4) | `ai-referrals` |
| Visits from AI assistants by AI host and landing page, with a weekly series, also for a site without GA4 (Cloudflare Web Analytics) | `cloudflare-ai-referrals` |
| AI bot requests to the site (Cloudflare) | `ai-crawler-hits` |
| robots.txt, bot access, llms.txt, Markdown, JSON-LD readiness for AI search | `ai-readiness-check` |
| On-page SEO audit of the sitemap pages: canonical, title and description, H1, snippet text, alt text, html lang, hreflang, Open Graph and Twitter tags, WebSite and BreadcrumbList JSON-LD, internal links | `site-audit` |
| HTML and the SEO view of one page (title, meta, canonical, hreflang, headings, links, images, JSON-LD, html lang, Open Graph, Twitter, googlebot meta, tag counts) | `get-page-html` |
| Content blocks and SEO fields of one page | `get-page-content` |
| Pages of the project in any status | `list-pages` |
| The sitemap URLs that crawlers get | `get-sitemap` |
| Source of one Statamic entry | `get-entry-source` |
| A copywriting or analysis prompt of the project | `get-prompt` |
| UX signals of pages: dead clicks, rage clicks, quickbacks, excessive scroll, scroll depth, engagement time, JavaScript errors, sessions by channel | `query-analytics-dashboard` of a Clarity server (see "Microsoft Clarity") |
| Examples of sessions on one page or with one issue | `list-session-recordings` of a Clarity server (see "Microsoft Clarity") |

Two pairs of tools give similar data from different sources:

- Use `crux-history` when the site has CrUX data. Else use `cloudflare-web-vitals`.
- `ai-referrals` counts GA4 sessions. `cloudflare-ai-referrals` counts Cloudflare visits. Do not compare or add the counts of the two tools.

## Brand and non-brand queries

`search-analytics` (with the `query` dimension) and `page-queries` mark each query row with `brand` and give the brand and non-brand sums. Their `brand` input keeps all rows (`all`, the default), only the brand rows (`brand`) or only the other rows (`non_brand`). `page-opportunities` and `query-changes` split the queries the same way.

- Use `non_brand` for SEO opportunity and content work. Brand queries rank well without SEO work and hide the real position of a page.
- The brand terms are the brand names and domains of the project from the site connector, else the first label of the site domain. The output names the terms and their source. If the terms are wrong or too short, record that as a limitation.
- The filter runs after the fetch, so the row limit counts the brand and the non-brand rows. Raise the limit when you need many non-brand rows.

## Microsoft Clarity

Microsoft Clarity is a separate MCP server, not a seo-analyzer tool. The user can connect one Clarity server for each Clarity project. The user picks the server name, so do not rely on it. A Clarity server has the tools `query-analytics-dashboard` and `list-session-recordings`.

### Check the site first

Do this check before you use any Clarity data for a site:

1. If the client has no Clarity server, record the limitation "Microsoft Clarity is not connected" and continue without it. Tell the user about Clarity only when the task needs behavior data of visitors.
2. For each Clarity server, call `query-analytics-dashboard` once with the question "Top 3 pages by sessions for the last 30 days".
3. A server belongs to the site when the host of a returned URL equals the domain of the site from `list-sites`. Ignore a `www.` prefix on both sides. Another subdomain is another host.
4. If no server matches, record the limitation "No Clarity project with data for <site>". Do the same when every server returns no rows or an error. Then use no Clarity data for this site.
5. Never use the data of a server whose URLs have another host. If two servers match, ask the user which one to use.
6. Keep the match for the rest of the task. Do not repeat the check.

### Ask the dashboard

- Ask about one metric in one question.
- Give the full page URL and an explicit period, for example "Dead clicks on https://example.com/pricing for the last 7 days".
- The tool turns the question into a query and returns that query as the field `query`. Read it. When it has another metric, period or URL than your question, record that as a limitation.
- When a call returns an error, record it as a limitation. Do not guess the data.

## Calls that cost money

`ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords` call paid APIs for each call. Most of these tool descriptions give the price. Treat each call as a cost-bearing action: tell the user what you want to call, why, and the estimated cost, and wait for a yes. Prefer the free tools when they give the same evidence. For AI visibility trends, use `ai-visibility-report` before a new `ai-visibility-check`.

## How to turn a tool result into evidence

`<suite-root>` is the root folder of the installed SEO-AEO-GEO Ultimate plugin, the folder that holds its `skills/`, `scripts/`, `docs/` and `manifests/`. Resolve it as the `SKILL.md` of the consuming skill says. It is not the folder of this plugin, so do not use the `${CLAUDE_PLUGIN_ROOT}` of this skill for it. If the SEO-AEO-GEO Ultimate plugin is not installed, tell the user to install `seo-aeo-geo-ultimate` from the same marketplace. Each SEO-AEO-GEO Ultimate skill owns the format of its artifact. Read the `SKILL.md` and the schema of the skill that uses the data, and follow them. This section only maps a tool result onto those formats. In every case, first save the tool output unchanged in the work bundle under `raw/`, for example `raw/seo-analyzer/search-analytics-2026-11-01_2026-11-28.json`, and compute its SHA-256 (`shasum -a 256 <file>`).

### Evidence records

Use this for Research Packs, SEO Findings and the other artifacts that hold evidence records (`<suite-root>/manifests/artifact-schemas/evidence-record.schema.json`). Fill every required field:

| Field | Value for a seo-analyzer tool result |
|---|---|
| `claim_id` | A new kebab-case ID, 3 to 64 characters, unique in the artifact. |
| `claim` | The one fact that the data supports, no stronger than the data. |
| `target_id` | When the artifact has scope targets (SEO Findings 1.1.0), the ID of the target that the data is about. Then `locale` and `source_url` must equal the values of that target. Follow the target rules of the skill. |
| `classification` | See "Classification" below. |
| `source_kind` | `direct_observation`. |
| `engine`, `surface` | The data source, for example `Google Search Console` and `Google Search web results`. |
| `locale` | The locale of the data as `xx-YY`, for example `nl-BE`, or `not_applicable` when the data has no locale. |
| `source_title` | The tool and the subject, for example `Google Search Console search analytics of example.com (SEO Analyzer)`. |
| `source_url` | The `https://` URL that the data is about: the page URL for a page tool, else the target URL. |
| `source_published_or_updated_at` | `null`, unless the tool output gives a timestamp for the data. Do not infer it from the date window. |
| `accessed_at` | The UTC time of the call with `Z`, for example `2026-11-29T14:05:00Z`. |
| `raw_evidence_ref` | The `raw/` path of the saved tool output. |
| `raw_evidence_sha256` | The SHA-256 of that file. |
| `observation_method` | The tool name and its inputs, for example `seo-analyzer MCP tool search-analytics, site example.com, dimensions query,page, 2026-11-01..2026-11-28`. |
| `limitations` | An array of strings, one limit of the data in each. Examples from the tools: Bing query data is weekly; CrUX updates each Monday; Google autocomplete is an unofficial endpoint; ChatGPT data of `llm-mentions` is for the United States in English only; one `ai-visibility-check` is a small sample of runs; `query-changes` and `page-opportunities` read a maximum number of query rows (see their `notes`); the brand split depends on the brand terms of the output; `search-terms` leaves out searches with few users; `search-terms` leaves out Performance Max campaigns; `search-terms` reads at most 10 000 rows (see `truncated`); `search-terms` drops the rows with a landing page on another site (see `other_site_rows`) and keeps the rows without a landing page (see `rows_without_landing_page`); Cloudflare samples the data of `cloudflare-ai-referrals` and `cloudflare-web-vitals`; these two tools count only the pages with the Web Analytics beacon; INP of `cloudflare-web-vitals` has fewer samples than LCP and CLS. |

For a Clarity dashboard result, use these values:

- `engine` is `Microsoft Clarity`, and `surface` is `Clarity dashboard`.
- `source_title` is `Microsoft Clarity dashboard of <site>`.
- `observation_method` holds the Clarity server name, the tool, your question and the returned `query` text.

A direct observation expires as current evidence after 14 days (`<suite-root>/skills/ai-search-research/references/evidence-policy.md`). Call the tool again for a current claim.

### Classification

- `confirmed`: first-party measurements that a new call gives again for the same inputs. These are the Search Console tools, the Bing Webmaster Tools crawl, index, URL, sitemap, link and search performance tools, `ai-referrals`, `ai-crawler-hits`, `crux-history`, `cloudflare-ai-referrals`, `cloudflare-web-vitals`, `search-terms`, and the site connector tools (`get-page-html`, `get-page-content`, `list-pages`, `get-sitemap`, `site-audit`, `ai-readiness-check`, `content-gap`), `page-opportunities` and `query-changes`, and the Clarity dashboard results. The opportunity labels of `page-opportunities` and the issues that `site-audit` marks as `heuristic` are rules of thumb: record the measured numbers as the claim, and the label as a suggestion. Cloudflare Web Analytics samples the data of real users. This data stays `confirmed`. Record the sampling as a limitation.
- `experimental`: samples and modelled numbers. These are AI answers (`ai-visibility-check`, `ai-visibility-report`, `llm-mentions`, the AI Overview part of `serp-snapshot`), one SERP snapshot, keyword volumes, difficulty, competitor and traffic estimates (`keyword-ideas`, `keyword-difficulty`, `find-competitors`, `competitor-keywords`, `bing-keyword-stats`, `bing-related-keywords`), `google-autocomplete`, `related-questions`, and the Lighthouse lab scores of `page-speed-insights`. Give the method, the date and the limits, and do not make them a mandatory gate.

### SEO Performance runs

`seo-performance` does not take a raw tool output. It needs the normalized source envelope, version `1.0.0`, with exactly the keys that `<suite-root>/docs/DATA-IMPORT-ADAPTERS.md` lists. Build that envelope from the tool output:

1. Keep the raw tool output under `raw/` as the provider export.
2. Write the envelope as a separate JSON file under `raw/`. Copy the rows of the tool output without changing them. Set a field to `null` when the tool did not measure it. Set `export_method` to the tool name and its inputs.
3. Use the envelope as `raw_source_ref` and its SHA-256 as `raw_source_sha256`. Run the validator of the skill.

A tool result replaces a user CSV export. Skip `scripts/import_seo_exports.py` for it, but still build the envelope that the skill needs.

## Boundaries

- The tools read data. They do not change the site. A change to the site goes through the owner of the site.
- Do not present search or AI-answer data as a guarantee of rankings, citations or traffic.
- Keep personal data out of the work documents. The tools return aggregated data. Do not add user-level data from other sources.
- Clarity session recordings hold data of single visitors, for example the texts of their clicks. They are not evidence records. Do not save them under `raw/` or put them in work documents. Give recording links and timelines to the user only in the chat.
