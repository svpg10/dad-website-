# S Venkata Siva Prasad Gupta — personal site

A two-page static site: a halftone portrait landing page and an editorial profile.
No build step, no framework. Plain HTML, CSS and JavaScript.

```
website/
├── index.html            landing page: halftone portrait you can erase
├── profile.html          the profile: work, path, schooling, console
├── css/
│   ├── landing.css
│   └── profile.css
├── js/
│   ├── landing.js        WebGL halftone, erase-and-re-collect, touch ripples
│   ├── portrait-data.js  the prepared portrait as a data URL
│   └── profile.js        career line, client notes, contents, console
└── assets/
    ├── favicon.svg
    └── og.png            preview image for link sharing
```

## Run it locally

Double-click `index.html`, or serve the folder:

```
python -m http.server 8000
```

then open http://localhost:8000. Fonts load from Google Fonts, so you need an internet connection.

## Deploy on GitHub Pages

1. Create a new repository on GitHub, for example `venkatasivagupta`.
2. Upload the **contents** of this `website` folder to the repository root
   (so `index.html` sits at the top level, not inside a subfolder).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
5. After a minute the site is live at `https://<your-username>.github.io/<repository-name>/`.

Optional: once you know the live address, change `assets/og.png` in the `og:image` lines of
`index.html` and `profile.html` to the full URL (for example
`https://<your-username>.github.io/<repository-name>/assets/og.png`) so LinkedIn and WhatsApp show the preview image.

## Changing the portrait

`js/portrait-data.js` holds the portrait, already straightened, cut out and tone-mapped.
To use a different photo, replace that file with a new prepared image in the same format.
