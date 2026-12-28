# defter

The personal site of Yunus Emre Durak.

**[yunusemredurak.com.tr](https://yunusemredurak.com.tr)**

## How it works

One ray-marched WebGL2 shader fills the background. It opens on a black hole, turns into a different object in every section (star, ringed planet, spiral galaxy, pulsar, Earth, wormhole) and collapses back into a black hole at the end.

- Every object is a set of numbers for the same shader, so scrolling blends one into the next. The sets and camera positions are at `views` in `ufuk/ufuk.js`.
- Around the black hole, light paths are bent step by step. The stars behind it are real, 5,044 of them.
- Resolution drops by itself on slower graphics cards.
- With reduced motion turned on the scene stays still. Without WebGL2 the page works as plain text and images.
- Turkish and English, switched in place.

## Files

```
index.html           the whole page
ufuk/ufuk.js         language, scrolling, project slider, scene
ufuk/golge.js        the shader
ufuk/ufuk.css        styles
ufuk/album/          photos, listed in album.json; the section stays hidden while the list is empty
ufuk/lisanslar/      licences of the fonts and star data
assets/deniz/        project screenshots
kenar/               Harâbât, personal writing
yazilar/             essays, not linked until there is one
404.html             shares css/site.css, js/app.js and js/scene.js with yazilar/
hakkinda.html        old address, forwards to the home page
isler.html           old address, forwards to Projects
```

## Run it

No build step. Any static server in this folder is enough.

```bash
npx http-server . -p 8080 -c-1
```

Hosted on GitHub Pages. The domain is set in `CNAME`.
