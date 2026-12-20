# Portfolio blog editor

## Publishing from this computer

1. Double-click **Open Blog Editor.cmd** in the Portfolio folder or run `npm run blog:admin`. On a fresh checkout run `npm ci` first.
2. Create a new article or open a published article for editing. Choose a stable URL slug and a section. Add an English version, a Georgian version, or both.
3. Write a short search description, relevant topic tags and alternative text for the cover in each language. Upload a JPG, PNG or WebP under 8 MB or choose an existing portfolio image. Use Markdown paragraphs, links, lists and `##` headings. To link to a portfolio page from an article, use a relative site reference like `[SmartBookly]({{site}}work/smartbookly/)`.
4. Save a local draft and preview it. **Publish saved draft** pushes the article, cover and regenerated pages to `main` using the existing GitHub credentials. GitHub Pages then deploys the commit. Check the deployment on [GitHub Actions](https://github.com/Homelander3939/Portfolio/actions/workflows/deploy.yml).

The editor runs on this computer and its link is valid for that session. Drafts and staged uploads are stored in `%LOCALAPPDATA%\PortfolioEditor` on Windows. If another checkout needs the latest articles, pull `main`. The editor builds each publish in a separate Git worktree, so any changes already in the working folder stay there.

## Publishing with an AI agent

Open the project folder in VS Code with the Copilot harness. The repository includes [.mcp.json](.mcp.json) for the local `portfolio-blog` server. A different local MCP client can launch `node` with the absolute path to `tools/blog-mcp.mjs` as its argument. See the [Copilot MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration).

Start by asking the agent to call `portfolio_list_posts`. To prepare an article, ask it to call `portfolio_save_draft` with the slug, series, tags, cover source, and the title, description, alt text and Markdown for each language. Reuse a listed cover or place a file in the image inbox reported by the tool and pass its filename as `image.inboxFile`.

Use `portfolio_preview_draft` to review the saved copy. When ready, ask the agent to call `portfolio_publish_post` with the slug and `confirmed: true`. The publisher reports the commit and article URLs. Drafts saved by the agent appear in the visual editor after **Refresh lists**.

## Search and discovery

Each publish updates the latest three posts shown on each homepage, the blog indexes, the RSS feeds, the sitemap and the two plain-text AI discovery files. Individual posts carry per-language canonical URLs, alternate language links when translations exist, bylines, dates, descriptions, sharing images and `BlogPosting` structured data. Use specific titles, original examples and accurate links. Hashtags organize topics, and the article itself provides the substance people and search systems can use.

For a future production domain, set `SITE_URL` when rebuilding the site and configure that domain in GitHub Pages. Submit the production sitemap in Search Console. Verify the crawler policy on the production host’s root `/robots.txt`, since the GitHub Pages project URL serves it under `/Portfolio/`. See [Google article markup](https://developers.google.com/search/docs/appearance/structured-data/article) and [OpenAI crawler settings](https://developers.openai.com/api/docs/bots).
