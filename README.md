# Portfolio

A static site with no dependencies. All the content is in `portfolio.json`.

    node build.mjs                 # after editing portfolio.json, rewrites index.html
    python3 -m http.server 8000    # preview at http://localhost:8000

To publish, upload `index.html`, `css/`, `js/`, `fonts/` and the images the page uses in `media/img/`
(`portrait-*`, `morson-poster.webp`, `qr.svg`, `icon.svg`, `share.jpg`), plus `media/vid/`.

- **Links:** any link whose URL is `#` stays hidden until you give it an `https://` address. The build lists what is missing.
- **Real screenshots or video:** add them to a project's `media`:
  `{ "type": "image", "src": "media/img/x.webp", "alt": "What it shows", "caption": "Optional" }`.
  Use `"type": "video"` for video, with an optional `"poster"`.
- **siteUrl:** set this to your domain so shared links show a preview image.
- **CV:** printing the page, or "Print my CV", produces a CV layout.
- **Security policy:** the page only runs its own files. Adding analytics or an embed means changing `csp` in `build.mjs`.
- **Contact:** visitors reach you through the links in `socials`. To show an email button, add `"email"` to `personalInfo`.
- **Project models:** markup is in `build.mjs`, behaviour in `js/demos.js`. The font is Geist (SIL Open Font Licence).
