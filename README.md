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



`js/portrait-data.js` holds the portrait, already straightened, cut out and tone-mapped.
To use a different photo, replace that file with a new prepared image in the same format.
