# LibreCard

Make a greeting card in your browser, fold it in 3D, and print it at home. LibreCard uses Blood compiled to WebAssembly. Your messages and photos stay in your browser.

![A selection of LibreCard cover designs](docs/covers.png)

For the web, run `npm start` with Node 26. The server listens on http://127.0.0.1:4189/ by default. Set LIBRECARD_PORT to change the port. The server assembles the editor in memory at startup, so restart it after changes. It compresses the editor, serves small gallery previews, and lets the browser cache fonts and artwork by content hash. Full paintings load when selected or when restoring a draft.

For offline use, open **index.html** in a modern browser. This standalone file embeds the compiled Blood module, editor, artwork and fonts. The web and file versions have separate browser storage.

## Make a card

1. Choose from 1,026 templates, start with **Blank card**, or pick an occasion and a visual theme and press **Shuffle**.
2. Click a message to edit it. Drag to move items, or use the arrow keys with an item selected. Shift moves ten units at a time. Use Artwork to select the illustration, add decorations, change stacking order or delete a layer.
3. Choose **Inside left** or **Inside right** to see both pages together. Click either page to edit it, use **Add text** on an empty page, or drop a photo directly onto either side. Templates put the greeting on the right. You can edit the back, too.
4. Pick 5 × 7 or 4 × 6 inches at the lower left. Check the preview for overlap or clipping after editing. Download exports a single side as a PNG at 300 pixels per inch of intended print size.

Try **Birthday** and **Ocean**, then press **Shuffle** a few times. The 30 themes each have a set of compatible occasions, motifs, layouts, palettes and fonts. Shuffle cycles through distinct lead motifs for the current filters before repeating one. The app keeps this history in the current session. Choose **Keep my text** to reuse your wording as the design changes. Shuffle replaces the card, so use Undo to recover a prior version.

Open **Photos → Import images**, drop files on the editor, or paste an image. Multiple files are placed in a grid on the current side. Use Edit flat to reposition them, or select a photo and choose Replace image to swap it in place. JPG, PNG, WebP, AVIF, BMP and still frames from GIFs work when supported by the browser. Large images are reduced to 2,400 pixels on the longest side.

One draft is saved in browser local storage with image blobs in IndexedDB when available. A new template replaces all sides. Undo is available during the current session. Switching browsers, moving the HTML file or clearing site data may make a draft inaccessible. Photos are processed locally. Large photos or private browsing can exceed or disable storage. Keep a finished PNG or PDF before closing.

## Paper patterns

Choose a page and open **Colors**. Pick a paper color, then select one of 23 repeating patterns or **Plain**. Adjust the pattern color, spacing and intensity. **Auto** picks a light or dark ink for the paper. **Fade behind text** softens the pattern under your writing as you move it. A full-page photograph covers the paper.

**Match inside paper** is on by default for new cards. Uncheck it to style the two inside pages independently. Checking it again copies the current paper to the opposite page while keeping its text and artwork. Undo reverses the change. The 3D preview, PNG exports and printed spreads use the same backgrounds.

## Artwork and lettering

**Artwork → Museum** includes 24 works from the Art Institute of Chicago. Search by artist, title or date. Select a work to place it as an adjustable image. **Fill side behind text** crops it to the paper and replaces the main illustration. **Fit whole image** shows all edges again. Use Undo to restore the previous design. The selected work links to the museum record. The original files are 1,200 pixels wide. For more detail in print, use a smaller placement, especially for horizontal works on portrait cards.

**Drawings** includes 32 original illustrations and 990 compositions made with 20 layouts and themed vector artwork. Select one to change the scene behind your lettering. **Stickers** has 693 individually movable decorations. Both collections support search and filters.

Select a message, then open **Text → Font**. The field shows the current typeface. Select it to compare your message in all 33 fonts. Type a sample or filter by style. The preview phrase stays in the browser and only the font choice is applied to the message.

## 3D preview

Click **3D preview** or the cube icon. Drag to rotate the whole card. Use the slider to move the front cover from closed at 0° to fully open at 180°. Play runs a folding demonstration. Front and Back show the covers. Both inside tabs open the spread. Tap either inside page to edit it without changing the viewing angle. Changes from the side panel update the card directly. Choose **Edit flat** to return to the drag editor. With reduced motion enabled, Play toggles the open and closed views.

Choose **How to fold** for the four-step demonstration. You can also reach it from Print card. The guide follows the selected print dimensions. The dotted center line in the guide shows where to fold and is omitted from the printout.

## Print

Use **Print card**. Select Letter or A4 and choose folded or front only. In the system dialog match the selected paper, use landscape orientation and 100% scale, turn off headers and footers and set margins to none. For folded cards, select double-sided printing and flip on the **short edge**. The first sheet side contains the back and front. The second contains both inside pages. Cut at the corner marks and fold between the center ticks. Choose Save as PDF in the same dialog for a printable file.

Browser tests checked the PDF page dimensions and panel positions. Physical margins and duplex alignment vary by printer. Try plain paper before using card stock.

## Source and build

Blood 0.0.19 runs in Ubuntu WSL with Clang 20 and wasm-ld. The Blood package contains the card model, template catalog, 24 vector illustrations, layer operations, image layout, hinge geometry, animation keyframes, folding guide and sheet layout. The browser calls the Blood WebAssembly module with UTF-8 JSON for document operations. Dragging, batch positioning and animation use reusable numeric buffers. JavaScript binds the controls, history, storage, canvas rendering, image processing and browser print dialog. CSS 3D transforms composite the textured faces around a shared spine.

From the project directory in PowerShell, rebuild with

    wsl bash -lc 'export BLOOD_CC=clang-20; blood test && blood check && blood lint && blood build librecard --emit cdylib --target wasm32 -o librecard.wasm'
    node build.mjs

The second command alone refreshes the offline file after editing the HTML shell, styles or JavaScript. The web build uses the included derivatives in fonts/web and artwork/previews. To regenerate those after asset changes, run `python font-subsets.py` with fontTools and Brotli installed, and `./museum-previews.ps1` in Windows PowerShell.

Run the optional desktop and mobile browser checks with Node and Microsoft Edge installed.

    npm ci
    npm test
    node bench.mjs
    node bench-load.mjs http://127.0.0.1:4189/

The load benchmark needs a running server. It simulates an 8 Mbps download with 60 ms latency in a mobile viewport and reports time to a rendered, saved card on first and repeat visits. The web test starts its own temporary loopback server and checks transfer budgets, caching, artwork, fonts, 3D and print preparation.

The tests save screenshots and print PDFs in .checks. They do not send jobs to a printer. The library tests run offline in desktop and mobile layouts. The benchmark measures the Blood pose loop, text edit calls including serialization, and animation callback timing through a full tour in headless Edge. Callback timing depends on device and browser and does not measure physical display refresh.

## Hosting

The [Deploy LibreCard workflow](.github/workflows/deploy.yml) runs on pushes to `main` and can also be started manually from GitHub Actions on that branch. It builds the static site under `dist/librecard`, validates the Cloudflare configuration with Wrangler and saves the resulting `dist` directory as a downloadable artifact for seven days.

Publishing to https://ip-cafe.com/librecard/ depends on two [GitHub Actions repository secrets](https://github.com/DonovanMontoya/LibreCard/settings/secrets/actions). `CLOUDFLARE_ACCOUNT_ID` identifies the account that owns the Worker. `CLOUDFLARE_API_TOKEN` uses the Edit Cloudflare Workers permissions scoped to that account and the ip-cafe.com zone. See [Cloudflare’s GitHub Actions instructions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/).

If either secret is absent the summary flags the skipped deployment. With both present the publish job deploys the verified artifact to the existing `librecard` Worker, then checks the public HTML for the exact commit SHA. Use one automatic publisher per Worker to avoid racing deployments. A manual run on `main` publishes its current head without another commit.

## Public domain assets

The original LibreCard illustrations and decorative motifs in art.js, scenes.js, patterns.js and collection.blood are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The dedication applies to the original art created for this project. The license text is in fonts/CC0.txt.

- [AssetPolish](https://www.assetpolish.com/licenses/) supplied 685 original CC0 vector stickers. The [source list](motifs/credits.json) records the original URLs and hashes. The [dedication](motifs/assetpolish-CC0.txt) is included. Run `python motifs/import.py` to verify the source files and extract static drawing instructions. The web editor downloads these paths on demand from its own server.
- Digital images courtesy of the [Art Institute of Chicago](https://www.artic.edu/collection?is_public_domain=1). Each work was checked for the museum's CC0 Public Domain Designation on the object page and the public domain flag in the [museum API](https://api.artic.edu/docs/). The [museum catalog](artwork/catalog.json) includes titles, artists, dates, collection records, IIIF image URLs and file hashes.
- [Raymond Larabie's Typodermic public domain collection](https://typodermicfonts.com/public-domain/) supplied 29 webfonts from the CC0 WOFF2 archive. See fonts/Typodermic.txt.
- [Pulpweaver Fonts](https://pulpweaver.dev/fonts) version 1.5.3 supplied Garamond Bold, Garamond Bold Italic, Sans Regular and Sans SemiBold under CC0.

The [font catalog](fonts/catalog.json) lists each bundled webfont, source, license and file hash. The build checks the recorded license fields and hashes before embedding files. The library uses CC0 material without relying on a fair-use exception. User photos and device fallback fonts for characters missing from the bundled typefaces have their own terms.
