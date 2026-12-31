# Silvered Drover

A browser game by Mook Simpson. You are a giant mirror ball loose in an Australian paddock, rolling up everything that got introduced: sheep, horses, cows, foxes, crops and weeds. At nightfall it rises, shakes the lot off and asks if you want to go again.

Play it at https://silvereddrover.vercel.app

## How it's put together

- `index.html` is the whole game. No build step: push to `main` and Vercel puts it live.
- `lib/`, `models/` and `audio/` are the three.js files, the sheep and horse, and the sounds.
- `audio/voice/` holds the whispered lines.
- `src/` holds the working files the page was assembled from, for reference. `src/build.py` also needs the `voiceless` repo beside it, so it won't run on its own here.

Press P in the game for the performance settings.
