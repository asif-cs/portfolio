# Editing and publishing

Change the text in `portfolio.json` (home page and CV) or `morson-dashboard.json` (case study), then:

1. Run `node build.mjs`. It lists any links still missing an address, and says if the CV is out of date.
2. If it is, run `node build.mjs --cv`.
3. Run `node tests/check.mjs`.
4. Look at the result with `python3 -m http.server 8000`, at http://localhost:8000.

## Publishing

On Vercel, `vercel.json` adds the security headers, and `.vercelignore` leaves out everything visitors don't need.

To upload by hand, copy:

- `index.html`, `morson-dashboard.html`, `404.html` and `asif-rabnawaz-cv.pdf`
- the folders `css/`, `js/`, `fonts/` and `media/vid/`
- from `media/img/`: `portrait-*`, `morson-dashboard-*`, `thumb-*`, `morson-poster.webp`, `qr.svg`, `icon.svg` and `share.jpg`

Once the site has an address, put it in `siteUrl` in `portfolio.json`, so that shared links show a preview image.

## Content

### Projects

Each project is a closed row that opens.

- `line` is the row's text and `year` its dates.
- Its picture is `media/img/thumb-<id>.svg`, 360 by 240. Phones show only the middle 240 by 240, so keep the drawing inside that.
- `tags` are the technologies shown on it.
- An optional `note` appears under its links, but not on the CV.
- To add a screenshot, put this in the project's `media`. For a video, use `"type": "video"`, with an optional `"poster"`.

```json
{ "type": "image", "src": "media/img/x.webp", "alt": "What it shows", "caption": "Optional" }
```

`portfolio-v1`, the old site, has `mock` instead of `demo`. It is a skeleton of the original layout, not its real look, and is all HTML and CSS (`mock` in `build.mjs`, `.mock` in `css/style.css`).

### Cybersecurity

`security.items` holds the coursework, in the same form as projects. Every claim is backed by the reports, so keep it that way. Leave out other people's names, addresses, passwords and the assignments themselves.

### Links and contact

- A link whose address is `#` stays hidden until you give it an `https://` address.
- Visitors reach you through the links in `socials`. To show an email button, add `"email"` to `personalInfo`.

### Skills

- Each skill lists every project, job or course that names it.
- `skills`, on a project or a timeline entry, adds skills that aren't in its `tags`. The build stops if one is not in `skills.groups`.
- `skills.covers` lets one skill stand for several tags, such as SQL for SQLite and MySQL.

### Timeline

- `kind` is `work` or `education`. Entries go newest first, by start date.
- A course can hold what was done on it in `inside`, drawn within its band. Each entry is either `built`, with the id of a project in `project` (or `cybersecurity`), or `work`, such as a placement.
- The CV leaves out the `built` entries and keeps `insideNote`, because it lists the projects already.

### CV

- The PDF is the home page's print layout, so printing the page gives the same thing.
- The degree comes first, then the rest of the timeline, newest first.
- To fit two pages, coursework keeps only its points, and the three oldest projects only their summary (`@media print` in `css/style.css`).

### Case study test counts

The squares come from `tests.groups` in `morson-dashboard.json`. Update them after running Morson Dashboard's own tests.

## Replacing the photo

The original is `media/img/new.jpeg`. A new photo needs all of these made again:

| File in `media/img/` | What it is |
| --- | --- |
| `portrait-1100`, `portrait-2048` | The wide crop |
| `portrait-phone-640`, `portrait-phone-1126` | A taller crop for phones: 1434 by 1826, starting 379 from the left and 0 from the top |
| `portrait-left`, `portrait-right` | The photo's edges, which fill the rest of the opening screen |
| `portrait-mask`, `portrait-mask-phone` | Silhouettes of the person in the wide and phone crops. They keep the light theme's mist off the face and suit |
| `share.jpg` | The preview for shared links, also shown in the README |

## Code

- **Security policy:** adding analytics or an embed means changing `csp` in `build.mjs` and the header in `vercel.json`. The tests fail if the two differ. "Try to break it" (`js/audit.js`) tests the policy in the visitor's browser.
- **Sanitiser:** `js/sanitizer.js` is a port of Morson Dashboard's `app/Sanitizer.php`. If the PHP rules change, change the lists at the top to match, then run `node tests/sanitizer.mjs`. The 5,000 mentioned on the site comes from that test.
- **Working models:** the markup is in `build.mjs` and the behaviour in `js/demos.js`. The case study's model fills in figures the way `JsonApi.php` does.
- **Opening a project:** this closes the others (`only` in `js/site.js`) and scrolls its title to the top. It takes its full height at once and fades in, because resizing the page while it scrolls shakes on phones. Links to a project open it, and printing opens them all.
