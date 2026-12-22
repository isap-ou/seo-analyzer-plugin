/**
 * The seo-analyzer tools that Codex may use in SEO Duo. Codex gets an allowlist (enabled_tools), so a tool that
 * is not on these lists stays hidden from Codex: every panel tool that changes something, the prospect tools and
 * any tool that SEO Analyzer adds later. Source: the MCP tools of the SEO Analyzer hub (app/Mcp/Tools).
 * A tool counts as free and read-only when it has #[IsReadOnly] and its description names no cost.
 * When the hub adds a read tool, add it here and release the plugin.
 */

/** Free tools that only read data. Codex always gets them. */
export const FREE_READ_TOOLS = [
    'list-sites',
    'site-details',
    'ai-crawler-hits',
    'ai-readiness-check',
    'ai-referrals',
    'ai-visibility-report',
    'bing-crawl-issues',
    'bing-inbound-links',
    'bing-index-explorer',
    'bing-keyword-stats',
    'bing-related-keywords',
    'bing-search-performance',
    'bing-sitemaps',
    'bing-url-info',
    'cloudflare-ai-referrals',
    'cloudflare-web-vitals',
    'content-gap',
    'crux-history',
    'get-entry-source',
    'get-page-content',
    'get-page-html',
    'get-prompt',
    'get-sitemap',
    'google-autocomplete',
    'indexing-status',
    'inspect-url',
    'keyword-ideas',
    'list-pages',
    'page-opportunities',
    'page-queries',
    'page-speed-insights',
    'query-changes',
    'search-analytics',
    'search-terms',
    'site-audit',
    'sitemaps-status',
    'top-pages',
];

/** Read tools that call a paid API on each call. Codex gets one only when the user allowed it for the run. */
export const PAID_TOOLS = [
    'ai-visibility-check',
    'llm-mentions',
    'serp-snapshot',
    'related-questions',
    'keyword-difficulty',
    'find-competitors',
    'competitor-keywords',
];
