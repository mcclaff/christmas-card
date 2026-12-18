# Moves, props and tap actions

Everything here lives in `engine/cards.js`. The board is 480 x 360 card units. The frame is 14 units wide, the greeting takes the top left (x 14 to 300, y 14 to 64) and the sign-off takes the bottom right.

## How a move works

Each section of a song gives each cast member one move, written `body+arms`, for example `step+clap`. Every frame, the engine calls the body move and the arms move with the beat:

```js
q = { beat, b, p, inBar, bar, meter, t, i, prop }
// beat: beats since the downbeat (a float)   b: whole beats   p: 0..1 inside the beat
// inBar, bar, meter: where in the bar         t: seconds      i: cast index   prop: what they hold
```

A body move returns any of `{ x, y, rot, sx, head, kl, kr }`: a shift in card units, a lean in degrees, a horizontal flip (`sx` -1 shows their back), a head tilt and a knee lift (0 to 1) for each leg.

An arms move returns `{ L: [a1, a2], R: [a1, a2] }`. `a1` swings the upper arm out from hanging straight down (90 points sideways, 180 points up). `a2` bends the elbow; a negative bend crosses the body. The engine smooths every value, so a move can jump.

## Body moves

| Move | What it does |
| --- | --- |
| `idle` | Breathes. |
| `bob` | Dips on every beat. |
| `sway` | Rocks side to side over two beats. |
| `step` | Steps side to side, one knee up on each beat. |
| `hip` | Hip sway, head the other way. |
| `jump` | Jumps on the beat. |
| `kick` | Kicks one leg, then the other. |
| `march` | Marches on the spot. |
| `shimmy` | Fast shoulder shake. |
| `twirl` | Turns round every other bar and steps in between. |
| `rock` | Slow rock over a whole bar, for ballads. |
| `bounce` | Small seated bounce. |
| `lean` | Leans into the beat, for seated cast. |

## Arms moves

| Move | What it does |
| --- | --- |
| `hold` | The rest pose for the prop they hold. |
| `sing` | One hand to the mouth and out again. |
| `snap` | Finger snaps on beats 2 and 4. |
| `clap` | Claps on the beat. |
| `raise` | Both arms up, swaying. |
| `cheer` | Both arms up, pumping. |
| `wave` | Waves one hand. |
| `point` | Points up, one hand then the other, a bar each. |
| `strum` | Strums a guitar. |
| `keys` | Plays a keytar. |
| `shake` | Shakes maracas or bells. |
| `guiro` | Scrapes a güiro. |
| `candle` | Holds a candle up, swaying slowly. |
| `heart` | Makes a heart shape over the head. |
| `list` | Reads a scroll. |
| `steer` | Holds the steering wheel. |
| `drum` | Drums on the steering wheel. |
| `wag` | Wags a finger. |
| `sleep` | Hands under the cheek. |
| `handjive` | Hand jive in front of the chest. |
| `jive` | Partner jive: the outer arm swings out. |

## One-off actions

`act(i, name, seconds, arms)` plays an action on cast member `i`, over the dance. Use them in tap actions.

`spin` turns around, `hop` jumps, `fly` floats up, `tumble` falls back and up, `kissL` and `kissR` lean in to a neighbour, `look` turns the head. The optional `arms` names an arms move to use during it.

## Cast

Each cast member is `{ role, x, y, s, top, trim, bottom, skirt, hat, hatc, prop, seated, pyjamas }`:

- `x`, `y`: where the feet are. `s`: size (1 is the lead; 0.8 to 0.9 for back rows).
- `top`, `trim`, `bottom`: colours. `skirt`, `pyjamas`, `seated`: true or false.
- `hat`: `santa`, `beanie`, `akubra` or `bow`, with `hatc` for its colour.
- `prop`: `mic`, `stand` (a mic stand), `guitar`, `keytar`, `maracas`, `bells`, `guiro`, `candle`, `scroll` or `wheel`.

Faces go in cast order. With three cast members, the middle one in the list is face 1 in the card maker.

## Tap actions

A scene marks things to tap with `data-tap="id"` and handles them in its `tap(id)`. The scene API `A` gives:

- `A.burst(type, x, y, n, opts)`: particles. Types: `dot`, `glitter`, `confetti`, `heart`, `note`, `lolly`, `puff`, `ice`, `box`, `spark`, `ha`. Options: `color` (one or a list), `vx`, `vy`, `g` (gravity), `life`, `drag`, `s` (size), `grow`.
- `A.sfx(name)`: `pop`, `chime`, `high`, `horn`, `boom`, `bells`, `laugh`, `whoosh` or `neigh`. Sounds play once the page has had a tap.
- `A.act(i, name, seconds, arms)`, `A.perfs()`, `A.t` (seconds), `A.song`, `A.el(tag, attrs, parent)`, `A.bg`, `A.fg`, `A.rig` (the whole stage, to shake or tilt it).

Every card also has two free actions: tap a performer and they spin, and tap the joke sign for its message.

## The joke sign

An engine card can carry one sign for an inside joke: `"joke": { "label": "Jo's eggnog", "say": "Two cups and Jo sang the whole song twice", "x": 408, "y": 100, "fx": "note", "sound": "laugh" }`. Tap it and the message shows in a speech bubble for four seconds, with a burst of `fx` and the `sound`. The default spot, top right, is clear of faces in all ten scenes. Keep `say` under about 90 characters.

## Adding a move or a scene

- A new move: add a function to `BODY` or `ARMS` in `engine/cards.js` that returns the shape above. Use `q.p` for things that happen on every beat and `q.inBar` for things once a bar. Test it with the card maker and `?at=BEAT` to freeze it.
- A new scene: add a function to `SCENES` with the scene id. It gets `(A, snow)`, draws into `A.bg` and `A.fg` with plain SVG, calls `snow(n)` for snow, and returns `{ tick(t, dt, q), tap(id) }`. Keep faces clear: the heads sit about 160 units above the feet.
- A new song: add an entry to `engine/songs.js` with a scene, cast, moves for each section and three taps, then run `node scripts/songs_md.mjs`.
