# Portfolio

A static site with no dependencies. The home page's content is in `portfolio.json`, the case study's in `hack-camp.json`.

    node build.mjs                 # after editing either file, rewrites index.html, hack-camp.html and 404.html
    python3 -m http.server 8000    # preview at http://localhost:8000

To publish, upload the three HTML files, `css/`, `js/`, `fonts/`, `media/vid/` and the images the pages use in `media/img/`
(`portrait-*`, `hack-camp-*`, `morson-poster.webp`, `qr.svg`, `icon.svg`, `share.jpg`). On Vercel, `vercel.json` adds the security headers.

- **Links:** any link whose URL is `#` stays hidden until you give it an `https://` address. The build lists what is missing.
- **Real screenshots or video:** add them to a project's `media`:
  `{ "type": "image", "src": "media/img/x.webp", "alt": "What it shows", "caption": "Optional" }`.
  Use `"type": "video"` for video, with an optional `"poster"`.
- **siteUrl:** set this to your domain so shared links show a preview image.
- **CV:** printing the page, or "Print my CV", produces a CV layout.
- **Security policy:** the page only runs its own files. Adding analytics or an embed means changing `csp` in `build.mjs` and the header in `vercel.json`.
- **Contact:** visitors reach you through the links in `socials`. To show an email button, add `"email"` to `personalInfo`.
- **Project models:** markup is in `build.mjs`, behaviour in `js/demos.js`. The fonts are Sora and Manrope (SIL Open Font Licence).
- **Sanitiser:** `js/sanitizer.js` is a port of Hack Camp's `app/Sanitizer.php`. If the PHP rules change, change the lists at the top to match.
- **Test counts:** the case study's squares come from `tests.groups` in `hack-camp.json`. Update them after running Hack Camp's suite.
