# Sunnyplot Garden

A calm, original gardening game — an entry for the make.fun bounty
`best-gardening-game-20261201-2200`.

Plant seeds in three garden beds, water them, watch them grow through
several stages, harvest what's ripe, and sell it at market. Each season
favours different crops, rain waters every bed for free, and a Harvest
Festival comes every 28 days.

## Play

- Click a seed row (or keys 1–5) to pick seeds, click an empty plot to plant.
- Tools: **Q** plant, **W** water, **E** harvest, **R** clear. **Space** ends the day.
- **M** mutes the sound, **H** shows help.
- Watered crops grow each day; dry ones barely grow. In-season crops grow
  1.5× faster; winter slows everything but Moonberry.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests: plain static files under `game/`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.
