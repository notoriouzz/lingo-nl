// Bouwt words/<n>.json ({answers, valid}) voor n = 5, 6, 7 uit de OpenTaal-woordenlijst.
// Gebruik: node scripts/build-words.mjs
// Bronnen:
//  - OpenTaal woordenlijst (BSD-3-Clause en/of CC BY 3.0): https://github.com/OpenTaal/opentaal-wordlist
//  - FrequencyWords nl_50k (CC BY-SA 4.0), alleen gebruikt om gangbare woorden als oplossing te kiezen:
//    https://github.com/hermitdave/FrequencyWords
import { writeFile, mkdir } from 'node:fs/promises';
import { tiles } from '../js/logic.js';

const OT = 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master';
const FREQ = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/nl/nl_50k.txt';
const LENGTHS = [5, 6, 7];
const TOP_N = 30000; // alleen de 30k meest gebruikte woorden mogen oplossing zijn
// Woorden die we niet als oplossing willen (scheldwoorden e.d.); ze blijven wel geldig als gok.
const BLOCK = new Set(['kanker', 'tyfus', 'tering', 'klote', 'kut', 'lul', 'hoer', 'hoeren', 'neger', 'nikker', 'flikker', 'mongool', 'homo', 'sukkel', 'eikel', 'debiel', 'kloten', 'pik', 'piemel', 'neuken', 'drugs', 'cocaïne', 'pedo', 'nazi', 'joden', 'jood', 'bitch', 'anaal', 'anita', 'seks', 'sexy', 'porno', 'hitler', 'verkrachten', 'moord', 'moorden', 'zelfmoord',
  // grof, seksueel of kwetsend
  ...`penis lesbo dildo orgie kinky kreng gelul jihad tumor sperma vagina pissen gezeik kotsen kontje pooier hufter schoft rotzak
    mietje zeiken vetzak dikzak kakken lullig lullen naaien stront scheet kolere pokken pissig racist rukken rukker lafbek zatlap
    beffen mokkel incest fetisj viagra hitsig gigolo klysma rotkop vuilak sadist godver sodeju junkie schijt libido loeder poepen
    kutwijf rotwijf zeikerd sloerie bordeel ontucht orgasme erectie condoom abortus syfilis lulkoek scrotum sodomie inteelt
    pleuris rotjoch kontgat zuiplap gekloot slavin`.split(/\s+/),
  // namen die in de bronlijst als gewoon woord staan
  ...`peter henry tommy bobby chris clark kelly karen daisy penny teddy ellen janet jonas donna baker gemma dolly paddy jozef weber
    rambo dixie dover rachel carter amanda parker nelson steven warren gloria jersey hunter walker boston palmer turner mulder
    baxter dalton darren barbie potter jenner canada milaan violet cicero attila medina aurora beller county yankee jehova
    spencer madison chester abraham tiffany maxwell madonna pullman goliath zeeland`.split(/\s+/),
]);

async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.text()).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

// Alleen kleine letters a-z: valt eigennamen (hoofdletter), afkortingen (punt/hoofdletters),
// samenstellingen met streepje, apostrof en woorden met accenten weg.
const plain = (w) => /^[a-z]+$/.test(w);

const [all, base, freq, en] = await Promise.all([
  get(`${OT}/wordlist.txt`),
  get(`${OT}/elements/basiswoorden-gekeurd.txt`),
  get(FREQ),
  get('https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt'),
]);
const baseSet = new Set(base.filter(plain));
const rank = (list) => new Map(list.map((l, i) => [l.split(' ')[0], i]));
const nlRank = rank(freq.slice(0, TOP_N));
const enRank = rank(en.slice(0, 20000));
// Nederlandse ondertitels bevatten veel Engels ("dance", "touch"); die vallen af als oplossing.
const dutch = (w) => !(enRank.get(w) < nlRank.get(w) / 2);
const common = new Set([...nlRank.keys()].filter(dutch));

await mkdir('words', { recursive: true });
for (const n of LENGTHS) {
  const valid = [...new Set(all.filter((w) => plain(w) && tiles(w).length === n))].sort();
  // gesorteerd van meest naar minst gangbaar; de app deelt dit op in gemakkelijk / gevorderd / moeilijk
  const answers = valid.filter((w) => baseSet.has(w) && common.has(w) && !BLOCK.has(w))
    .sort((a, b) => nlRank.get(a) - nlRank.get(b));
  await writeFile(`words/${n}.json`, JSON.stringify({ answers, valid }));
  console.log(`${n} letters: ${answers.length} oplossingen, ${valid.length} geldige woorden`);
}
