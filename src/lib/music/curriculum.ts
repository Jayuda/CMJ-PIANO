/** The training path: eight units from the first key to reading music at sight. */
import { t } from '../i18n';
import type { Lesson, Unit } from '../types';

let n = 0;
function lesson(title: [string, string], tip: [string, string], rest: Omit<Lesson, 'id' | 'title' | 'tip'>): Lesson {
  n++;
  return { id: `lesson-${String(n).padStart(2, '0')}`, title: t(...title), tip: t(...tip), ...rest };
}

export const UNITS: Unit[] = [
  {
    id: 'unit-1',
    color: '#EF476F',
    title: t('Meet the piano', 'Kenalan dengan piano'),
    subtitle: t('Keys, middle C, high and low', 'Tuts, C tengah, tinggi dan rendah'),
    lessons: [
      lesson(['Middle C', 'C tengah'], [
        'Find the two black keys in the middle of your piano. The white key just left of them is middle C. Play it with your thumb!',
        'Cari dua tuts hitam di tengah pianomu. Tuts putih tepat di kirinya adalah C tengah. Tekan dengan jempol!',
      ], { score: { notes: 'C4h:1 C4h:1 | C4h C4h | C4q C4q C4h |' }, labels: true, fingers: true, anyOctave: true }),
      lesson(['C, D and E', 'C, D, dan E'], [
        'Thumb on C, then fingers 2 and 3 walk up to D and E. Each note sits a little higher on the staff.',
        'Jempol di C, lalu jari 2 dan 3 berjalan naik ke D dan E. Tiap not duduk sedikit lebih tinggi di garis paranada.',
      ], { score: { notes: 'C4q:1 D4q:2 E4q:3 rq | E4q:3 D4q:2 C4h:1 | C4q D4q E4q E4q | D4q D4q C4h |' }, labels: true, fingers: true, anyOctave: true }),
      lesson(['Two black keys', 'Dua tuts hitam'], [
        'Black keys come in groups of two and three. Play the group of two: C sharp and D sharp.',
        'Tuts hitam berkelompok dua dan tiga. Mainkan kelompok dua: C kres dan D kres.',
      ], { score: { notes: 'C#4q:2 D#4q:3 C#4q:2 D#4q:3 | C#4h D#4h | D#4q C#4q D#4h |' }, labels: true, fingers: true, anyOctave: true }),
      lesson(['Three black keys', 'Tiga tuts hitam'], [
        'Now the group of three black keys: F sharp, G sharp and A sharp.',
        'Sekarang kelompok tiga tuts hitam: F kres, G kres, dan A kres.',
      ], { score: { notes: 'F#4q:2 G#4q:3 A#4q:4 rq | A#4q:4 G#4q:3 F#4h:2 | F#4q G#4q A#4h |' }, labels: true, fingers: true, anyOctave: true }),
      lesson(['High and low', 'Tinggi dan rendah'], [
        'Keys to the right sound higher, keys to the left sound lower. High notes sit higher on the staff. Find the C above middle C too!',
        'Tuts di kanan berbunyi lebih tinggi, di kiri lebih rendah. Not tinggi duduk lebih atas di paranada. Cari juga C di atas C tengah!',
      ], { score: { notes: 'C4h C5h | C4h C5h | G4h C4h | C5w |' }, labels: true }),
    ],
  },
  {
    id: 'unit-2',
    color: '#F78C35',
    title: t('Right hand C to G', 'Tangan kanan C sampai G'),
    subtitle: t('Five fingers, five notes, the treble staff', 'Lima jari, lima not, kunci G'),
    lessons: [
      lesson(['Five finger walk', 'Lima jari berjalan'], [
        'Put one finger on each key from C to G. Thumb is 1, little finger is 5.',
        'Taruh satu jari di tiap tuts dari C sampai G. Jempol nomor 1, kelingking nomor 5.',
      ], { score: { notes: 'C4q:1 D4q:2 E4q:3 F4q:4 | G4w:5 | G4q:5 F4q:4 E4q:3 D4q:2 | C4w:1 |' }, labels: true, fingers: true }),
      lesson(['Notes on lines', 'Not di garis'], [
        'E sits on the bottom line, G on the next line up. A line goes right through them.',
        'E duduk di garis paling bawah, G di garis berikutnya. Garisnya menembus not itu.',
      ], { score: { notes: 'E4q:3 G4q:5 E4q G4q | E4h G4h | G4q E4q G4q E4q | E4w |' }, labels: true, fingers: true }),
      lesson(['Notes in spaces', 'Not di spasi'], [
        'F sits in the space between the two bottom lines. D hangs just below the staff.',
        'F duduk di spasi antara dua garis bawah. D menggantung tepat di bawah paranada.',
      ], { score: { notes: 'F4q:4 E4q:3 F4q:4 G4q:5 | F4h E4h | D4q:2 E4q F4q G4q | C4w:1 |' }, labels: true, fingers: true }),
      lesson(['Little steps', 'Langkah kecil'], [
        'No more name tags! Read the notes: steps go to the very next line or space.',
        'Tanpa label nama! Baca notnya: langkah pergi ke garis atau spasi terdekat.',
      ], { score: { notes: 'C4q D4q E4q C4q | E4q F4q G4h | G4q F4q E4q D4q | C4w |' }, fingers: true }),
      lesson(['Skips', 'Lompatan'], [
        'A skip jumps from a line to the next line, or a space to the next space: C, E, G.',
        'Lompatan meloncat dari garis ke garis berikutnya, atau spasi ke spasi: C, E, G.',
      ], { score: { notes: 'C4q:1 E4q:3 G4h:5 | G4q E4q C4h | D4q F4q E4q D4q | C4w |' }, fingers: true }),
    ],
  },
  {
    id: 'unit-3',
    color: '#F2C230',
    title: t('Rhythm', 'Ritme'),
    subtitle: t('Long and short notes, rests, 3/4', 'Not panjang dan pendek, tanda diam, 3/4'),
    lessons: [
      lesson(['Quarter notes', 'Not seperempat'], [
        'A filled note with a stem lasts one beat. Listen to the clicks and play one note on each click.',
        'Not hitam bertangkai panjangnya satu ketuk. Dengarkan ketukan dan mainkan satu not tiap ketukan.',
      ], { score: { notes: 'C4q C4q C4q C4q | D4q D4q D4q D4q | E4q E4q E4q E4q | C4w |', tempo: 72 }, mode: 'tempo', labels: true }),
      lesson(['Half notes', 'Not setengah'], [
        'An open note with a stem lasts two beats. Play, then hold while you count "one, two".',
        'Not putih bertangkai panjangnya dua ketuk. Tekan, lalu tahan sambil menghitung "satu, dua".',
      ], { score: { notes: 'C4h D4h | E4h D4h | C4h E4h | C4w |', tempo: 76 }, mode: 'tempo', labels: true }),
      lesson(['Rests', 'Tanda diam'], [
        'A rest means quiet. The quarter rest is a little zig-zag: wait one beat without playing.',
        'Tanda diam artinya hening. Tanda diam seperempat bentuknya zig-zag: tunggu satu ketuk tanpa main.',
      ], { score: { notes: 'C4q rq C4q rq | D4q rq D4q rq | E4h rh | C4w |', tempo: 76 }, mode: 'tempo', labels: true }),
      lesson(['Waltz in three', 'Wals tiga ketuk'], [
        'In 3/4 every bar has three beats: ONE two three, ONE two three.',
        'Dalam 3/4 tiap birama punya tiga ketuk: SATU dua tiga, SATU dua tiga.',
      ], { score: { notes: 'C4h E4q | G4h E4q | F4q E4q D4q | C4h. |', time: [3, 4], tempo: 88 }, mode: 'tempo' }),
      lesson(['Mix it up', 'Campur semua'], [
        'Quarters, halves and a dotted half that lasts three beats. Keep the beat steady!',
        'Seperempat, setengah, dan setengah bertitik yang panjangnya tiga ketuk. Jaga ketukannya!',
      ], { score: { notes: 'E4q E4q F4h | G4q G4q F4h | E4q D4q C4q D4q | E4h. rq |', tempo: 84 }, mode: 'tempo' }),
    ],
  },
  {
    id: 'unit-4',
    color: '#3FB56B',
    title: t('Left hand and the bass staff', 'Tangan kiri dan kunci F'),
    subtitle: t('C3 to G3 with the left hand', 'C3 sampai G3 dengan tangan kiri'),
    lessons: [
      lesson(['The bass clef', 'Kunci F'], [
        'Low notes use the bass clef. Put your left little finger (5) on the C below middle C.',
        'Not rendah memakai kunci F. Taruh kelingking kiri (5) di C di bawah C tengah.',
      ], { score: { notes: 'C3q:5 D3q:4 E3q:3 F3q:2 | G3w:1 | G3q:1 F3q:2 E3q:3 D3q:4 | C3w:5 |', clef: 'bass' }, labels: true, fingers: true }),
      lesson(['Left hand skips', 'Lompatan tangan kiri'], [
        'C, E and G: the same skip pattern, now low and with the left hand.',
        'C, E, dan G: pola lompatan yang sama, sekarang rendah dengan tangan kiri.',
      ], { score: { notes: 'C3h:5 E3h:3 | G3h:1 E3h:3 | C3q E3q G3q E3q | C3w |', clef: 'bass' }, labels: true, fingers: true }),
      lesson(['F on the line', 'F di garis'], [
        'The two dots of the bass clef hug the F line: F3 is the fourth line from the bottom.',
        'Dua titik kunci F mengapit garis F: F3 ada di garis keempat dari bawah.',
      ], { score: { notes: 'F3q:2 G3q:1 F3q E3q | D3h C3h | F3q E3q D3q E3q | C3w |', clef: 'bass' }, labels: true, fingers: true }),
      lesson(['Left hand walk', 'Tangan kiri berjalan'], [
        'No name tags now. Read the low notes and walk down and up.',
        'Tanpa label. Baca not rendahnya dan berjalan turun naik.',
      ], { score: { notes: 'G3q F3q E3q D3q | C3q D3q E3q F3q | G3h G3h | C3w |', clef: 'bass' }, fingers: true }),
      lesson(['A low tune', 'Lagu rendah'], [
        'A song you may know, played low with the left hand.',
        'Lagu yang mungkin kamu kenal, dimainkan rendah dengan tangan kiri.',
      ], { score: { notes: 'E3q D3q C3q D3q | E3q E3q E3h | D3q D3q D3h | E3q G3q G3h |', clef: 'bass' } }),
    ],
  },
  {
    id: 'unit-5',
    color: '#2BB3C9',
    title: t('The C major scale', 'Tangga nada C mayor'),
    subtitle: t('Eight notes, thumb under, eighth notes', 'Delapan not, jempol menyusup, not seperdelapan'),
    lessons: [
      lesson(['Scale going up', 'Tangga nada naik'], [
        'After E (finger 3), tuck your thumb under to play F. Then 2, 3, 4, 5 to the top C.',
        'Setelah E (jari 3), selipkan jempol ke bawah untuk F. Lalu 2, 3, 4, 5 sampai C atas.',
      ], { score: { notes: 'C4q:1 D4q:2 E4q:3 F4q:1 | G4q:2 A4q:3 B4q:4 C5q:5 | C5w |' }, fingers: true, labels: true }),
      lesson(['Scale going down', 'Tangga nada turun'], [
        'Coming down, finger 3 crosses over the thumb after F.',
        'Saat turun, jari 3 menyeberang di atas jempol setelah F.',
      ], { score: { notes: 'C5q:5 B4q:4 A4q:3 G4q:2 | F4q:1 E4q:3 D4q:2 C4q:1 | C4w |' }, fingers: true, labels: true }),
      lesson(['Up and down', 'Naik dan turun'], [
        'The whole scale up and back down, without name tags.',
        'Seluruh tangga nada naik lalu turun, tanpa label.',
      ], { score: { notes: 'C4q:1 D4q E4q F4q:1 | G4q A4q B4q C5q:5 | B4q A4q G4q F4q:1 | E4q:3 D4q C4h:1 |' }, fingers: true }),
      lesson(['Eighth notes', 'Not seperdelapan'], [
        'A note with a flag is half a beat: two of them fit in one click. Say "ti-ti".',
        'Not berbendera panjangnya setengah ketuk: dua not muat dalam satu ketukan. Ucapkan "ti-ti".',
      ], { score: { notes: 'C4e D4e E4e F4e G4h | G4e F4e E4e D4e C4h | E4e E4e F4e F4e G4h | C4w |', tempo: 66 }, mode: 'tempo' }),
      lesson(['Quick scale', 'Tangga nada cepat'], [
        'The scale in eighth notes. Smooth like a slide!',
        'Tangga nada dengan not seperdelapan. Mulus seperti perosotan!',
      ], { score: { notes: 'C4e D4e E4e F4e G4e A4e B4e C5e | C5e B4e A4e G4e F4e E4e D4e C4e | C4w |' }, fingers: false }),
    ],
  },
  {
    id: 'unit-6',
    color: '#4D7CFE',
    title: t('Sharps, flats and keys', 'Kres, mol, dan tanda kunci'),
    subtitle: t('Black keys on the staff, G major, F major', 'Tuts hitam di paranada, G mayor, F mayor'),
    lessons: [
      lesson(['The sharp', 'Tanda kres'], [
        'A sharp (#) means the key just to the right, usually a black one. F sharp is the black key right of F.',
        'Kres (#) artinya tuts tepat di kanannya, biasanya hitam. F kres adalah tuts hitam di kanan F.',
      ], { score: { notes: 'G4q F#4q G4q A4q | G4q F#4q G4h | E4q F#4q G4q A4q | G4w |' }, labels: true }),
      lesson(['The flat', 'Tanda mol'], [
        'A flat (b) means the key just to the left. B flat is the black key left of B.',
        'Mol (b) artinya tuts tepat di kirinya. B mol adalah tuts hitam di kiri B.',
      ], { score: { notes: 'A4q Bb4q A4q G4q | F4q G4q A4h | Bb4q A4q G4q F4q | F4w |' }, labels: true }),
      lesson(['G major', 'G mayor'], [
        'The sharp at the start of the line is a key signature: every F is F sharp in this piece.',
        'Kres di awal baris adalah tanda kunci: setiap F menjadi F kres di lagu ini.',
      ], { score: { notes: 'G4q:1 A4q:2 B4q:3 C5q:1 | D5q:2 E5q:3 F#5q:4 G5q:5 | G5w |', key: 1 }, fingers: true }),
      lesson(['F major', 'F mayor'], [
        'One flat in the key signature: every B is B flat.',
        'Satu mol di tanda kunci: setiap B menjadi B mol.',
      ], { score: { notes: 'F4q:1 G4q:2 A4q:3 Bb4q:4 | C5q:1 D5q:2 E5q:3 F5q:4 | F5w |', key: -1 }, fingers: true }),
      lesson(['Lightly row', 'Dayung pelan'], [
        'A folk song in G major. Watch the key signature!',
        'Lagu rakyat dalam G mayor. Perhatikan tanda kuncinya!',
      ], { score: { notes: 'D5q B4q B4h | C5q A4q A4h | G4q A4q B4q C5q | D5q D5q D5h | D5q B4q B4h | C5q A4q A4h | G4q B4q D5q D5q | G4w |', key: 1 } }),
    ],
  },
  {
    id: 'unit-7',
    color: '#A066E0',
    title: t('Intervals and chords', 'Interval dan akor'),
    subtitle: t('Two and three notes together', 'Dua dan tiga not bersamaan'),
    lessons: [
      lesson(['Thirds', 'Terts'], [
        'Notes stacked on top of each other are played together. Two notes a skip apart make a third.',
        'Not yang bertumpuk dimainkan bersamaan. Dua not berjarak satu lompatan disebut terts.',
      ], { score: { notes: '[C4E4]h [D4F4]h | [E4G4]h [C4E4]h | [D4F4]h [C4E4]h |' }, labels: true }),
      lesson(['Fifths', 'Kuint'], [
        'Thumb and little finger together: C and G make a fifth.',
        'Jempol dan kelingking bersamaan: C dan G membentuk kuint.',
      ], { score: { notes: '[C4G4]h [D4A4]h | [C4G4]h [D4A4]h | [C4G4]w |' }, labels: true }),
      lesson(['The C chord', 'Akor C'], [
        'C, E and G together make the C major chord. Fingers 1, 3 and 5!',
        'C, E, dan G bersamaan membentuk akor C mayor. Jari 1, 3, dan 5!',
      ], { score: { notes: '[C4E4G4]w | [C4E4G4]h [C4E4G4]h | [C4E4G4]w |' }, labels: true }),
      lesson(['C, F and G chords', 'Akor C, F, dan G'], [
        'Three friendly chords that play thousands of songs. Move as few fingers as you can.',
        'Tiga akor yang dipakai ribuan lagu. Gerakkan jari sesedikit mungkin.',
      ], { score: { notes: '[C4E4G4]w | [C4F4A4]w | [B3D4G4]w | [C4E4G4]w |' }, labels: true }),
      lesson(['Broken chords', 'Akor pecah'], [
        'Play the chord notes one at a time: that is a broken chord.',
        'Mainkan not akor satu per satu: itulah akor pecah.',
      ], { score: { notes: 'C4q E4q G4q E4q | C4q F4q A4q F4q | B3q D4q G4q D4q | C4q E4q G4h |' } }),
    ],
  },
  {
    id: 'unit-8',
    color: '#E8559B',
    title: t('Going further', 'Tingkat lanjut'),
    subtitle: t('Minor, new keys, arpeggios, sight reading', 'Minor, kunci baru, arpeggio, baca not langsung'),
    lessons: [
      lesson(['A minor', 'A minor'], [
        'The A minor scale uses only white keys, from A to A. It sounds a bit sad and mysterious.',
        'Tangga nada A minor hanya memakai tuts putih, dari A ke A. Bunyinya agak sedih dan misterius.',
      ], { score: { notes: 'A3q:1 B3q:2 C4q:3 D4q:1 | E4q:2 F4q:3 G4q:4 A4q:5 | A4w |' }, fingers: true }),
      lesson(['D major', 'D mayor'], [
        'Two sharps: F sharp and C sharp.',
        'Dua kres: F kres dan C kres.',
      ], { score: { notes: 'D4q:1 E4q:2 F#4q:3 G4q:1 | A4q:2 B4q:3 C#5q:4 D5q:5 | D5w |', key: 2 }, fingers: true }),
      lesson(['B flat major', 'B mol mayor'], [
        'Two flats: B flat and E flat.',
        'Dua mol: B mol dan E mol.',
      ], { score: { notes: 'Bb3q:2 C4q:1 D4q:2 Eb4q:3 | F4q:1 G4q:2 A4q:3 Bb4q:4 | Bb4w |', key: -2 }, fingers: true }),
      lesson(['Arpeggios', 'Arpeggio'], [
        'A broken chord over two octaves. Cross your thumb under after G!',
        'Akor pecah sepanjang dua oktaf. Selipkan jempol setelah G!',
      ], { score: { notes: 'C4e E4e G4e C5e E5e G5e C6q | C6e G5e E5e C5e G4e E4e C4q |' } }),
      lesson(['Dotted rhythm', 'Ritme bertitik'], [
        'A dot makes a note half again as long: long-short, long-short, like skipping.',
        'Titik membuat not lebih panjang setengahnya: panjang-pendek, seperti melompat-lompat.',
      ], { score: { notes: 'C4q. D4e E4q. F4e | G4h G4h | A4q. G4e F4q. E4e | D4h C4h |', tempo: 80 }, mode: 'tempo' }),
      lesson(['Sixteenth notes', 'Not seperenambelas'], [
        'Two flags: four notes in one beat. Start slowly!',
        'Dua bendera: empat not dalam satu ketuk. Mulai pelan-pelan!',
      ], { score: { notes: 'C4s D4s E4s F4s G4q G4s F4s E4s D4s C4q | E4s F4s G4s A4s G4h. |', tempo: 56 }, mode: 'tempo' }),
      lesson(['Sight reading: treble', 'Baca not langsung: kunci G'], [
        'New notes every time! Read each one and find it on the piano.',
        'Not baru setiap kali! Baca satu per satu dan temukan di piano.',
      ], { score: { notes: '' }, random: { pool: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'], count: 16 } }),
      lesson(['Sight reading: bass', 'Baca not langsung: kunci F'], [
        'Now in the bass clef, with the left hand.',
        'Sekarang dengan kunci F dan tangan kiri.',
      ], { score: { notes: '', clef: 'bass' }, random: { pool: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'G2', 'A2', 'B2'], count: 16 } }),
      lesson(['Fur Elise', 'Fur Elise'], [
        'The famous theme by Beethoven. The D sharp is the black key just right of D.',
        'Tema terkenal karya Beethoven. D kres adalah tuts hitam tepat di kanan D.',
      ], { score: { notes: 'E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s G#4s B4s | C5e rs E4s E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s C5s B4s | A4q. |', time: [3, 8], pickup: 0.5, tempo: 60 } }),
    ],
  },
];

export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);

export function nextLesson(id: string): Lesson | null {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < LESSONS.length ? LESSONS[i + 1] : null;
}

/** A lesson opens when the one before it has at least one star (the first is always open). */
export function isUnlocked(id: string, results: Record<string, { stars: number }>): boolean {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i <= 0 || (results[LESSONS[i - 1].id]?.stars ?? 0) > 0;
}

/** Notes for a sight-reading lesson: random, but never the same note twice in a row. */
export function randomNotes(pool: string[], count: number, seed: number, base = 'q'): string {
  let x = seed || 1;
  const rnd = () => {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    return x / 0x7fffffff;
  };
  const out: string[] = [];
  let last = '';
  for (let i = 0; i < count; i++) {
    let note: string;
    do note = pool[Math.floor(rnd() * pool.length)];
    while (pool.length > 1 && note === last);
    last = note;
    out.push(`${note}${base}`);
    if ((i + 1) % 4 === 0) out.push('|');
  }
  return out.join(' ');
}
