# defter

The personal site of Yunus Emre Durak. A résumé told as a dive through a night sea.

**[yunusemredurak.com.tr](https://yunusemredurak.com.tr)**

## How it works

Scrolling plays one continuous shot. A dolphin leaps under the stars, dives through falling code into a sunken city, passes the projects on giant screens (swipe sideways), swims through a vault door as it unlocks, and leaps back out to the stars. It carries the constellation Delphinus and it is a door at any moment. Open it and you are in Harâbât, a quieter literary room that is not listed in the navigation.

- Camera, dolphin and text all follow one spring-smoothed playhead, so stopping glides to rest.
- Each line of text has its own moment and place, set in `data-an`.
- Without WebGL, or with reduced motion turned on, a plain version of the page is shown.
- Turkish and English, switched in place.

## Files

```
index.html           the whole portfolio
css/deniz.css        its styles
js/deniz/ana.js      language, scrolling, project slider, start-up
js/deniz/sahne.js    the Three.js scene, camera path and render passes
js/deniz/cizim.js    the shaders
js/deniz/sehir.js    the sunken city, screens and vault door
js/deniz/yunus.js    the dolphin
assets/deniz/        project screenshots
vendor/              Three.js, reduced to the classes in use
kenar/               Harâbât: a ruined basalt arcade (index) and a well you fall down as you read (sevda), drawn by js/harabat.js, js/kenar.js and css/kenar.css
yazilar/             writing, not linked until there is an essay
404.html             shares css/site.css, js/app.js and js/scene.js with yazilar/
hakkinda.html        old address, forwards to the About section
isler.html           old address, forwards to Projects
```

## Run it

No build step. Any static server in this folder is enough.

```bash
npx http-server . -p 8080 -c-1
```

Hosted on GitHub Pages. The domain is set in `CNAME`.
