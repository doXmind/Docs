# doXmind Docs

The [English](https://docs.doxmind.com/) and [简体中文](https://docs.doxmind.com/zh) guides describe the released macOS app. Both use the same [sample workspace](examples/Orchard).

The [doXmind desktop app](https://github.com/doXmind/doXmind) is open source under [Apache-2.0](https://github.com/doXmind/doXmind/blob/main/LICENSE). See its [NOTICE](https://github.com/doXmind/doXmind/blob/main/NOTICE) for attribution and [trademark policy](https://github.com/doXmind/doXmind/blob/main/TRADEMARKS.md) for use of the name, logo and visual identity. Third-party components retain their own licenses.

## Preview and build

Use Node.js 22 or newer and the `zip` command. Local preview also uses Python 3 to serve static files.

```sh
npm ci
npm run dev
```

Visit `http://127.0.0.1:4179/`. After editing, run `npm run build` and refresh the browser. This rebuilds `dist/`, checks links and heading targets, and generates the example archive, two search indexes, both sets of `llms.txt` and `llms-full.txt`, and the sitemap. Search runs in the browser. The server receives no search terms.

## Update a guide

1. Edit the English `.mdx` file and its counterpart under `zh/`. Use regular Markdown with a double-quoted `title` and `description` at the top. Begin sections at heading level two.
2. Use the matching language for internal links, such as `[Links](/guides/links)` or `[链接](/zh/guides/links)`. Keep examples and filenames identical so the same project works for both guides.
3. Both Mintlify and the static build read `docs.json`. Add new pages in the same order in both languages. Map old paths in `redirects` so bookmarks still work. The release version comes from `package.json`.
4. Check the steps against the packaged app. Use a disposable copy of `Orchard.zip` to test a link, a reference, the Visits collection and a new Page. Check both languages, keyboard search, navigation and download links on narrow and wide screens.

## Publish

Build from a clean checkout. Publish the contents of `dist/` to the documentation origin, with static assets and example files first, guide pages next and the home page last. Directory requests and paths without extensions resolve to `index.html`. Invalidate the changed paths and verify the public pages and archive against the build. The desktop app and marketing site deploy separately.

## Assets

The screenshots show doXmind 1.12.0. The local Geist font is distributed under the [SIL Open Font License](assets/geist-license.txt).
