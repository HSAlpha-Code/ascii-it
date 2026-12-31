# ASCII IT

[Open the editor](https://ascii-it.hemantsharma-devs.workers.dev/editor) · [Quick guide](https://ascii-it.hemantsharma-devs.workers.dev/#tutorial) · [Terms](https://ascii-it.hemantsharma-devs.workers.dev/terms) · [Privacy](https://ascii-it.hemantsharma-devs.workers.dev/privacy)

![ASCII IT and the blue kitten rendered by its own character engine](share.png)

Convert a photo to text art without sending it to a server. Drop, paste or select a JPG, PNG or WebP. Crop the original and tune the result, then copy the characters or export a file. The free editor works offline as a single HTML document.

## Quick tools

[Discord](https://ascii-it.hemantsharma-devs.workers.dev/discord-ascii-art) · [GitHub README](https://ascii-it.hemantsharma-devs.workers.dev/github-readme-ascii-art) · [Terminal](https://ascii-it.hemantsharma-devs.workers.dev/terminal-ascii-art) · [Transparent PNG](https://ascii-it.hemantsharma-devs.workers.dev/transparent-ascii-png)

Each page includes its own converter and examples of how to use the result. Photos stay in the tab. The tools also work from the local build.

## Star chase

Click or tap anywhere to the left or right of the pixel cat to chase the gold star. You can also focus the game and use the arrow keys. Collect five stars to see a heart. The score resets on a new page and stays out of the usage report.

## Crop and convert

- Drag a corner or choose a preset. Move the frame to recompose the picture. Arrow keys move the focused frame or corner one pixel at a time. Hold Shift for ten pixels.
- Reopen Crop and choose Full image to recover the entire original. Undo and redo include cropping.
- Use Classic or Binary for plain ASCII. Blocks and Dots require Unicode support.
- Set the width in characters. The zoom control only changes the preview.
- Choose **Copy → Fit for paste** to redraw at a smaller width within a message budget. Discord and GitHub presets add code fences. Try 36 columns on a narrow phone.
- Choose PNG if the destination changes spacing or fonts. TXT is plain UTF-8. HTML keeps selectable text and color.

## Local build

Use Node.js 24 or newer and npm. To build, open the repository folder and run

```sh
npm ci
npm run build
```

Open `dist/public/index.html` for the full site or `dist/ASCII-IT.html` for the standalone editor. Only `dist/public` is served online. The conversion engine uses browser canvas APIs. The site has no upload endpoint.

## Checks

```sh
npx playwright install chromium
npm test
```

The tests run in headless Chromium. They cover uploads, cropping, undo, keyboard input, exports, clipboard fallback, responsive views, metadata, the offline policies and a simulated ad slot. To use an existing Chromium executable, set `CHROMIUM_PATH`. To regenerate the social image, run `node card.cjs` after building and rebuild once more.

## Hosting

The site uses static assets on Cloudflare Workers. Change the production origin in `seo.cjs` for a different host. Review the operator, project links, terms and privacy text before publishing a different instance. The build generates the sitemap, robots file, social metadata and structured data. After testing, use the authenticated Cloudflare CLI in the repository root.

```sh
npm run package:worker
cf deploy --prebuilt --dry-run
cf deploy --prebuilt
```

Check the target Worker name in the build output before deploying. The Worker serves static assets and handles an empty same-origin POST to /count. For a fresh instance, create a D1 database named ascii-it-counts with the cf CLI and apply schema.sql before packaging. The packaging step resolves its binding locally. Do not publish the .cloudflare directory or serve the entire dist directory. Avoid adding third-party scripts or transformations to the editor. Its Content Security Policy allows the bundled application script by hash.

## Private usage report

With the cf CLI signed into the hosting account, run `npm run stats` and open `dist/analytics.html`, or double-click `Refresh analytics.cmd` on Windows. The snapshot is outside the public assets. It covers the last 90 UTC days. Refresh it to see new counts. No analytics read API is published.

The site sends only allowlisted tool and action labels. D1 stores daily totals, with no event log or visitor ID. Local files, Global Privacy Control and Do Not Track skip counting. Only the first conversion and first export of a visitor’s own artwork count toward the funnel per page load. A successful clipboard write or a download start is an export. The format table counts repeats too. Blocked requests, scripted traffic and UTC day boundaries can affect the totals. Treat them as directional counts of page loads, not unique users or proof of completed downloads.

## Privacy and licensing

AdSense is disabled. Only the homepage template supports an optional display slot. Never put API tokens or private credentials in this public repository. Please leave photos and personal information out of public issues.

The editor may be used for personal or commercial artwork under the [terms](https://ascii-it.hemantsharma-devs.workers.dev/terms). No general open-source license has been granted for the project. Inter, IBM Plex Mono and Lucide retain their own licenses, reproduced in the built site. The sample kitten is generated imagery. The pixel illustrations and lettering are inline SVG.
