// Write references/songs.md from engine/songs.js. Run after you change songs.js:
//   node scripts/songs_md.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const box = {}; box.window = box;
vm.runInNewContext(fs.readFileSync(path.join(skill, 'engine/songs.js'), 'utf8'), box);
const SONGS = box.window.SONGS;

const where = (x) => (x < 200 ? 'left' : x > 280 ? 'right' : 'centre');
const words = (m) => m.split('+').join(' and ');
let md = `# The ten song templates

Made from \`engine/songs.js\` by \`scripts/songs_md.mjs\`. Do not edit by hand.

Tempos and keys come from Wikipedia, Hooktheory, AcousticBrainz and karaoke-version.com listings.
Measure the real recording with \`scripts/tapsync.html\` before you sync a card to it.

| Template | Song | Artist | Year | Tempo | Key | Scene |
| --- | --- | --- | --- | --- | --- | --- |
${SONGS.map((s) => `| \`${s.id}\` | ${s.title} | ${s.artist} | ${s.year} | ${s.bpm} BPM${s.meter === 3 ? ', in three' : ''} | ${s.key} | ${s.scene} |`).join('\n')}
`;
for (const s of SONGS) {
  md += `
## ${s.title} (\`${s.id}\`)

${s.idea}

- **Music:** ${s.artist}, ${s.year}. About ${s.bpm} BPM in ${s.key}${s.meter === 3 ? ', 3/4' : ', 4/4'}. Stand-in beat style: ${s.style}.${s.mel ? ' The tune is in the public domain, so the stand-in plays the melody.' : ''}
- **Sync to the real recording:** ${s.real}
- **Find it:** search YouTube for "${s.ytq}".
- **Form of the stand-in beat:** ${s.form.map((f) => `${f.n} (${f.bars} bars)`).join(', ')}.

Cast, in \`faces\` order (one photo each):

${s.cast.map((c, i) => `${i + 1}. ${c.role}, ${where(c.x)}${c.prop ? `, with a ${c.prop}` : ''}${c.hat ? `, ${c.hat} hat` : ''}${c.seated ? ', seated' : ''}.`).join('\n')}

Moves by section (one per cast member):

${Object.entries(s.moves).map(([k, v]) => `- **${k}:** ${v.map((m, i) => `${i + 1} ${words(m)}`).join('; ')}`).join('\n')}

Tap actions:

${s.taps.map((t) => `- \`${t.id}\` ${t.label}: ${t.does}`).join('\n')}
- Any performer: they spin.
`;
}
fs.writeFileSync(path.join(skill, 'references/songs.md'), md);
console.log('wrote references/songs.md,', SONGS.length, 'songs');
