# SEO Analyzer plugins

The marketplace `isapp` of ISAPP. It adds the SEO Analyzer tools and skills to Claude, Codex and ChatGPT.

- [What you can install](#what-you-can-install)
- [Before you start](#before-you-start)
- [Install in Claude Code](#install-in-claude-code) (terminal, and the **Code** tab of the Claude apps)
- [Install in the Claude chat](#install-in-the-claude-chat) (claude.ai, and the chat of the Claude apps)
- [Install in Codex](#install-in-codex)
- [Install in ChatGPT](#install-in-chatgpt)
- [Optional: SEO Duo (Claude + Codex)](#optional-seo-duo-claude--codex)
- [Use](#use)
- [Update](#update)
- [Problems](#problems)
- [For maintainers](#for-maintainers)

## What you can install

You install one of two plugins. Each brings a second plugin with it. Users who have Claude and Codex can add the optional plugin **SEO Duo** (see [Optional: SEO Duo](#optional-seo-duo-claude--codex)).

| Plugin | For | Brings with it | MCP server |
|---|---|---|---|
| **SEO Analyzer** (`seo-analyzer`) | Everyone with an SEO Analyzer account. SEO, AEO and GEO work on your sites. | **SEO-AEO-GEO Ultimate** (`seo-aeo-geo-ultimate`) | `https://seo.isap.dev/mcp` |
| **SEO Analyzer Ads** (`ads`) | ISAPP admins only. Read and change the Google Ads accounts that you manage. | **Paid Media** (`paid-media`) | `https://seo.isap.dev/mcp/ads` |

What each plugin holds:

- **SEO Analyzer** (ours): the SEO Analyzer MCP server and the skill `seo-analyzer-evidence`. The server reads live data of your sites from Google Search Console, Bing Webmaster Tools, Google Analytics 4, Google Ads, Cloudflare, PageSpeed Insights and CrUX, DataForSEO and AI search engines. The skill tells the agent to take site data from these tools and to record the data as evidence.
- **SEO-AEO-GEO Ultimate** (by [Oegeyilmaz9](https://github.com/oegeyilmaz9)): 27 SEO, AEO, GEO and AI-search skills. The client downloads them from [the author's repository](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate), tag `v3.3.1`. This repo holds no copy.
- **SEO Analyzer Ads** (ours): the SEO Analyzer Ads MCP server and the skill `google-ads-manager`. The server reads and changes campaigns, ad groups, keywords, negative keywords, budgets, bids, responsive search ads and assets.
- **Paid Media** (by [Digital Department](https://github.com/dgtldept)): 9 paid media skills, for example audits of Google, Meta, Microsoft, LinkedIn and TikTok Ads, wasted spend and account structure. The client downloads them from the `skills` folder of [the author's repository](https://github.com/dgtldept/claude-marketing), tag `v1.9.1`. This repo holds no copy.

## Before you start

- **SEO Analyzer**: you need an account in [SEO Analyzer](https://seo.isap.dev). After the install, you sign in once with OAuth. The agent then sees only the sites that your account can access.
- **SEO Analyzer Ads**: you need an ISAPP admin account. An ISAPP admin turns on these switches in the admin panel of SEO Analyzer:
  - **Ads: Google Ads tools**: the read tools. Without it, the Ads server gives no tools.
  - **Ads: Google Ads change tools**: the change tools. A change can spend money.

## Install in Claude Code

This covers the `claude` command in a terminal and the **Code** tab of the Claude apps. Both use the same plugins.

1. Add the marketplace:

   ```bash
   claude plugin marketplace add isap-ou/seo-analyzer-plugin
   ```

   Did you add it before? Then update it instead. Without the update, Claude Code does not see new plugins:

   ```bash
   claude plugin marketplace update isapp
   ```

2. Install the plugin that you need:

   ```bash
   claude plugin install seo-analyzer@isapp
   ```

   ```bash
   claude plugin install ads@isapp
   ```

   Each install also adds the plugin that it brings (see the table above).

3. Sign in: run `/mcp` in a Claude Code session, then select the server and sign in:
   - SEO Analyzer: `plugin:seo-analyzer:seo-analyzer`
   - SEO Analyzer Ads: `plugin:ads:seo-analyzer-ads`

## Install in the Claude chat

This covers claude.ai and the chat of the Claude apps (not the **Code** tab).

1. Open **Customize > Plugins**. Add the marketplace `isap-ou/seo-analyzer-plugin` from GitHub. Is it there already? Then select **Check for updates** for it.
2. Install the plugins that you need:
   - SEO Analyzer: **SEO Analyzer** and **SEO-AEO-GEO Ultimate**.
   - SEO Analyzer Ads: **SEO Analyzer Ads** and **Paid Media**.
3. On the **Connectors** tab of each installed plugin, connect its server and sign in: `seo-analyzer` or `seo-analyzer-ads`.

## Install in Codex

Codex does not install a second plugin by itself. Add each plugin that you need.

1. Add the marketplace:

   ```bash
   codex plugin marketplace add isap-ou/seo-analyzer-plugin
   ```

2. Add the plugins:
   - SEO Analyzer:

     ```bash
     codex plugin add seo-analyzer@isapp
     ```

     ```bash
     codex plugin add seo-aeo-geo-ultimate@isapp
     ```

   - SEO Analyzer Ads:

     ```bash
     codex plugin add ads@isapp
     ```

     Codex does not get **Paid Media**: its author's repository has no Codex plugin manifest.

3. Sign in to each server that you added:

   ```bash
   codex mcp login seo-analyzer
   ```

   ```bash
   codex mcp login seo-analyzer-ads
   ```

## Install in ChatGPT

For Business, Enterprise and Edu workspaces. A workspace admin adds the plugins:

1. Open **Admin > Plugins > Add > Import marketplace**.
2. Enter `https://github.com/isap-ou/seo-analyzer-plugin`.
3. Make **SEO Analyzer** and **SEO-AEO-GEO Ultimate** available to the workspace.

Each member then installs both plugins and signs in to the `seo-analyzer` server.

## Optional: SEO Duo (Claude + Codex)

SEO Duo (`seo-duo`) is for users who have Claude **and** a ChatGPT plan with Codex. The other plugins work without it.

With SEO Duo, Claude and Codex do the same task independently and at the same time. Each model gets its own data from SEO Analyzer. Then each model critiques the other, at most two rounds, and Claude gives one final answer. The answer keeps only the claims with evidence and shows the disagreements that are still open. SEO Duo works for SEO, AEO and GEO analysis and for content: the two models write independent briefs, Claude writes one draft, Codex checks it, and the [Humanizer](https://github.com/blader/humanizer) skill by blader edits the final text.

How it works: a small local MCP server (the SEO Duo bridge) runs `codex exec` on your computer. It uses your ChatGPT plan, not an API key. Codex runs in a read-only sandbox, without the shell tool, apps and web search. The bridge does not load your Codex config, so the other MCP servers and apps of your Codex are not available in SEO Duo. The bridge gives Codex its own `seo-analyzer` connection with the read tools of SEO Analyzer only. The tools that change settings in SEO Analyzer are never available to Codex. Codex still loads your personal `AGENTS.md`; the bridge tells it to ignore those rules.

### Requirements

- The Codex CLI, signed in with your ChatGPT account (`codex login status` shows "Logged in using ChatGPT"). The bridge reads the sign-in from the default place, `~/.codex/auth.json`. It does not find a sign-in that `cli_auth_credentials_store` keeps in the keychain.
- SEO Analyzer in Codex too (see [Install in Codex](#install-in-codex)), and signed in. The bridge uses this sign-in:

  ```bash
  codex mcp login seo-analyzer
  ```

- macOS.

### Paid tools

At the start of each run, Claude asks you once which paid SEO Analyzer tools the run can use: `ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords`. The answer is the rule for both models in that run. Codex does not see the paid tools that you did not allow. There are no more questions about cost in the run and no cost report.

### Install SEO Duo in Claude Code

1. Add or update the marketplace (see [Install in Claude Code](#install-in-claude-code), step 1).
2. Install the plugin:

   ```bash
   claude plugin install seo-duo@isapp
   ```

3. Sign in to `plugin:seo-analyzer:seo-analyzer` with `/mcp`, if you did not do it before.

The install command also installs SEO Analyzer, SEO-AEO-GEO Ultimate and Humanizer. Claude Code needs Node.js 20 or later to start the bridge.

### Install SEO Duo in the chat of Claude Desktop

1. Download `seo-duo-<version>.mcpb` from the [releases](https://github.com/isap-ou/seo-analyzer-plugin/releases) of this repository. Open it with Claude Desktop, or install it in **Settings > Extensions**. Claude Desktop has its own Node.js, so you do not install Node.js. To build the file yourself, run `npm ci && npm run pack` in `plugins/seo-duo/bridge` (needs Node.js 20 or later).
2. If Codex is not in `~/.local/bin`, `/opt/homebrew/bin` or `/usr/local/bin`, set the path of `codex` in the settings of the extension. Run `which codex` in a terminal to find it.
3. Install and connect SEO Analyzer (see [Install in the Claude chat](#install-in-the-claude-chat)).
4. In **Customize > Plugins**, install **SEO Duo** from the same marketplace. It gives Claude the SEO Duo skill. Also install **Humanizer** if it is not there.

If Claude shows the SEO Duo tools (`codex_start`, `codex_continue`, `codex_result`) twice, keep the extension and turn off the tools of the plugin.

### Use SEO Duo

Ask for it by name, for example "Use SEO Duo and audit the SEO of example.com" or "Use SEO Duo and write an article about … for example.com".

## Use

### SEO Analyzer

Ask in plain words, for example "Audit the SEO of example.com" or "Check how AI search engines mention our brand".

- The `seo` skill of SEO-AEO-GEO Ultimate picks the right skills of its 27.
- The agent loads `seo-analyzer-evidence` by itself when a task needs site data. To be sure, name it: "Use seo-analyzer-evidence and audit the SEO of example.com".
- Some tools call paid APIs: `ai-visibility-check`, `llm-mentions`, `serp-snapshot`, `related-questions`, `keyword-difficulty`, `find-competitors` and `competitor-keywords`. The agent asks you before it calls them.
- Optional: connect a [Microsoft Clarity MCP server](https://github.com/microsoft/clarity-mcp-server) for each Clarity project. The agent then gets UX signals of pages, for example dead clicks, rage clicks and scroll depth. It first checks that the Clarity project belongs to the site. It keeps session recordings out of the work documents.
- The SEO-AEO-GEO Ultimate skills can run Python validators. Claude Code and Codex run them when Python 3.11 or later is installed. ChatGPT does not run them, so those checks stay provisional there.

### SEO Analyzer Ads

Ask in plain words, for example "Find the wasted spend in account 123-456-7890" or "Add these negative keywords".

- The agent reads the account first.
- Each change runs first as a Google check. The check changes nothing.
- The agent shows you the change and applies it only after your yes.

## Update

The marketplace pins SEO-AEO-GEO Ultimate, Paid Media and Humanizer to one release of their authors. Your client gets new plugins and new versions only when it updates the marketplace.

- **Claude Code**: auto-update is off by default for this marketplace. Turn it on in `/plugin` > **Marketplaces** > `isapp`, or update by hand:

  ```bash
  claude plugin marketplace update isapp
  ```

  Then update a plugin, for example:

  ```bash
  claude plugin update seo-aeo-geo-ultimate@isapp
  ```

- **Claude chat**: in **Customize > Plugins**, select **Check for updates** for the marketplace, or turn on **Sync automatically**.
- **Codex**: run `codex plugin marketplace upgrade isapp`.
- **SEO Duo**: in Claude Code, run `claude plugin update seo-duo@isapp`. In Claude Desktop, also install the `.mcpb` file of the new version.

## Problems

**Claude Code does not find `ads@isapp` (or another plugin).**
Update the marketplace: `claude plugin marketplace update isapp`. Then install again.

**It still does not find it, or a plugin shows "failed to load".**
Run `claude plugin marketplace list` and look at the source of `isapp`. It must be `GitHub (isap-ou/seo-analyzer-plugin)`. A marketplace from a local folder shows only the plugins of the branch that is checked out in that folder. To switch to GitHub:

```bash
claude plugin marketplace remove isapp
```

```bash
claude plugin marketplace add isap-ou/seo-analyzer-plugin
```

The remove also uninstalls every plugin of this marketplace. Install them again after the add.

**The agent has no SEO Analyzer tools.**
Sign in: run `/mcp` in Claude Code, or open the **Connectors** tab of the plugin in the Claude chat.

**The agent has no Google Ads tools.**
Sign in to `seo-analyzer-ads` (see above). Then ask an ISAPP admin to check the switch **Ads: Google Ads tools** in the admin panel.

## For maintainers

### Move to a new SEO-AEO-GEO Ultimate version

The workflow [`.github/workflows/bump-upstream.yml`](.github/workflows/bump-upstream.yml) runs every day and on demand (**Actions > Bump seo-aeo-geo-ultimate pin > Run workflow**). It runs [`.github/scripts/bump-upstream.sh`](.github/scripts/bump-upstream.sh), which does these steps:

1. It reads the latest release of the author. When the author has no releases, it reads the highest `vX.Y.Z` tag.
2. It resolves the tag to its commit SHA.
3. It stops with "no change" when both marketplace files already have this pin.
4. It stops with an error when the new tag is lower than the current pin, or when the tagged tree has no `.claude-plugin/plugin.json` with the name `seo-aeo-geo-ultimate`.
5. It sets `ref` and `sha` in `.claude-plugin/marketplace.json` and `ref` in `.agents/plugins/marketplace.json`.

The workflow then commits the change to `main` as "Pin seo-aeo-geo-ultimate to vX.Y.Z". It does not change the version of `seo-analyzer`: Claude Code takes the version of the author's plugin from that plugin's own manifest.

The bot does not read the release notes. After a bot commit, check that `seo-analyzer-evidence` still matches the skills and schemas of the new version. To test the script, run it on a checkout: `.github/scripts/bump-upstream.sh .` (needs `gh` and `jq`).

### Release SEO Duo

- When SEO Analyzer gets a new read tool, add it to [`plugins/seo-duo/bridge/src/tools.mjs`](plugins/seo-duo/bridge/src/tools.mjs) and release SEO Duo. Until then, Codex does not see the new tool in SEO Duo.
- The Humanizer pin does not move by itself. Change its `ref` and `sha` in `.claude-plugin/marketplace.json` by hand.
- Set the same version in `plugins/seo-duo/.claude-plugin/plugin.json`, `plugins/seo-duo/mcpb/manifest.json` and `plugins/seo-duo/bridge/package.json`.
- Run `npm ci && npm run pack` in `plugins/seo-duo/bridge` on the merged `main`. Create a GitHub release with the tag `seo-duo-vX.Y.Z` and add the new `.mcpb` file to it.

## Privacy and terms

- With SEO Duo, Codex sends the task, the SEO Analyzer data that it reads and the texts of Claude to OpenAI, under your ChatGPT plan and its terms. Codex also keeps its session files on your computer.
- Privacy policy: https://seo.isap.dev/privacy
- Terms of service: https://seo.isap.dev/terms

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). This license covers the files in this repository. SEO-AEO-GEO Ultimate has its own license and notice in [its repository](https://github.com/oegeyilmaz9/seo-aeo-geo-ultimate). Paid Media has the MIT license of [its repository](https://github.com/dgtldept/claude-marketing). Humanizer has the MIT license of [its repository](https://github.com/blader/humanizer). The SEO Duo bridge bundle contains third-party packages; their licenses are in [`THIRD_PARTY_LICENSES.txt`](plugins/seo-duo/bridge/dist/THIRD_PARTY_LICENSES.txt).
