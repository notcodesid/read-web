# budread.site

The marketing site for Bud, the reading buddy app for iPhone. Plain static HTML and CSS in `site/`, no framework and no client JavaScript.

- Pages: `site/*.html` (Vercel `cleanUrls` serves `support.html` at `/support`). Styles: `site/styles.css`. Images: `site/img/`.
- `vercel.json` sets the output directory, redirects for retired routes (`/terms`, `/blog`), and runs `node scripts/check.mjs` as the build. The check fails the deploy on a broken internal link, a missing image, invalid JSON-LD, FAQ JSON-LD that does not match the page, or a page without exactly one `<h1>`.
- Preview locally: `npx serve site`.
- Content rules come from Sidharth's brief: Bud is a reading buddy (Dash asks for one more page and never scolds), not a read-later app. No price or Pro claims, no fake reviews, ratings or user counts. Dash is sandy beige with a cream belly and a blue book, never orange. Only claim what the current app build really does.
- When a page is added, add it to `site/sitemap.xml` and `site/llms.txt`.
