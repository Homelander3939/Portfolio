# Portfolio blog editor

The hosted [portfolio admin](https://ananiadevsurashvili.com/admin/) signs in with the owner’s email. It includes the article editor, the bilingual site copy catalogue, visitor statistics, and a guide for creating scoped agent keys. The hosted editor and local editor have separate drafts. Published articles are shared through `main`.

The Oracle service listens on loopback and uses a separate SQLite database, draft folder and GitHub deploy key. Its TLS proxy configuration is in [ops/portfolio-api.nginx.conf](ops/portfolio-api.nginx.conf). Configure `PORTFOLIO_PASSWORD_HASH` and `PORTFOLIO_VISITOR_SALT` as private service environment variables. Allow a new production frontend with `PORTFOLIO_ORIGINS` and set `SITE_URL` to the canonical site when you cut over. Update the static build and API together so page paths match.

Country reports use the country code supplied by Cloudflare when available. Visits recorded before country collection or without a location remain Unknown. The report does not store IP addresses.

The traffic report counts browser page views and first-party browser IDs by UTC date, along with paths, article views, page languages, referral domains, browser families and devices. It respects Do Not Track and Global Privacy Control. Counts start when collection is enabled and depend on browser storage and JavaScript. The database stores derived identifiers for up to 366 days. Unique visitor counts across dates can’t be added together to calculate period uniques.

**Contact clicks** counts clicks on the CV, LinkedIn and email links with the same browser IDs. Google Analytics receives the same clicks as `cv_download`, `linkedin_click` and `email_click`.

## Backups

The admin API saves the visitor database and private drafts to `backups` in its data folder once a day and keeps the last 14 days. Unpublished inline uploads aren't included. **Analytics > Download backup** saves the statistics and drafts to your computer, which protects them if the server is lost. Keep that file private.

## Updating the server

The public site updates by itself. The admin API, nginx and the publishing script change only when you run these on the server:

```sh
sudo -u portfolio-admin git -C /var/lib/portfolio-admin/repo pull --ff-only
sudo bash /var/lib/portfolio-admin/repo/ops/update-server.sh
```

When an update adds a new top-level folder, the publishing script skips the revision that is already live, so the folder appears with the next commit to `main`.

The script keeps the files it replaces in `/var/backups/portfolio-server` and restores them when nginx or the API fails its check.

## Hosted workspace

**Dashboard** combines traffic with the latest published stories and unpublished drafts. **Analytics** includes the full date range, hourly detail for a single UTC day, a downloadable daily CSV and article counts across all languages. Views from the same browser on the same page within six seconds count once.

**Articles** lets you search by title, tag or slug, filter by language or status, and order by edits or views. Preview the active language while writing. Save the draft before publishing. If the draft changes elsewhere, the hosted editor requires a fresh review.

Use **Add image** or **Add video** at the cursor in the article body. Images support JPEG, PNG and WebP up to 8 MB. Videos support MP4 and WebM uploads up to 24 MB, direct HTTPS video links, and YouTube or Vimeo embeds. The cover has its own controls. Add a description for images and a title for videos in each language where they appear.

**Site copy** reads the English, Georgian and Ukrainian catalogue in `site-copy.json`. Use the section list or search all languages, then review the before and after text before publishing. Edits remain in this tab until published or discarded. Links and text can change. Structural IDs, case study routes and the number of projects, jobs and credentials stay in version control. Blog article bodies have their own editor. Publishing site copy builds public HTML, structured data, feeds and plain-text profiles. Regenerate PDF and share artwork separately with `npm run build` and check their layout before committing them.

**API keys & guide** generates instructions for the selected permission without including any secret. Give each agent a separate token and revoke it when no longer needed.

## Publishing from this computer

1. Double-click **Open Blog Editor.cmd** in the Portfolio folder or run `npm run blog:admin`. On a fresh checkout run `npm ci` first.
2. Create a new article or open a published article for editing. Choose a stable URL slug and a section. Add any combination of English (`en`), Georgian (`ka`) and Ukrainian (`uk`).
3. Write a short search description, relevant topic tags and alternative text for the cover in each language. Upload a JPG, PNG or WebP under 8 MB or choose an existing portfolio image. Use Markdown paragraphs, links, lists and `##` headings. To link to a portfolio page from an article, use a relative site reference like `[SmartBookly]({{site}}work/smartbookly/)`.
4. Save a local draft and preview it. **Publish saved draft** pushes the article, cover and regenerated pages to `main` using the existing GitHub credentials. Oracle automatically deploys the production commit, and GitHub Actions refreshes the preview.

The editor runs on this computer and its link is valid for that session. Drafts and staged uploads are stored in `%LOCALAPPDATA%\PortfolioEditor` on Windows. If another checkout needs the latest articles, pull `main`. The editor builds each publish in a separate Git worktree, so any changes already in the working folder stay there.

## Publishing with an AI agent

Open the project folder in VS Code with the Copilot harness. The repository includes [.mcp.json](.mcp.json) for the local `portfolio-blog` server. A different local MCP client can launch `node` with the absolute path to `tools/blog-mcp.mjs` as its argument. See the [Copilot MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration).

Start with `portfolio_list_posts`. Use `portfolio_save_draft` with `mode: "create"` for a new article. Include its slug, series, tags, cover and at least one complete language edition. A complete edition has a title, description, cover alt text and Markdown body. Choose a listed portfolio cover or supply a JPEG, PNG or WebP under 8 MB as raw base64 or a Data URI in `image.base64`. The server produces a 1200 × 630 JPEG. Local MCP also accepts `image.inboxFile`.

For text or metadata edits, use `portfolio_update_draft` with just the slug and fields to change. The tool keeps omitted fields, languages and cover. Use the saved revision from `portfolio_get_post` when modifying an existing draft. Use `portfolio_preview_draft` to review the saved copy, then pass its revision and `confirmed: true` to `portfolio_publish_post`. The publisher reports the commit, article URLs and whether it `created` or `updated` a public article. An unchanged retry returns `status: "already-published"`. Drafts saved by the agent appear in the visual editor after **Refresh**.

### REST draft requests

| Request | Behavior |
| --- | --- |
| `POST /draft` | Save a complete draft. Omit `image` to keep the existing cover. `mode: "create"` rejects an existing slug with HTTP 409. `mode: "update"` requires an existing article or draft and returns HTTP 404 for an unknown slug. Omitting `mode` preserves the original create-or-replace behavior. |
| `PATCH /draft` | Merge fields into an existing draft, or start a draft from a published article. For example, send `{"slug":"example","ka":{"title":"განახლებული სათაური"}}`. Include `revision` from the draft’s `saved` field to reject stale edits. Send an empty array to clear tags. |
| `POST /media?slug=example` | Upload raw bytes with an image or video MIME type. Use the returned `path` in `![Description](path)` for images or `![Video title](path "video")` for videos. HTTPS links use the same syntax. |
| `DELETE /draft?slug=example` | Delete the private draft with a `blog:draft` or `blog:publish` key. Include `revision` as a query parameter to require a match. A missing draft returns `status: "already-deleted"`. The MCP equivalent is `portfolio_delete_draft`, which asks for the saved revision and confirmation. The public article stays online. |
| `POST /publish` | Publish a reviewed draft using `slug`, `confirmed: true` and the preview’s `revision`. A successful push returns `action: "created"` or `action: "updated"`. |

## Search and discovery

Each publish updates the latest three posts shown on each homepage, the blog indexes, the RSS feeds, the sitemap and the two plain-text AI discovery files. Individual posts carry per-language canonical URLs, alternate language links when translations exist, bylines, dates, descriptions, sharing images and `BlogPosting` structured data. Use specific titles, original examples and accurate links. Hashtags organize topics, and the article itself provides the substance people and search systems can use.

The production host is [ananiadevsurashvili.com](https://ananiadevsurashvili.com/). The [GitHub Pages preview](https://homelander3939.github.io/Portfolio/) uses production canonical URLs and is tagged `noindex`. Its admin URL opens the production editor. Use `https://ananiadevsurashvili.com/portfolio-api/` for new integrations. The original API address remains available for existing agents.

Oracle’s `portfolio-site-sync.timer` checks `main` and atomically switches to the newest verified public snapshot. Articles and site copy go live at once. When code changed, the timer waits until the Test workflow passes for that commit and keeps the current version if it fails. If GitHub gives no result for an hour, it publishes without one. The deployed commit is available at [portfolio-revision.txt](https://ananiadevsurashvili.com/portfolio-revision.txt). Cloudflare serves the edge certificate for the apex and `www` and uses Full (strict) TLS to validate Oracle’s Let’s Encrypt certificate. The production [sitemap](https://ananiadevsurashvili.com/sitemap.xml) includes English, Georgian and Ukrainian alternates. The [crawler policy](https://ananiadevsurashvili.com/robots.txt) makes public pages available to search and AI crawlers. The [LLM index](https://ananiadevsurashvili.com/llms.txt) points to canonical pages and the expanded multilingual text.
