# SEO Analyzer plugin

A plugin marketplace for Claude and for OpenAI Codex and ChatGPT. The marketplace `isapp` lists four plugins:

- **SEO Analyzer** (`seo-analyzer`, ours). It connects the SEO Analyzer MCP server (`https://seo.isap.dev/mcp`). The server reads live data of your sites from Google Search Console, Bing Webmaster Tools, Google Analytics 4, Google Ads, Cloudflare, PageSpeed Insights and CrUX, DataForSEO and AI search engines. The plugin also has one skill, `seo-analyzer-evidence`. That skill tells the agent to take site data from the SEO Analyzer tools and to record the data as evidence.
- **SEO-AEO-GEO Ultimate** (`seo-aeo-geo-ultimate`, by [Oegeyilmaz9](https://github.com/oegeyilmaz9)). It has 27 SEO, AEO, GEO and AI-search skills. This repo does not hold a copy of these skills. The marketplace entry points to [the author's repository](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate) at tag `v3.3.1`, and the client downloads the plugin from there.
- **SEO Analyzer Ads** (`ads`, ours). It connects the SEO Analyzer Ads MCP server (`https://seo.isap.dev/mcp/ads`). The server reads and changes the Google Ads accounts that you manage: campaigns, ad groups, keywords, negative keywords, budgets, bids, responsive search ads and assets. The plugin also has one skill, `google-ads-manager`. See [The Ads plugin](#the-ads-plugin).
- **Paid Media** (`paid-media`, by [Digital Department](https://github.com/dgtldept)). It has 9 paid media skills: audits of Google, Meta, Microsoft, LinkedIn and TikTok Ads, wasted spend and account structure. This repo does not hold a copy of these skills. The marketplace entry points to the `skills` folder of [the author's repository](https://github.com/dgtldept/claude-marketing) at tag `v1.9.1` and lists only these 9 skills.

You need an account in [SEO Analyzer](https://seo.isap.dev). After the install, you sign in once with OAuth. The client then gets only the sites that your account can access.

## Install

### Claude Code

In a terminal, run:

```bash
claude plugin marketplace add isap-ou/seo-analyzer-plugin
```

```bash
claude plugin install seo-analyzer@isapp
```

`seo-analyzer` declares `seo-aeo-geo-ultimate` as a dependency, so this one install adds both plugins.

Then run `/mcp` in Claude Code, select `plugin:seo-analyzer:seo-analyzer` and sign in.

### Claude (claude.ai and the Claude apps)

1. Open **Customize > Plugins** and add the marketplace `isap-ou/seo-analyzer-plugin` from GitHub.
2. Install **SEO Analyzer** and **SEO-AEO-GEO Ultimate**.
3. On the **Connectors** tab of SEO Analyzer, connect `seo-analyzer` and sign in.

### Codex

```bash
codex plugin marketplace add isap-ou/seo-analyzer-plugin
```

```bash
codex plugin add seo-analyzer@isapp
```

```bash
codex plugin add seo-aeo-geo-ultimate@isapp
```

Codex has no plugin dependencies, so you add both plugins. Then sign in to the server:

```bash
codex mcp login seo-analyzer
```

### ChatGPT (Business, Enterprise and Edu workspaces)

A workspace admin adds the plugins:

1. Open **Admin > Plugins > Add > Import marketplace**.
2. Enter `https://github.com/isap-ou/seo-analyzer-plugin`.
3. Make **SEO Analyzer** and **SEO-AEO-GEO Ultimate** available to the workspace.

Each member then installs both plugins and signs in to the `seo-analyzer` server.

## Use

Ask in plain words, for example "Audit the SEO of example.com" or "Check how AI search engines mention our brand". The `seo` skill of SEO-AEO-GEO Ultimate selects its 27 skills. The agent loads `seo-analyzer-evidence` on its own when a task needs site data. To be sure, name it: "Use seo-analyzer-evidence and audit the SEO of example.com".

Some tools call paid APIs: `ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords`. The `seo-analyzer-evidence` skill tells the agent to ask you before it calls them.

You can also connect a [Microsoft Clarity MCP server](https://github.com/microsoft/clarity-mcp-server) for each Clarity project. Then the agent gets UX signals of pages, for example dead clicks, rage clicks and scroll depth. Before it uses Clarity data, the skill checks that the Clarity project belongs to the site. The skill keeps session recordings out of the work documents.

The SEO-AEO-GEO Ultimate skills can run Python validators from their plugin folder. Claude Code and Codex can run them when Python 3.11 or later is installed. ChatGPT does not run them, so those checks stay provisional there.

## Updates

The marketplace pins SEO-AEO-GEO Ultimate to one release of the author. A bot moves the pin when the author publishes a new release (see below). Your client gets the new version only when it updates the marketplace:

- **Claude Code**: auto-update is off by default for this marketplace. Turn it on in `/plugin` > **Marketplaces** > `isapp`, or update by hand:

  ```bash
  claude plugin marketplace update isapp
  ```

  ```bash
  claude plugin update seo-aeo-geo-ultimate@isapp
  ```

- **claude.ai**: in **Customize > Plugins**, select **Check for updates** for the marketplace, or turn on **Sync automatically**.
- **Codex**: run `codex plugin marketplace upgrade isapp`.

## Move to a new SEO-AEO-GEO Ultimate version (maintainers)

The workflow [`.github/workflows/bump-upstream.yml`](.github/workflows/bump-upstream.yml) runs every day and on demand (**Actions > Bump seo-aeo-geo-ultimate pin > Run workflow**). It runs [`.github/scripts/bump-upstream.sh`](.github/scripts/bump-upstream.sh), which does these steps:

1. It reads the latest release of the author. When the author has no releases, it reads the highest `vX.Y.Z` tag.
2. It resolves the tag to its commit SHA.
3. It stops with "no change" when both marketplace files already have this pin.
4. It stops with an error when the new tag is lower than the current pin, or when the tagged tree has no `.claude-plugin/plugin.json` with the name `seo-aeo-geo-ultimate`.
5. It sets `ref` and `sha` in `.claude-plugin/marketplace.json` and `ref` in `.agents/plugins/marketplace.json`.

The workflow then commits the change to `main` as "Pin seo-aeo-geo-ultimate to vX.Y.Z". It does not change the version of `seo-analyzer`: Claude Code takes the version of the author's plugin from that plugin's own manifest.

The bot does not read the release notes. After a bot commit, check that `seo-analyzer-evidence` still matches the skills and schemas of the new version. To test the script, run it on a checkout: `.github/scripts/bump-upstream.sh .` (needs `gh` and `jq`).

## The Ads plugin

The Ads server is available only to the accounts that ISAPP turns it on for. Today these are the ISAPP admins. Each change runs first as a Google check and changes nothing. The agent shows you the change and applies it only after your yes. A change can spend money.

In Claude Code, add the marketplace (see [Install](#install)), then run:

```bash
claude plugin install ads@isapp
```

`ads` declares `paid-media` as a dependency, so this one install adds both plugins. Then run `/mcp`, select `plugin:ads:seo-analyzer-ads` and sign in.

In Codex, run `codex plugin add ads@isapp`. The Codex marketplace does not list `paid-media`: its author's repository has no Codex plugin manifest.

## Privacy and terms

- Privacy policy: https://seo.isap.dev/privacy
- Terms of service: https://seo.isap.dev/terms

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). This license covers the files in this repository. SEO-AEO-GEO Ultimate has its own license and notice in [its repository](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate). Paid Media has the MIT license of [its repository](https://github.com/dgtldept/claude-marketing).
