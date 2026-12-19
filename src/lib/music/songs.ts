/**
 * The song library. All melodies here are traditional or long out of copyright.
 * Indonesian songs can be added in the app in not angka ("Add a song"); see songFromCustom.
 */
import { t } from '../i18n';
import type { CustomSong, Song } from '../types';

const EN_KIDS = t('English kids song', 'Lagu anak Inggris');
const TRAD = t('Traditional', 'Lagu tradisional');

export const SONGS: Song[] = [
  {
    id: 'song-twinkle',
    title: t('Twinkle Twinkle Little Star', 'Twinkle Twinkle Little Star'),
    origin: EN_KIDS,
    level: 1,
    color: '#4D7CFE',
    labels: true,
    score: {
      tempo: 92,
      notes:
        'C4q C4q G4q G4q | A4q A4q G4h | F4q F4q E4q E4q | D4q D4q C4h | G4q G4q F4q F4q | E4q E4q D4h | G4q G4q F4q F4q | E4q E4q D4h | C4q C4q G4q G4q | A4q A4q G4h | F4q F4q E4q E4q | D4q D4q C4h |',
      lyrics:
        'Twin- kle twin- kle lit- tle star how I won- der what you are Up a- bove the world so high like a dia- mond in the sky Twin- kle twin- kle lit- tle star how I won- der what you are',
    },
  },
  {
    id: 'song-mary',
    title: t('Mary Had a Little Lamb', 'Mary Had a Little Lamb'),
    origin: EN_KIDS,
    level: 1,
    color: '#FF8FAB',
    labels: true,
    score: {
      tempo: 100,
      notes: 'E4q D4q C4q D4q | E4q E4q E4h | D4q D4q D4h | E4q G4q G4h | E4q D4q C4q D4q | E4q E4q E4q E4q | D4q D4q E4q D4q | C4w |',
      lyrics: 'Ma- ry had a lit- tle lamb lit- tle lamb lit- tle lamb Ma- ry had a lit- tle lamb its fleece was white as snow',
    },
  },
  {
    id: 'song-hotcross',
    title: t('Hot Cross Buns', 'Hot Cross Buns'),
    origin: EN_KIDS,
    level: 1,
    color: '#F78C35',
    labels: true,
    score: {
      tempo: 96,
      notes: 'E4q D4q C4h | E4q D4q C4h | C4e C4e C4e C4e D4e D4e D4e D4e | E4q D4q C4h |',
      lyrics: 'Hot cross buns hot cross buns one a pen- ny two a pen- ny hot cross buns',
    },
  },
  {
    id: 'song-auclair',
    title: t('Au Clair de la Lune', 'Au Clair de la Lune'),
    origin: t('French folk song', 'Lagu rakyat Prancis'),
    level: 1,
    color: '#2BB3C9',
    score: {
      tempo: 92,
      notes:
        'C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w | C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w | D4q D4q D4q D4q | A3h A3h | D4q C4q B3q A3q | G3w | C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w |',
    },
  },
  {
    id: 'song-london',
    title: t('London Bridge', 'London Bridge'),
    origin: EN_KIDS,
    level: 1,
    color: '#EF476F',
    score: {
      tempo: 100,
      notes: 'G4q. A4e G4q F4q | E4q F4q G4h | D4q E4q F4h | E4q F4q G4h | G4q. A4e G4q F4q | E4q F4q G4h | D4h G4q E4q | C4w |',
      lyrics: 'Lon- don Bridge is fall- ing down fall- ing down fall- ing down Lon- don Bridge is fall- ing down my fair la- dy',
    },
  },
  {
    id: 'song-oldmac',
    title: t('Old MacDonald', 'Old MacDonald'),
    origin: EN_KIDS,
    level: 1,
    color: '#3FB56B',
    score: {
      tempo: 108,
      notes: 'G4q G4q G4q D4q | E4q E4q D4h | B4q B4q A4q A4q | G4h. D4q | G4q G4q G4q D4q | E4q E4q D4h | B4q B4q A4q A4q | G4w |',
      lyrics: 'Old Mac- Don- ald had a farm E I E I O And on his farm he had a cow E I E I O',
    },
  },
  {
    id: 'song-wheels',
    title: t('The Wheels on the Bus', 'The Wheels on the Bus'),
    origin: EN_KIDS,
    level: 1,
    color: '#F2C230',
    score: {
      key: -1,
      pickup: 1,
      tempo: 104,
      notes: 'C4q | F4q F4q F4q F4q | A4q C5q A4q F4q | G4q E4q C4h | C5q A4q F4q C4q | F4q F4q F4q F4q | A4q C5q A4q F4q | G4h C4q C4q | F4h. |',
      lyrics: 'The wheels on the bus go round and round round and round round and round the wheels on the bus go round and round all through the town',
    },
  },
  {
    id: 'song-frere',
    title: t('Frere Jacques', 'Frere Jacques'),
    origin: t('French round', 'Lagu kanon Prancis'),
    level: 2,
    color: '#A066E0',
    score: {
      tempo: 100,
      notes: 'C4q D4q E4q C4q | C4q D4q E4q C4q | E4q F4q G4h | E4q F4q G4h | G4e A4e G4e F4e E4q C4q | G4e A4e G4e F4e E4q C4q | C4q G3q C4h | C4q G3q C4h |',
      lyrics: 'Are you sleep- ing are you sleep- ing Bro- ther John Bro- ther John Morn- ing bells are ring- ing morn- ing bells are ring- ing ding dang dong ding dang dong',
    },
  },
  {
    id: 'song-ode',
    title: t('Ode to Joy', 'Ode to Joy'),
    origin: t('Beethoven', 'Beethoven'),
    level: 2,
    color: '#118AB2',
    score: {
      tempo: 104,
      notes: 'E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | E4q. D4e D4h | E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | D4q. C4e C4h |',
    },
  },
  {
    id: 'song-row',
    title: t('Row Row Row Your Boat', 'Row Row Row Your Boat'),
    origin: EN_KIDS,
    level: 2,
    color: '#06D6A0',
    score: {
      time: [6, 8],
      tempo: 66,
      notes: 'C4q. C4q. | C4q D4e E4q. | E4q D4e E4q F4e | G4h. | C5e C5e C5e G4e G4e G4e | E4e E4e E4e C4e C4e C4e | G4q F4e E4q D4e | C4h. |',
      lyrics: 'Row row row your boat gent- ly down the stream mer- ri- ly mer- ri- ly mer- ri- ly mer- ri- ly life is but a dream',
    },
  },
  {
    id: 'song-yankee',
    title: t('Yankee Doodle', 'Yankee Doodle'),
    origin: EN_KIDS,
    level: 2,
    color: '#EF476F',
    score: {
      tempo: 112,
      notes: 'C4q C4q D4q E4q | C4q E4q D4q G3q | C4q C4q D4q E4q | C4h B3h | C4q C4q D4q E4q | F4q E4q D4q C4q | B3q G3q A3q B3q | C4h C4h |',
      lyrics: 'Yan- kee Doo- dle went to town a- rid- ing on a po- ny stuck a fea- ther in his cap and called it ma- ca- ro- ni',
    },
  },
  {
    id: 'song-birthday',
    title: t('Happy Birthday', 'Selamat Ulang Tahun (Happy Birthday)'),
    origin: EN_KIDS,
    level: 2,
    color: '#FF8FAB',
    score: {
      time: [3, 4],
      pickup: 1,
      tempo: 96,
      notes: 'G4e. G4s | A4q G4q C5q | B4h G4e. G4s | A4q G4q D5q | C5h G4e. G4s | G5q E5q C5q | B4q A4q F5e. F5s | E5q C5q D5q | C5h. |',
      lyrics: 'Hap- py birth- day to you hap- py birth- day to you hap- py birth- day dear bud- dy hap- py birth- day to you',
    },
  },
  {
    id: 'song-jingle',
    title: t('Jingle Bells', 'Jingle Bells'),
    origin: EN_KIDS,
    level: 2,
    color: '#06A77D',
    score: {
      tempo: 112,
      notes:
        'E4q E4q E4h | E4q E4q E4h | E4q G4q C4q. D4e | E4w | F4q F4q F4q. F4e | F4q E4q E4q E4e E4e | E4q D4q D4q E4q | D4h G4h | E4q E4q E4h | E4q E4q E4h | E4q G4q C4q. D4e | E4w | F4q F4q F4q F4q | F4q E4q E4q E4e E4e | G4q G4q F4q D4q | C4w |',
      lyrics:
        'Jin- gle bells jin- gle bells jin- gle all the way Oh what fun it is to ride in a one horse o- pen sleigh hey Jin- gle bells jin- gle bells jin- gle all the way Oh what fun it is to ride in a one horse o- pen sleigh',
    },
  },
  {
    id: 'song-merry',
    title: t('We Wish You a Merry Christmas', 'We Wish You a Merry Christmas'),
    origin: EN_KIDS,
    level: 3,
    color: '#D62839',
    score: {
      time: [3, 4],
      pickup: 1,
      tempo: 104,
      notes: 'G4q | C5q C5e D5e C5e B4e | A4q A4q A4q | D5q D5e E5e D5e C5e | B4q G4q G4q | E5q E5e F5e E5e D5e | C5q A4q G4e G4e | A4q D5q B4q | C5h. |',
      lyrics: 'We wish you a mer- ry Christ- mas we wish you a mer- ry Christ- mas we wish you a mer- ry Christ- mas and a hap- py new year',
    },
  },
  {
    id: 'song-elise',
    title: t('Fur Elise (theme)', 'Fur Elise (tema)'),
    origin: t('Beethoven', 'Beethoven'),
    level: 3,
    color: '#7C5CE0',
    score: {
      time: [3, 8],
      pickup: 0.5,
      tempo: 60,
      notes: 'E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s G#4s B4s | C5e rs E4s E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s C5s B4s | A4q. |',
    },
  },
];

/** The example shown in the "Add a song" form: Twinkle Twinkle in not angka. */
export const ANGKA_EXAMPLE = '1 1 5 5 | 6 6 5 . | 4 4 3 3 | 2 2 1 . |';

export function songFromCustom(c: CustomSong): Song {
  return {
    id: c.id,
    title: { en: c.title, id: c.title },
    origin: t('My song', 'Laguku'),
    level: 1,
    color: '#5C677D',
    custom: true,
    score: { angka: c.angka, doNote: c.do_note, time: c.time, tempo: c.tempo, lyrics: c.lyrics || undefined },
  };
}

export function allSongs(custom: CustomSong[]): Song[] {
  return [...SONGS, ...custom.map(songFromCustom)];
}
