# From photos to a hosted card

## 1. Faces

Two kinds of face, for two kinds of card:

- **Holes (engine cards).** `scripts/faces.py hole photo.jpg --out cards/faces` crops each face, left to right, into an oval that fills a hole on the board. It stands tilted faces upright. Copy the printed `faces` lines into the card's config in cast order, and drop or reorder lines to match who plays which role.
- **Cut-outs (bespoke cards).** `scripts/faces.py cutout photo.jpg --out cards/heads` cuts each head out of the background (face, hair, ears, no neck) and prints the `HEADS` lines for `common.js`. Add `--hair left=0.4` to keep long hair below the chin for one head. Give the heads to a bespoke page with `"heads": { "left": "heads/left.webp", ... }`.

Always open `preview.jpg` before you build. If a face sits too high or too small in its hole, set `y` (card units, plus moves it down), `x` or `s` (zoom, 1 is the default) in its config line. Build, look and build again: a build takes a second.

Photos are personal. Keep them, and the faces made from them, in a private folder or repo. Never put them in a public zip or a public page that is not the card itself.

## 2. Beat sync

The card turns the video's clock into beats: `beat = (t - offset) * bpm / 60`.

1. Open `scripts/tapsync.html` from a local server (`python3 -m http.server`), paste the YouTube link and play.
2. Tap Space on every beat for 20 to 30 seconds, starting on a downbeat. Press 1 to 5 at the start of each section (intro, verse, chorus, bridge, outro).
3. Copy the `bpm`, `offset` and `sections` it prints into the card's config. Under 50 ms of spread is tight enough.

`sections` is a list of `[seconds, name]`. Each name must be a section in the song's `moves`, or the cast stands still. Without `sections`, the card loops the template's form from the offset. For a song with a free-time intro (like All I Want for Christmas Is You), tap from the first band downbeat: before the offset the cast sways in the first section's moves.

Some recordings change tempo. Tap along near the end of the song too: if the spread goes over 50 ms, the tempo moves, so time the card to the part you tapped.

## 3. YouTube rules

The real song plays in the visible YouTube player, below the card. Keep it that way:

- The player stays visible and at least 200 x 200 pixels. Never hide it, cover it or shrink it.
- Never download, record or re-host the audio or video.
- If YouTube will not load (blocked network, embedding off), the card falls back to the stand-in beat. Do not try to get round a block.
- Use the artist's official upload where there is one.

## 4. Build

`python3 scripts/build.py cards/cards.json` writes each card to `<out>/<path>/index.html` as one self-contained file. The config holds:

```json
{
  "site": "https://example.com",
  "out": "../public",
  "private": ["Words that must never go public, like nicknames"],
  "cards": [
    { "kind": "engine", "path": "sam", "song": "square", "to": "Sam", "from": "Jo",
      "greeting": "Merry Christmas Sam!",
      "video": "YOUTUBE_ID", "bpm": 119.8, "offset": 1.42,
      "sections": [[0, "intro"], [5.4, "verse"], [37.5, "chorus"]],
      "faces": [{ "file": "faces/face2.webp", "x": 0, "y": 3, "s": 1.1 }, null, { "file": "faces/face1.webp" }],
      "joke": { "label": "Jo's eggnog", "say": "Two cups and Jo sang the whole song twice" },
      "songPatch": { "moves": { "chorus": ["kick+clap", "jump+strum", "kick+clap"] } },
      "og": "og/sam.jpg", "description": "Press play." },
    { "kind": "bespoke", "path": "globe", "page": "src/snowglobe.html", "common": "src/common.js",
      "heads": { "left": "heads/left.webp", "middle": "heads/middle.webp", "right": "heads/right.webp" } },
    { "kind": "maker", "path": "cards", "zip": "christmas-card.zip" }
  ]
}
```

- `songPatch` changes any field of the template for this card only: moves, cast colours, hats, tempo.
- `null` in `faces` leaves that hole empty ("their face goes here").
- The name in the address wins: `?to=Kim` changes the greeting, so one card can go to a few people.
- `--only sam globe` builds only those paths.

## 5. Check

`node scripts/check.mjs <out> sam globe --shots shots` opens each card on a laptop and a phone screen. It fails a card on any script error, a card that does not fit the first screen, a player under 200 x 200 or above the fold, or under 50 frames a second. It also clicks every tap target. Look at the screenshots too.

`--og sam=30` saves a 1200 x 630 share image of the card 30 seconds in. Copy it to the file named in the card's `og`, and build again, so link previews show the card.

## 6. Host

Any static host works: each card is one HTML file. For a site on Cloudflare Pages with an `out` of `public`:

1. Build into `public/<path>/` and commit the built files with the config and sources.
2. Add `X-Robots-Tag: noindex` for each card path in `public/_headers`, so personal cards stay out of search.
3. Push. Pages deploys in about a minute. Open the live link and press play once before you send it.

Send the link with `?to=Name` if one card goes to more than one person.
