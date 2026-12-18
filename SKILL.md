---
name: christmas-card
description: Make an animated Christmas card web page where cartoon performers with your friends' faces dance to a real Christmas song from YouTube, with tap actions and an inside joke. Use when someone asks for a Christmas card, holiday e-card, singing card, face-in-the-hole card or a card with friends' faces on dancers, or names one of the ten template songs (All I Want for Christmas Is You, Last Christmas, Rockin' Around the Christmas Tree, Jingle Bell Rock, Feliz Navidad, Santa Claus Is Comin' to Town, Driving Home for Christmas, Jingle Bells, Silent Night, Aussie Jingle Bells).
---

# Christmas card

A card is one web page. A painted fairground board fills the screen: cartoon performers stand behind it, with your friends' faces in the holes. The real song plays from YouTube below the card, and the cast dances on its beat. Tap things on the card for actions.

There are ten song templates, each with its own scene, cast, moves by section and three tap actions. See `references/songs.md`. A card can also be fully hand-made, like the two cards in `examples/`.

## What to ask for

Ask for anything missing, in one message:

1. **Who it is for**, and who it is from. One name, or a few (one card can go to several people with `?to=Name`).
2. **The song.** One of the ten templates, or another song: then pick the closest scene and write moves for it.
3. **Photos, and who is who.** One face per cast member. Say which person plays which role (for example "Sam is the lead singer").
4. **One inside joke** for the joke sign: a short label and the line it shows. Something only their group would get.
5. **Where it goes.** A path on their own site (and which repo deploys it), or one HTML file to send.

## Steps

1. **Faces.** Run `scripts/faces.py hole <photos> --out <private folder>/faces` and look at `preview.jpg`. Put the faces in cast order (`references/songs.md` lists each cast).
2. **Sync.** You cannot hear the song, so the person taps along: give them `scripts/tapsync.html` (open it from `python3 -m http.server`). It prints `bpm`, `offset` and `sections`. Without it, use the template's tempo and an offset of 0, and say the moves may drift off the beat.
3. **Config.** Add an `engine` card to the config (`references/pipeline.md` shows every field): template, names, video ID, sync, faces, joke. Add `songPatch` to change moves, colours or hats.
4. **Build.** `python3 scripts/build.py <config>`.
5. **Check.** `node scripts/check.mjs <out> <path> --shots <folder>`. Fix every failure. Look at the screenshots on both screens. Then `--og <path>=<seconds>` for a share image.
6. **Host.** Show the person the card first. Ask before you push, deploy or send anything. On Cloudflare Pages, add a `noindex` header for the path (`references/pipeline.md`, step 6).

For a hand-made card, copy `examples/snowglobe.html` or `examples/bush.html`, change the scene, and use `faces.py cutout` for heads with hair. These are big files: plan the scene, the moves for each part of the song and the tap actions before you draw.

## Rules

- **Photos stay private.** Keep photos, faces and personal names in a private folder or repo. Put nicknames and in-jokes in the config's `private` list: the build stops if one reaches the public maker or the zip.
- **YouTube stays as it is.** The player stays visible and at least 200 x 200. Never download or re-host the song. If YouTube will not load, the card plays its stand-in beat. Never try to get round a block.
- **No real stars.** The performers are generic cartoons with the friends' faces. Do not draw or name a real singer as a performer: credit the artist only as the source of the song.
- **Ask before anything goes public.** Show the card, then ask before you push, deploy or send it.

## Files

| File | What it is |
| --- | --- |
| `engine/card.html` | The real-card template. The build fills in the engine and the config. |
| `engine/cards.js` | The board, performers, moves, scenes and tap actions. |
| `engine/songs.js` | The ten templates. Run `node scripts/songs_md.mjs` after you change it. |
| `engine/music.js` | The stand-in beat, made in the browser, and the tap sounds. |
| `engine/clock.js` | Follows the YouTube player's time. |
| `engine/maker.html` | The card maker: try any template with your photos in the browser. |
| `scripts/build.py` | Builds every card in a config. |
| `scripts/faces.py` | Face crops for the holes, or cut-out heads. |
| `scripts/tapsync.html` | Tap along to find the beat of a video. |
| `scripts/check.mjs` | Checks built cards in headless Chrome. |
| `examples/` | Two hand-made cards (a snow globe and the Tasmanian bush) and a sample config. |
| `references/songs.md` | The ten templates: cast, moves, tap actions, sync notes. |
| `references/moves.md` | Every move, prop, particle and sound, and how to add more. |
| `references/pipeline.md` | Faces, sync, config, checks and hosting in detail. |

Needs Python 3 with `mediapipe opencv-python-headless pillow` for faces, and Node with Playwright for checks. Without them, the card maker page (`engine/maker.html`) still works in any browser: photos stay on that device.
