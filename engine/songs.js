/* The ten Christmas card templates. One entry per song.
   Music:  bpm, key, meter, style, form, prog (chords per bar) and, for public-domain tunes, mel.
   Stage:  scene (drawn in cards.js), cast (where each performer stands and what they wear and hold),
           moves (per section: one 'body+arms' move for each cast member) and taps (scene actions).
   Docs:   idea, real (how to sync it to the real recording) and ytq (a YouTube search).
   Tempos and keys come from Wikipedia, Hooktheory, AcousticBrainz and karaoke-version.com listings
   (December 2026). Measure the real recording before you sync a real card to it. */
(() => {
const G = '#f4c84f', RED = '#c8243a', CREAM = '#fff3dc';
window.SONGS = [
{
  id: 'rink', title: 'All I Want for Christmas Is You', artist: 'Mariah Carey', year: 1994,
  bpm: 150, key: 'G major', meter: 4, style: 'pop',
  idea: 'Three singers on a rooftop ice rink in a snowy city. The lead hits the high note and a giant bauble bursts into glitter.',
  real: 'Free-time piano and voice for about the first 50 seconds, then the band at 150 BPM. Keep the cast swaying in the intro and start the dancing on the first band downbeat.',
  ytq: 'Mariah Carey All I Want for Christmas Is You official video',
  form: [
    { n: 'intro', bars: 4, p: 'I', l: 'c', s: 'pad' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbce' },
    { n: 'chorus', bars: 8, p: 'B', l: 'dbcea' }
  ],
  prog: { I: ['G', 'Em', 'C', 'D'], A: ['G', 'G', 'Em', 'Em', 'C', 'Cm', 'G', 'D'], B: ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D'] },
  scene: 'rink',
  cast: [
    { role: 'Backing singer', x: 122, y: 318, s: .88, top: '#d9dde6', trim: '#8f9bb3', bottom: '#2b3350', skirt: true, hat: 'santa' },
    { role: 'Lead singer', x: 240, y: 322, s: 1, top: RED, trim: '#fff', bottom: '#7a0f20', skirt: true, hat: 'santa', prop: 'mic' },
    { role: 'Backing singer', x: 358, y: 318, s: .88, top: '#d9dde6', trim: '#8f9bb3', bottom: '#2b3350', skirt: true, hat: 'santa' }
  ],
  moves: {
    intro: ['sway+hold', 'sway+sing', 'sway+hold'],
    verse: ['step+snap', 'bob+sing', 'step+snap'],
    chorus: ['step+clap', 'bob+raise', 'step+clap']
  },
  taps: [
    { id: 'bauble', label: 'The giant bauble', does: 'The lead hits the high note and the bauble bursts into glitter.' },
    { id: 'skater', label: 'The skater', does: 'A skater spins across the rink.' },
    { id: 'city', label: 'The city', does: 'Windows light up across the skyline.' }
  ]
},
{
  id: 'chalet', title: 'Last Christmas', artist: 'Wham!', year: 1984,
  bpm: 107, key: 'D major', meter: 4, style: 'synth',
  idea: 'A duo in eighties ski jackets in a mountain chalet, one on keytar. Tap the heart and it passes from one to the other.',
  real: 'Steady 107 BPM from the first synth chord. Sleigh bells run all the way through, so every beat is easy to hear.',
  ytq: 'Wham! Last Christmas official video',
  form: [
    { n: 'intro', bars: 4, p: 'A', l: 'ce' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbcea' },
    { n: 'chorus', bars: 8, p: 'A', l: 'dbcea' }
  ],
  prog: { A: ['D', 'Bm', 'Em', 'A'] },
  scene: 'chalet',
  cast: [
    { role: 'Keytar player', x: 168, y: 324, s: 1, top: '#2f7fd1', trim: '#f2f2f2', bottom: '#20232e', hat: 'beanie', hatc: '#e8463f', prop: 'keytar' },
    { role: 'Singer', x: 318, y: 324, s: 1, top: '#f2a33a', trim: '#7b3fa0', bottom: '#20232e', hat: 'beanie', hatc: '#29a39b', prop: 'mic' }
  ],
  moves: {
    intro: ['sway+keys', 'sway+heart'],
    verse: ['bob+keys', 'sway+sing'],
    chorus: ['step+keys', 'bob+heart']
  },
  taps: [
    { id: 'heart', label: 'The heart', does: 'The heart floats over to the other singer.' },
    { id: 'fire', label: 'The fire', does: 'The fire flares and throws sparks.' },
    { id: 'window', label: 'The window', does: 'A skier zips past outside.' }
  ]
},
{
  id: 'hop', title: "Rockin' Around the Christmas Tree", artist: 'Brenda Lee', year: 1958,
  bpm: 142, key: 'A-flat major', meter: 4, style: 'shuffle',
  idea: 'A fifties sock hop. A singer at a chrome mic stand and a jiving couple by a tinsel tree. Tap the mistletoe for a kiss.',
  real: 'Shuffle feel at about 142 BPM. The sax solo is the moment for the couple to twirl.',
  ytq: "Brenda Lee Rockin' Around the Christmas Tree official",
  form: [
    { n: 'intro', bars: 2, p: 'A', l: 'dbc' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbce' },
    { n: 'solo', bars: 8, p: 'B', l: 'dbca' }
  ],
  prog: { A: ['Ab', 'Fm', 'Bbm', 'Eb'], B: ['Db', 'Db', 'Ab', 'Ab', 'Bb7', 'Bb7', 'Eb', 'Eb7'] },
  scene: 'hop',
  cast: [
    { role: 'Singer', x: 112, y: 324, s: .96, top: '#f6a5c0', trim: '#ffffff', bottom: '#f6a5c0', skirt: true, hat: 'bow', prop: 'stand' },
    { role: 'Dancer', x: 262, y: 326, s: .92, top: '#2aa4a0', trim: '#fff', bottom: '#2e2e3a', hat: null },
    { role: 'Dancer', x: 352, y: 326, s: .92, top: '#f2d14b', trim: '#d94a3a', bottom: '#d94a3a', skirt: true, hat: 'bow' }
  ],
  moves: {
    intro: ['bob+sing', 'bob+snap', 'bob+snap'],
    verse: ['hip+sing', 'step+handjive', 'step+handjive'],
    solo: ['bob+point', 'twirl+jive', 'twirl+jive']
  },
  taps: [
    { id: 'mistletoe', label: 'The mistletoe', does: 'The couple share a kiss and hearts float up.' },
    { id: 'jukebox', label: 'The jukebox', does: 'The lights change colour and the record spins.' },
    { id: 'tree', label: 'The tree', does: 'The lights chase round the tree and the couple twirl.' }
  ]
},
{
  id: 'square', title: 'Jingle Bell Rock', artist: 'Bobby Helms', year: 1957,
  bpm: 120, key: 'D major', meter: 4, style: 'rockabilly',
  idea: 'A town square at dusk. A rockabilly guitarist and two bell ringers in front of the bandstand. A horse and sleigh trot past.',
  real: 'Swing feel at about 120 BPM. Shake the bells on every "jingle".',
  ytq: 'Bobby Helms Jingle Bell Rock',
  form: [
    { n: 'intro', bars: 2, p: 'A', l: 'ce' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbcea' },
    { n: 'bridge', bars: 8, p: 'B', l: 'dbce' }
  ],
  prog: { A: ['D', 'D', 'Em', 'A7', 'Em', 'A7', 'D', 'D'], B: ['G', 'G', 'D', 'D', 'E7', 'E7', 'A7', 'A7'] },
  scene: 'square',
  cast: [
    { role: 'Bell ringer', x: 116, y: 326, s: .9, top: '#2f6b4f', trim: '#e9d8a6', bottom: '#3b2a22', hat: 'santa', prop: 'bells' },
    { role: 'Guitarist', x: 240, y: 328, s: 1, top: '#1f1f2a', trim: '#e94e4e', bottom: '#1f1f2a', hat: 'santa', prop: 'guitar' },
    { role: 'Bell ringer', x: 364, y: 326, s: .9, top: '#2f6b4f', trim: '#e9d8a6', bottom: '#3b2a22', skirt: true, hat: 'santa', prop: 'bells' }
  ],
  moves: {
    intro: ['bob+shake', 'bob+strum', 'bob+shake'],
    verse: ['step+shake', 'kick+strum', 'step+shake'],
    bridge: ['march+shake', 'shimmy+strum', 'march+shake']
  },
  taps: [
    { id: 'horse', label: 'The horse', does: 'Giddy-up: the horse and sleigh trot across the square.' },
    { id: 'bandstand', label: 'The bandstand', does: 'The bandstand lights flash.' },
    { id: 'bellsall', label: 'The bells', does: 'Everyone rings at once and notes fly up.' }
  ]
},
{
  id: 'plaza', title: 'Feliz Navidad', artist: 'José Feliciano', year: 1970,
  bpm: 148, key: 'D major', meter: 4, style: 'latin',
  idea: 'A plaza at sunset under papel picado. Guitar, maracas and güiro. Tap the piñata and lollies rain down.',
  real: 'About 148 BPM. The acoustic guitar strum carries the beat; the chorus repeats, so the moves can loop.',
  ytq: 'José Feliciano Feliz Navidad official',
  form: [
    { n: 'intro', bars: 4, p: 'A', l: 'cd' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbc' },
    { n: 'chorus', bars: 8, p: 'A', l: 'dbc' }
  ],
  prog: { A: ['G', 'A', 'D', 'Bm', 'G', 'A', 'D', 'D'] },
  scene: 'plaza',
  cast: [
    { role: 'Maracas', x: 118, y: 326, s: .9, top: '#e0457b', trim: '#ffd54a', bottom: '#30305a', skirt: true, hat: 'santa', prop: 'maracas' },
    { role: 'Guitarist', x: 240, y: 328, s: 1, top: '#f4f1e8', trim: '#c8243a', bottom: '#30305a', hat: 'santa', prop: 'guitar' },
    { role: 'Güiro', x: 362, y: 326, s: .9, top: '#2a9d8f', trim: '#ffd54a', bottom: '#30305a', hat: 'santa', prop: 'guiro' }
  ],
  moves: {
    intro: ['sway+shake', 'sway+strum', 'sway+guiro'],
    verse: ['hip+shake', 'bob+strum', 'hip+guiro'],
    chorus: ['step+shake', 'step+strum', 'step+guiro']
  },
  taps: [
    { id: 'pinata', label: 'The piñata', does: 'The piñata bursts and lollies rain down.' },
    { id: 'flags', label: 'The papel picado', does: 'The paper flags flutter in a gust.' },
    { id: 'sky', label: 'The sky', does: 'Fireworks go off over the plaza.' }
  ]
},
{
  id: 'bedroom', title: "Santa Claus Is Comin' to Town", artist: 'The Jackson 5', year: 1970,
  bpm: 147, key: 'C major', meter: 4, style: 'motown',
  idea: 'Three kids in pyjamas check the list by a moonlit window. A meter on the wall swings between naughty and nice.',
  real: 'About 147 BPM. Point down the list on "making a list", wag a finger on "better watch out", and do hands-under-cheek on "sees you when you\'re sleeping".',
  ytq: "Jackson 5 Santa Claus Is Coming to Town",
  form: [
    { n: 'intro', bars: 2, p: 'A', l: 'dc' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbce' },
    { n: 'list', bars: 8, p: 'B', l: 'dbcea' }
  ],
  prog: { A: ['C', 'Am', 'Dm', 'G7'], B: ['F', 'F', 'C', 'C', 'D7', 'D7', 'G', 'G7'] },
  scene: 'bedroom',
  cast: [
    { role: 'Kid', x: 124, y: 326, s: .84, top: '#7fb3e6', trim: '#ffffff', bottom: '#7fb3e6', hat: 'santa', pyjamas: true },
    { role: 'Kid with the list', x: 240, y: 328, s: .9, top: '#e46b6b', trim: '#ffffff', bottom: '#e46b6b', hat: 'santa', pyjamas: true, prop: 'scroll' },
    { role: 'Kid', x: 356, y: 326, s: .84, top: '#9ad08a', trim: '#ffffff', bottom: '#9ad08a', hat: 'santa', pyjamas: true }
  ],
  moves: {
    intro: ['bob+hold', 'bob+list', 'bob+hold'],
    verse: ['step+wag', 'bob+list', 'step+wag'],
    list: ['jump+sleep', 'bob+list', 'jump+sleep']
  },
  taps: [
    { id: 'meter', label: 'The naughty or nice meter', does: 'The needle swings between naughty and nice.' },
    { id: 'moon', label: 'The moon', does: 'Santa\'s sleigh crosses the moon.' },
    { id: 'stockings', label: 'The stockings', does: 'Presents pop out of the stockings.' }
  ]
},
{
  id: 'car', title: 'Driving Home for Christmas', artist: 'Chris Rea', year: 1986,
  bpm: 90, key: 'A major', meter: 4, style: 'drive',
  idea: 'Three friends in a car stuck in snowy traffic. The driver drums the wheel and the wipers sweep on the beat.',
  real: 'Laid-back swing at about 90 BPM. Sync the wipers to beats 1 and 3.',
  ytq: 'Chris Rea Driving Home for Christmas',
  form: [
    { n: 'intro', bars: 4, p: 'A', l: 'cb' },
    { n: 'verse', bars: 8, p: 'A', l: 'dbc' },
    { n: 'chorus', bars: 8, p: 'B', l: 'dbc' }
  ],
  prog: { A: ['A', 'D', 'A', 'E'], B: ['D', 'E', 'A', 'F#m', 'D', 'E', 'A', 'A'] },
  scene: 'car',
  cast: [
    { role: 'Back seat passenger', x: 240, y: 292, s: .7, top: '#5b8c5a', trim: '#e2d6b8', bottom: '#333', hat: 'beanie', hatc: '#c8243a', seated: true },
    { role: 'Driver', x: 160, y: 330, s: .92, top: '#3b4f7a', trim: '#c8243a', bottom: '#333', hat: 'santa', seated: true, prop: 'wheel' },
    { role: 'Front passenger', x: 320, y: 330, s: .92, top: '#b0413e', trim: '#f2e6c9', bottom: '#333', hat: 'santa', seated: true }
  ],
  moves: {
    intro: ['lean+hold', 'lean+steer', 'lean+hold'],
    verse: ['bounce+clap', 'bounce+drum', 'bounce+wave'],
    chorus: ['bounce+raise', 'bounce+drum', 'bounce+point']
  },
  taps: [
    { id: 'wipers', label: 'The wipers', does: 'The wipers go double speed.' },
    { id: 'horn', label: 'The horn', does: 'Beep beep: the traffic flashes its lights back.' },
    { id: 'sign', label: 'The road sign', does: 'One mile closer to home each tap.' }
  ]
},
{
  id: 'sleigh', title: 'Jingle Bells', artist: 'James Lord Pierpont', year: 1857,
  bpm: 120, key: 'G major', meter: 4, style: 'polka', pd: true,
  idea: 'A one-horse open sleigh dashing over snowy hills. Tap the snowbank and the sleigh gets upsot, just like verse two.',
  real: 'Public domain, so any recording works and this page plays the real tune. Tempos vary by recording: measure yours.',
  ytq: 'Jingle Bells',
  form: [
    { n: 'verse', bars: 16, p: 'V', l: 'dbcem', m: 'verse' },
    { n: 'chorus', bars: 16, p: 'C', l: 'dbcem', m: 'chorus' }
  ],
  prog: {
    V: ['G', 'G', 'G', 'C', 'C', 'D', 'D', 'G', 'G', 'G', 'G', 'C', 'C', 'D', 'D7', 'G'],
    C: ['G', 'G', 'G', 'G', 'C', 'G', 'A7', 'D', 'G', 'G', 'G', 'G', 'C', 'G', 'D7', 'G']
  },
  mel: {
    verse: [['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['D4', 3], ['D4', .5], ['D4', .5],
            ['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['E4', 4],
            ['E4', 1], ['C5', 1], ['B4', 1], ['A4', 1], ['F#4', 4],
            ['D5', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['B4', 4],
            ['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['D4', 4],
            ['D4', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['E4', 3], ['E4', 1],
            ['E4', 1], ['C5', 1], ['B4', 1], ['A4', 1], ['D5', 1], ['D5', 1], ['D5', 1], ['D5', 1],
            ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['G4', 2], ['D5', 2]],
    chorus: [['B4', 1], ['B4', 1], ['B4', 2], ['B4', 1], ['B4', 1], ['B4', 2],
             ['B4', 1], ['D5', 1], ['G4', 1.5], ['A4', .5], ['B4', 4],
             ['C5', 1], ['C5', 1], ['C5', 1.5], ['C5', .5], ['C5', 1], ['B4', 1], ['B4', 1], ['B4', .5], ['B4', .5],
             ['B4', 1], ['A4', 1], ['A4', 1], ['B4', 1], ['A4', 2], ['D5', 2],
             ['B4', 1], ['B4', 1], ['B4', 2], ['B4', 1], ['B4', 1], ['B4', 2],
             ['B4', 1], ['D5', 1], ['G4', 1.5], ['A4', .5], ['B4', 4],
             ['C5', 1], ['C5', 1], ['C5', 1.5], ['C5', .5], ['C5', 1], ['B4', 1], ['B4', 1], ['B4', .5], ['B4', .5],
             ['D5', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['G4', 4]]
  },
  scene: 'sleigh',
  cast: [
    { role: 'Rider', x: 164, y: 318, s: .82, top: '#2f6b4f', trim: '#fff', bottom: '#333', hat: 'santa', seated: true },
    { role: 'Rider', x: 230, y: 318, s: .82, top: RED, trim: '#fff', bottom: '#333', hat: 'santa', seated: true },
    { role: 'Rider', x: 296, y: 318, s: .82, top: '#3b5ea8', trim: '#fff', bottom: '#333', hat: 'beanie', hatc: G, seated: true }
  ],
  moves: {
    verse: ['bounce+hold', 'bounce+wave', 'bounce+hold'],
    chorus: ['lean+shake', 'lean+raise', 'lean+shake']
  },
  taps: [
    { id: 'bump', label: 'The sleigh', does: 'The sleigh hits a bump and everyone flies up.' },
    { id: 'bank', label: 'The snowbank', does: 'The sleigh gets upsot in the snow, then rights itself.' },
    { id: 'horse', label: 'The horse', does: 'The horse rears and neighs.' }
  ]
},
{
  id: 'church', title: 'Silent Night', artist: 'Franz Xaver Gruber', year: 1818,
  bpm: 72, key: 'C major', meter: 3, style: 'waltz', pd: true,
  idea: 'Carollers with candles outside a village church at night. Tap each candle to light it. The quiet card in the set.',
  real: 'Public domain, so any recording works and this page plays the real tune. Count it in threes: sway on each bar, not each beat.',
  ytq: 'Silent Night carol',
  form: [{ n: 'carol', bars: 24, p: 'A', l: 'bcam', m: 'carol' }],
  prog: { A: ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G7', 'C', 'C'] },
  mel: {
    carol: [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
            ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
            ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
            ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
            ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3],
            ['C5', 1.5], ['G4', .5], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 6]]
  },
  scene: 'church',
  cast: [
    { role: 'Caroller', x: 122, y: 326, s: .88, top: '#283d6b', trim: '#e8e0c8', bottom: '#1d2238', hat: 'beanie', hatc: '#c8243a', prop: 'candle' },
    { role: 'Caroller', x: 240, y: 328, s: .92, top: '#6b2838', trim: '#e8e0c8', bottom: '#1d2238', skirt: true, hat: 'santa', prop: 'candle' },
    { role: 'Caroller', x: 358, y: 326, s: .88, top: '#2d5a43', trim: '#e8e0c8', bottom: '#1d2238', hat: 'beanie', hatc: '#e8e0c8', prop: 'candle' }
  ],
  moves: { carol: ['rock+candle', 'rock+candle', 'rock+candle'] },
  taps: [
    { id: 'candles', label: 'The candles', does: 'Each tap lights the next candle.' },
    { id: 'star', label: 'The star', does: 'A shooting star crosses the sky.' },
    { id: 'church', label: 'The church', does: 'The windows glow and the bell rings.' }
  ]
},
{
  id: 'ute', title: 'Aussie Jingle Bells', artist: 'Bucko & Champs', year: 1992,
  bpm: 126, key: 'G major', meter: 4, style: 'country', pd: true,
  idea: 'Christmas in summer: a rusty ute on a red dirt road through the gums, an esky in the tray and a kangaroo keeping pace.',
  real: 'New Australian words to the public-domain Jingle Bells tune, so this page plays the tune but not the words. Measure the tempo of the recording you use.',
  ytq: 'Bucko and Champs Aussie Jingle Bells',
  form: [
    { n: 'verse', bars: 16, p: 'V', l: 'dbcam', m: 'verse' },
    { n: 'chorus', bars: 16, p: 'C', l: 'dbceam', m: 'chorus' }
  ],
  prog: null, mel: null, // filled from Jingle Bells below
  scene: 'ute',
  cast: [
    { role: 'Driver', x: 156, y: 318, s: .8, top: '#3a7bd5', trim: '#f2e6c9', bottom: '#333', hat: 'akubra', seated: true, prop: 'wheel' },
    { role: 'Rider in the tray', x: 252, y: 300, s: .8, top: '#f2c14e', trim: '#2a5d3b', bottom: '#333', hat: 'santa', seated: true },
    { role: 'Rider in the tray', x: 352, y: 300, s: .8, top: '#e85d4a', trim: '#f2e6c9', bottom: '#333', hat: 'akubra', seated: true }
  ],
  moves: {
    verse: ['bounce+steer', 'bounce+wave', 'bounce+hold'],
    chorus: ['bounce+steer', 'lean+raise', 'lean+cheer']
  },
  taps: [
    { id: 'roo', label: 'The kangaroo', does: 'The kangaroo bounds alongside the ute.' },
    { id: 'esky', label: 'The esky', does: 'The lid flips and ice flies out.' },
    { id: 'kooka', label: 'The kookaburra', does: 'The kookaburra laughs.' }
  ]
}
];
const jb = SONGS.find(s => s.id === 'sleigh'), ute = SONGS.find(s => s.id === 'ute');
ute.prog = jb.prog; ute.mel = jb.mel;
})();
