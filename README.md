# Asif Rabnawaz: portfolio

My portfolio site: the software I've built, my cybersecurity coursework, and my CV. It's plain HTML, CSS and JavaScript, with no frameworks and no packages to install.

![The top of the site: my name and a short introduction beside my photo](media/img/share.jpg)

I'm a computer science and cybersecurity graduate with a First from the University of Salford, looking for a software development or cybersecurity role. [LinkedIn](https://www.linkedin.com/in/muhammad-asif-rabnawaz/) is the best place to reach me, and [my CV is here](asif-rabnawaz-cv.pdf).

## What's on the site

- **Projects you can try.** Several have a small working model on the page. You can plan a network, run an SQL injection against a sample database, or change a piece of digital evidence and see how that's detected.
- **A case study** of [Morson Dashboard](https://github.com/asif-cs/morson-dashboard), a slide builder and player for office screens. It includes a panel where you can attack the code that cleans the slides.
- **A security check you can run yourself.** A button asks your browser to break the site's own security policy, then reports what happened.
- **A timeline, my skills** and where I used each one, and a two-page CV.

## How it works

- **Content is kept apart from code.** The text is in two JSON files. [`build.mjs`](build.mjs) turns them into finished HTML pages, so the text is there before any JavaScript runs.
- **The security policy is strict.** Pages load only the site's own files, inline scripts are blocked, and Trusted Types lets only [`js/sanitizer.js`](js/sanitizer.js) turn text into HTML.
- **The CV is the same page.** The PDF is the home page's print layout, so the site and the CV share the same content.
- **It adapts to the visitor.** There are dark and light themes and layouts from small phones to large monitors, and it respects the reduced-motion setting. The content can be read without JavaScript, though the models need it.

## Run it

You need [Node.js](https://nodejs.org) (I use version 24) to build the pages, and Python 3 or any other local web server to view them.

```sh
git clone https://github.com/asif-cs/portfolio.git
cd portfolio
node build.mjs                 # turns the JSON files into the HTML pages
python3 -m http.server 8000    # then open http://localhost:8000
```

`node build.mjs --cv` also rebuilds the CV, which needs Chrome.

## Test it

```sh
node tests/check.mjs
```

This runs the site in Chrome. It checks the links, the security policy, the working models, and the layout of every page at 15 screen sizes.

```sh
node tests/sanitizer.mjs
```

The sanitiser is a JavaScript port of Morson Dashboard's PHP. This test puts 5,000 random slides through both and expects identical results, then checks that 5,000 broken ones come out safe from each. It needs Chrome, PHP and a copy of [Morson Dashboard](https://github.com/asif-cs/morson-dashboard) in the folder next to this one.

## Where things are

| Path | What it holds |
| --- | --- |
| `portfolio.json` | The home page's content, and the CV's |
| `morson-dashboard.json` | The case study's content |
| `build.mjs` | Turns both into `index.html`, `morson-dashboard.html` and `404.html` |
| `css/style.css` | All the styles, including both themes and the CV's print layout |
| `js/` | The theme switch, the working models, the sanitiser and the security check |
| `tests/` | The two tests above |
| `vercel.json` | Security headers for hosting on Vercel |
| [`docs/editing.md`](docs/editing.md) | How to change the content, replace the photo and publish |

Don't edit the HTML files directly, because the next build replaces them.

## Credits

The font is [Jost](https://indestructibletype.com/Jost.html), used under the SIL Open Font Licence.
