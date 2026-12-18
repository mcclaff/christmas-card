# Christmas card

A Claude skill that makes a Christmas card as a web page. Cartoon performers stand behind a painted fairground board with your friends' faces in the holes, and they dance to a real Christmas song that plays from YouTube under the card. Tap things on the card to see what happens. On the Aussie card, the kookaburra laughs and the esky lid flips open.

You can try it without installing anything at [claff.co/cards](https://claff.co/cards). That page plays a homemade beat instead of the record, and your photos stay in your browser.

## Install

In claude.ai, download [christmas-card.zip](https://claff.co/cards/christmas-card.zip). Then open Settings, then Capabilities, then Skills, and upload it.

In Claude Code:

```bash
git clone https://github.com/mcclaff/christmas-card ~/.claude/skills/christmas-card
```

## Use it

Tell Claude who the card is for and pick a song. Attach your photos and say who is who. Add an inside joke for the joke sign if you have one. Claude crops the faces, builds the card as one HTML file and checks it in a browser. Claude can't hear the song, so you tap along to it once in `scripts/tapsync.html`, and that puts the moves on the beat.

## The ten songs

| Song | Scene |
| --- | --- |
| All I Want for Christmas Is You | A rooftop ice rink in a snowy city |
| Last Christmas | A mountain chalet with a keytar |
| Rockin' Around the Christmas Tree | A fifties sock hop |
| Jingle Bell Rock | A town square with a bandstand |
| Feliz Navidad | A plaza at sunset, with a piñata |
| Santa Claus Is Comin' to Town | Kids in pyjamas and a naughty-or-nice meter |
| Driving Home for Christmas | A car stuck in snowy traffic |
| Jingle Bells | A one-horse open sleigh |
| Silent Night | Carollers with candles outside a church |
| Aussie Jingle Bells | A ute on a red dirt road through the gums |

`references/songs.md` has the cast, the moves for each section and the tap actions for each song.

## What's in here

- `SKILL.md` is what Claude follows.
- `engine/` holds the card itself: the board, the performers, the ten scenes, the stand-in beat and the YouTube clock.
- `scripts/` holds the build, the face crop, the tap-along sync page and the browser check.
- `examples/` has two hand-made cards (a snow globe and the Tasmanian bush) and a sample config.
- `references/` covers every move, prop and sound, and the steps from photos to a hosted card.

The face crop needs Python 3 with `mediapipe`, `opencv-python-headless` and `pillow`. The check needs Node with Playwright.

## Ground rules

The song plays in YouTube's own player, which stays visible on the page. The skill never downloads or re-hosts music. The performers are cartoons, not the artists. Songs belong to their writers and labels, except Jingle Bells and Silent Night, which are in the public domain.

## License

The code and docs are under the MIT License: see `LICENSE`. The license does not cover the songs, which belong to their writers and labels.
