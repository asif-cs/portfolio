# Portfolio

A static site with no dependencies. The home page's content is in `portfolio.json`, the case study's in `morson-dashboard.json`.

    node build.mjs                 # after editing either file, rewrites index.html, morson-dashboard.html and 404.html
    node build.mjs --cv            # also rebuilds the CV PDF (needs Chrome). The build says when this is due
    python3 -m http.server 8000    # preview at http://localhost:8000
    node tests/check.mjs           # checks links, policies, working parts, and the layout at 15 screen sizes (needs Chrome)
    node tests/sanitizer.mjs       # compares the sanitiser with Morson Dashboard's PHP (needs PHP, Chrome and ../morson-dashboard)

To publish, upload the three HTML files, the CV PDF, `css/`, `js/`, `fonts/`, `media/vid/` and the images the pages use in `media/img/`
(`portrait-*`, `morson-dashboard-*`, `thumb-*`, `morson-poster.webp`, `qr.svg`, `icon.svg`, `share.jpg`). On Vercel, `vercel.json` adds the security headers, and `.vercelignore` leaves out everything else.

- **Links:** any link whose URL is `#` stays hidden until you give it an `https://` address. The build lists what is missing. A project's optional `note` appears under its links, but not on the CV.
- **Real screenshots or video:** add them to a project's `media`:
  `{ "type": "image", "src": "media/img/x.webp", "alt": "What it shows", "caption": "Optional" }`.
  Use `"type": "video"` for video, with an optional `"poster"`.
- **siteUrl:** set this to your domain so shared links show a preview image.
- **Hero photo:** the original is `media/img/new.jpeg`. `portrait-*` are its crops, a taller one for phones (1434 by 1826, starting 379 from the left and 0 from the top), and `portrait-left` and `portrait-right` are its edges, which fill the rest of the hero. `portrait-mask` and `portrait-mask-phone` are silhouettes of the person in the wide and phone crops: they keep the light theme's mist off the face and suit. A new photo needs all of them made again, and `share.jpg`.
- **CV:** the PDF is the home page's print layout, so printing the page gives the same thing. The degree comes first, then the rest of the timeline, newest first.
- **Skills:** a skill lists every project, job or course that names it. A project's `tags` are the technologies shown on it. `skills`, on a project or a timeline entry, adds the rest, and the build stops if one is not in `skills.groups`. `skills.covers` lets one skill stand for several tags, such as SQL for SQLite and MySQL.
- **Security policy:** the page only runs its own files, and Trusted Types lets only `js/sanitizer.js` turn text into HTML. "Try to break it" (`js/audit.js`) tests this in the visitor's browser. Adding analytics or an embed means changing `csp` in `build.mjs` and the header in `vercel.json`.
- **Contact:** visitors reach you through the links in `socials`. To show an email button, add `"email"` to `personalInfo`.
- **Project models:** markup is in `build.mjs`, behaviour in `js/demos.js`. The case study's working model fills in figures the way `JsonApi.php` does. The font is Jost, an open typeface in the style of Futura (SIL Open Font Licence).
- **Sanitiser:** `js/sanitizer.js` is a port of Morson Dashboard's `app/Sanitizer.php`. If the PHP rules change, change the lists at the top to match, then run `tests/sanitizer.mjs`. The 5,000 on the page comes from that test.
- **Projects:** each is a closed row that opens. `line` is the row's text, `year` its dates, and `media/img/thumb-<id>.svg` (360 by 240) its picture. Phones show the middle 240 by 240, so keep the drawing inside that. Opening one closes the others (`only` in `js/site.js`) and scrolls its title to the top. It takes its full height at once and fades in, because resizing the page while it scrolls shakes on phones. Links to a project open it, and printing opens them all.
- **Cybersecurity:** `security.items` holds the coursework, in the same form as projects. Every claim is backed by the reports, so keep it that way: leave out other people's names, addresses, passwords and the assignments themselves. On the CV it keeps only its points, and the three oldest projects only their summary, so that it fits two pages (`@media print` in `css/style.css`).
- **Old site:** `portfolio-v1` has `mock` instead of `demo`: a skeleton of the original layout, not its real look. It is all HTML and CSS (`mock` in `build.mjs`, `.mock` in `css/style.css`).
- **Timeline:** `kind` is `work` or `education`. Entries go newest first, by start date. A course can hold what was done on it in `inside`, drawn within its band: `built` entries, each with the id of a project in `project` (or `cybersecurity`), or `work`, such as a placement. The CV leaves out the `built` ones and keeps `insideNote`, because it lists the projects already.
- **Test counts:** the case study's squares come from `tests.groups` in `morson-dashboard.json`. Update them after running Morson Dashboard's suite.
