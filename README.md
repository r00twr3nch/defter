# defter

The personal site of Yunus Emre Durak. A résumé told as a trip through a night sky.

**[yunusemredurak.com.tr](https://yunusemredurak.com.tr)**

## How it works

Scrolling plays one continuous flight. One cloud of particles changes shape along the way: a river of stars, a code rain, the words “Kur.” and “Boz.” (build, break), one figure per project (swipe sideways), a scanned network globe, and the river again. A dolphin made of stars swims beside you the whole way. It carries the constellation Delphinus and it is a door at any moment. Open it and you are in Harâbât, a quieter literary room that is not listed in the navigation.

- Camera, particles and text all follow one spring-smoothed playhead, so stopping glides to rest.
- Each line of text has its own moment and place. Security terms hang from the globe.
- Particles dim behind text, so the writing stays readable.
- Without WebGL, or with reduced motion turned on, a still version of the page is shown.
- Turkish and English, switched in place.

## Files

```
index.html        the whole portfolio
css/site.css      its styles
js/app.js         language, menu, project slider, start-up
js/scene.js       the Three.js scene and shaders
js/shapes.js      the shapes the particles take
js/atlas.js       the 28 constellations around it
js/film.js        the scroll timeline: playhead, chapter times, text placement
vendor/           Three.js, reduced to the classes in use
kenar/            Harâbât: a ruined basalt arcade (index) and a well you fall down as you read (sevda), drawn by js/harabat.js, js/kenar.js and css/kenar.css
yazilar/          writing, not linked until there is an essay
hakkinda.html     old address, forwards to the About section
isler.html        old address, forwards to Projects
```

## Run it

No build step. Any static server in this folder is enough.

```bash
npx http-server . -p 8080 -c-1
```

Hosted on GitHub Pages. The domain is set in `CNAME`.
