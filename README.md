# SEO Analyzer plugin

One plugin for Claude and for OpenAI Codex and ChatGPT. It installs two things:

- **The SEO Analyzer MCP server** (`https://seo.isap.dev/mcp`). The server reads live data of your sites from Google Search Console, Bing Webmaster Tools, Google Analytics 4, Cloudflare, PageSpeed Insights and CrUX, DataForSEO and AI search engines.
- **The SEO skills.** The plugin contains the 27 skills of [SEO-AEO-GEO Ultimate](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate) and one own skill, `seo-analyzer-evidence`. That skill tells the agent to take site data from the SEO Analyzer tools and to record the data as evidence.

You need an account in [SEO Analyzer](https://seo.isap.dev). After the install, you sign in once with OAuth. The client then gets only the sites that your account can access.

## Install

### Claude Code

In Claude Code, run:

```
/plugin install seo-analyzer --marketplace isap-ou/seo-analyzer-plugin
```

Or, in a terminal:

```bash
claude plugin marketplace add isap-ou/seo-analyzer-plugin
```

```bash
claude plugin install seo-analyzer@isapp
```

Then run `/mcp` in Claude Code, select `plugin:seo-analyzer:seo-analyzer` and sign in.

### Claude (claude.ai and the Claude apps)

1. Open **Customize > Plugins** and add the marketplace `isap-ou/seo-analyzer-plugin` from GitHub.
2. Install **SEO Analyzer**.
3. On the **Connectors** tab of the plugin, connect `seo-analyzer` and sign in.

### Codex

```bash
codex plugin marketplace add isap-ou/seo-analyzer-plugin
```

```bash
codex plugin add seo-analyzer@isapp
```

Then sign in to the server:

```bash
codex mcp login seo-analyzer
```

### ChatGPT (Business, Enterprise and Edu workspaces)

A workspace admin adds the plugin:

1. Open **Admin > Plugins > Add > Import marketplace**.
2. Enter `https://github.com/isap-ou/seo-analyzer-plugin`.
3. Make **SEO Analyzer** available to the workspace.

Each member then installs the plugin and signs in to the `seo-analyzer` server.

## Use

Ask in plain words, for example "Audit the SEO of example.com" or "Check how AI search engines mention our brand". The `seo` skill selects the 27 upstream skills. The agent loads `seo-analyzer-evidence` on its own when a task needs site data. To be sure, name it: "Use seo-analyzer-evidence and audit the SEO of example.com".

Some tools call paid APIs: `ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords`. The `seo-analyzer-evidence` skill tells the agent to ask you before it calls them.

The upstream skills can run Python validators from the plugin folder. Claude Code and Codex can run them when Python 3.11 or later is installed. ChatGPT does not run them, so those checks stay provisional there.

## Update the upstream skills (maintainers)

The skill suite is a copy of one upstream tag. The tag and the commit are in [`plugins/seo-analyzer/UPSTREAM.json`](plugins/seo-analyzer/UPSTREAM.json). To move to a new tag:

```bash
bin/sync-upstream <tag>
```

The script needs `git`, `gh` (signed in), `tar`, `rsync` and `jq`. It takes only a tag of the upstream repo, keeps our own files, and runs only in a git clone of this repo. It stops when the plugin folder has uncommitted or ignored files, because the copy step removes them. After a sync, raise `version` in both plugin manifests.

The upstream self-checks `scripts/validate_suite.py` and `scripts/validate_claude_plugin.py` report errors in this plugin by design: they expect exactly the 27 upstream skills and the upstream manifest. No skill runs them, so the errors have no effect on use.

## Privacy and terms

- Privacy policy: https://seo.isap.dev/privacy
- Terms of service: https://seo.isap.dev/terms

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). The upstream suite in `plugins/seo-analyzer/` keeps its own [LICENSE](plugins/seo-analyzer/LICENSE) and [NOTICE](plugins/seo-analyzer/NOTICE).
