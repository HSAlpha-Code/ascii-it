# ASCII IT

[Open the editor](https://ascii-it.hemantsharma-devs.workers.dev/editor) · [Quick guide](https://ascii-it.hemantsharma-devs.workers.dev/#tutorial) · [Terms](https://ascii-it.hemantsharma-devs.workers.dev/terms) · [Privacy](https://ascii-it.hemantsharma-devs.workers.dev/privacy)

![ASCII IT and the blue kitten rendered by its own character engine](share.png)

Convert a photo to text art without sending it to a server. Drop, paste or select a JPG, PNG or WebP. Crop the original and tune the result, then copy the characters or export a file. The free editor works offline as a single HTML document.

## Crop and convert

- Drag a corner or choose a preset. Move the frame to recompose the picture. Arrow keys move the focused frame or corner one pixel at a time. Hold Shift for ten pixels.
- Reopen Crop and choose Full image to recover the entire original. Undo and redo include cropping.
- Use Classic or Binary for plain ASCII. Blocks and Dots require Unicode support.
- Set the width in characters. The zoom control only changes the preview.
- Choose **Copy → Fit for paste** to redraw at a smaller width within a message budget. Discord and GitHub presets add code fences. Try 36 columns on a narrow phone.
- Choose PNG if the destination changes spacing or fonts. TXT is plain UTF-8. HTML keeps selectable text and color.

## Local build

Use a current Node.js release and npm. To build, open the repository folder and run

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
cf deploy ./dist/public --dry-run
cf deploy ./dist/public
```

Check the target Worker name in the build output before deploying. The deployment contains only static files. Avoid adding third-party scripts or transformations to the editor. Its Content Security Policy allows the bundled application script by hash.

## Privacy and licensing

AdSense is disabled. Only the homepage template supports an optional display slot. Never put API tokens or private credentials in this public repository. Please leave photos and personal information out of public issues.

The editor may be used for personal or commercial artwork under the [terms](https://ascii-it.hemantsharma-devs.workers.dev/terms). No general open-source license has been granted for the project. Inter, IBM Plex Mono and Lucide retain their own licenses, reproduced in the built site. The sample kitten is generated imagery. The pixel illustrations and lettering are inline SVG.
