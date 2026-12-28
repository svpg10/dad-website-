<div align="center">

# S Venkata Siva Prasad Gupta — personal site

<p><img src="https://img.shields.io/badge/HTML-1f2937?style=flat-square" alt="HTML"> <img src="https://img.shields.io/badge/CSS-1f2937?style=flat-square" alt="CSS"> <img src="https://img.shields.io/badge/JavaScript-1f2937?style=flat-square" alt="JavaScript"></p>

</div>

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

---

<div align="center">
<sub>Built by <a href="https://github.com/svpg10">SVPG</a> · <a href="https://svpg.vercel.app">Portfolio</a> · <a href="https://www.linkedin.com/in/svpg-vlsi">LinkedIn</a></sub>
</div>
