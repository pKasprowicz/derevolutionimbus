# De revolutionimbus

An illustrated, interactive compendium of orbital mechanics and of the astronomy of life on Earth.
Read it online: <https://pkasprowicz.github.io/derevolutionimbus/>

It is a static website: plain HTML, CSS and JavaScript, with no build step and no third-party libraries.

## Contents

- **Orbital mechanics:** history, Kepler's laws, gravity and two bodies, orbital elements, manoeuvres,
  Earth satellites, three-body motion, a live Solar System.
- **The sky and life on Earth:** celestial sphere, the Sun's path, seasons, time and calendars, the Moon,
  eclipses, tides, planets, meteors/comets/aurora, atmospheric optics.
- **Reference:** glossary, constants, formulas and sources.

## Run it locally

Open `docs/index.html` in a browser, or serve the folder:

```
python -m http.server -d docs 8000
```

## Publishing with GitHub Pages

The site lives in `docs/`. In the repository settings choose **Pages → Deploy from a branch**,
branch `main`, folder `/docs`.

## Layout

| Path | Content |
|---|---|
| `docs/*.html` | one chapter per page, with its simulations at the bottom of the file |
| `docs/js/core.js` | navigation, formula renderer, simulation framework, drawing helpers, world map |
| `docs/js/astro.js` | Kepler solver, Sun, Moon and planet positions, insolation |
| `docs/css/style.css` | styles, light and dark |

## Way of working

GitFlow: `main` holds releases, `develop` collects finished work, changes are made on short-lived branches.
Versions follow [SemVer](https://semver.org): a new chapter or simulation is a minor release, a correction is a patch.
The current version is in `VERSION`, the history in `CHANGELOG.md`.

## Sources and rights

Text, diagrams, simulations and code were written for this project; no third-party images or libraries are included.
Planetary elements come from JPL's "Approximate Positions of the Planets", eclipse data from NASA GSFC
(predictions by Fred Espenak).

No licence has been chosen yet.
