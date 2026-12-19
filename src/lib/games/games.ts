/** The game list. Every game is a score to play plus a scene that moves with each right note. */
import { t } from '../i18n';
import { randomNotes } from '../music/curriculum';
import { SONGS } from '../music/songs';
import type { ScoreSource } from '../music/score';
import type { Clef } from '../music/theory';
import type { PlayMode, Text } from '../types';

export type GameSceneId = 'race' | 'river' | 'rocket' | 'train' | 'diver' | 'garden' | 'fire' | 'dino' | 'parrot' | 'balloon';

export interface GamePiece {
  title: Text;
  score: ScoreSource;
}

export type GameSource =
  | { songs: string[] }
  | { pieces: GamePiece[] }
  | { random: { pool: string[]; count: number; clef?: Clef } };

export interface GameDef {
  id: string;
  scene: GameSceneId;
  color: string;
  title: Text;
  subtitle: Text;
  intro: Text;
  chapters: [Text, Text, Text];
  ending: Text;
  source: GameSource;
  mode?: PlayMode;
  labels?: boolean;
  /** Echo game: the app plays this many notes first, then the child plays them back. */
  echo?: number;
}

const WHITE_MID = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

export const GAMES: GameDef[] = [
  {
    id: 'game-race',
    scene: 'race',
    color: '#EF476F',
    title: t('Car Race', 'Balap Mobil'),
    subtitle: t('Every right note is gas!', 'Tiap not benar = gas!'),
    intro: t('The Jungle Grand Prix is starting! Your car runs on music.', 'Lomba Balap Rimba dimulai! Mobilmu jalan dengan tenaga musik.'),
    chapters: [
      t('Engines on! Catch the yellow car.', 'Mesin menyala! Kejar mobil kuning.'),
      t('Great! Now pass the green car.', 'Hebat! Sekarang salip mobil hijau.'),
      t('The finish line is near. One more car!', 'Garis akhir sudah dekat. Satu mobil lagi!'),
    ],
    ending: t('You crossed the finish line first! Everyone cheers.', 'Kamu sampai di garis akhir paling dulu! Semua bersorak.'),
    source: { songs: ['song-twinkle', 'song-jingle', 'song-yankee', 'song-birthday'] },
    labels: true,
  },
  {
    id: 'game-rocket',
    scene: 'rocket',
    color: '#4D7CFE',
    title: t('Space Rocket', 'Roket Angkasa'),
    subtitle: t('Climb the scale to the stars', 'Naiki tangga nada sampai ke bintang'),
    intro: t('Countdown! Each note of the scale lifts the rocket higher.', 'Hitung mundur! Tiap not tangga nada mengangkat roket lebih tinggi.'),
    chapters: [
      t('Lift off through the clouds!', 'Meluncur menembus awan!'),
      t('Past the moon, keep climbing.', 'Melewati bulan, terus naik.'),
      t('The star planet is right there!', 'Planet bintang sudah di depan!'),
    ],
    ending: t('Touchdown on the star planet. What a pilot!', 'Mendarat di planet bintang. Pilot hebat!'),
    source: {
      pieces: [
        { title: t('C major', 'C mayor'), score: { notes: 'C4q D4q E4q F4q | G4q A4q B4q C5q | C5q B4q A4q G4q | F4q E4q D4q C4q | C4q E4q G4q C5q | C5w |' } },
        { title: t('G major', 'G mayor'), score: { key: 1, notes: 'G4q A4q B4q C5q | D5q E5q F#5q G5q | G5q F#5q E5q D5q | C5q B4q A4q G4q | G4q B4q D5q G5q | G5w |' } },
        { title: t('F major', 'F mayor'), score: { key: -1, notes: 'F4q G4q A4q Bb4q | C5q D5q E5q F5q | F5q E5q D5q C5q | Bb4q A4q G4q F4q | F4q A4q C5q F5q | F5w |' } },
        { title: t('A minor', 'A minor'), score: { notes: 'A3q B3q C4q D4q | E4q F4q G4q A4q | A4q G4q F4q E4q | D4q C4q B3q A3q | A3q C4q E4q A4q | A4w |' } },
      ],
    },
  },
  {
    id: 'game-train',
    scene: 'train',
    color: '#F78C35',
    title: t('Song Train', 'Kereta Lagu'),
    subtitle: t('Each part of the song adds a wagon', 'Tiap bagian lagu menyambung gerbong'),
    intro: t('All aboard! Play the song and the train picks up friends.', 'Ayo naik! Mainkan lagunya dan kereta menjemput teman-teman.'),
    chapters: [
      t('First stop: the bunny station.', 'Pemberhentian pertama: stasiun kelinci.'),
      t('Choo choo! Over the bridge.', 'Tut tut! Melewati jembatan.'),
      t('Last stretch to the big city.', 'Jalur terakhir menuju kota besar.'),
    ],
    ending: t('Everyone arrived safely. Toot toot!', 'Semua sampai dengan selamat. Tut tut!'),
    source: { songs: ['song-london', 'song-oldmac', 'song-wheels'] },
  },
  {
    id: 'game-river',
    scene: 'river',
    color: '#118AB2',
    title: t('Fruit River', 'Sungai Buah'),
    subtitle: t('Read the note on each fruit', 'Baca not di tiap buah'),
    intro: t('Fruit is floating down the river! Play its note to catch it.', 'Buah-buahan hanyut di sungai! Mainkan notnya untuk menangkap.'),
    chapters: [
      t('Here comes the first fruit. Get the net!', 'Buah pertama datang. Siapkan jaring!'),
      t('The basket is filling up.', 'Keranjang mulai penuh.'),
      t('Catch the last ones for the picnic!', 'Tangkap yang terakhir untuk piknik!'),
    ],
    ending: t('A full basket! Picnic time.', 'Keranjang penuh! Saatnya piknik.'),
    source: { random: { pool: ['C4', 'D4', 'E4', 'F4', 'G4'], count: 15 } },
    labels: true,
  },
  {
    id: 'game-diver',
    scene: 'diver',
    color: '#06A77D',
    title: t('Deep Sea Diver', 'Penyelam Laut'),
    subtitle: t('Dive deeper with every note', 'Menyelam lebih dalam tiap not'),
    intro: t('Down to the treasure! Your music is the diver\'s air.', 'Menyelam ke harta karun! Musikmu adalah udara si penyelam.'),
    chapters: [
      t('Splash! Say hello to the fish.', 'Byur! Sapa ikan-ikan.'),
      t('It is getting darker. Keep going.', 'Mulai gelap. Terus menyelam.'),
      t('The treasure chest is close!', 'Peti harta sudah dekat!'),
    ],
    ending: t('Treasure found! Shiny pearls for everyone.', 'Harta ditemukan! Mutiara berkilau untuk semua.'),
    source: { songs: ['song-row', 'song-ode', 'song-auclair'] },
  },
  {
    id: 'game-garden',
    scene: 'garden',
    color: '#3FB56B',
    title: t('Flower Garden', 'Kebun Bunga'),
    subtitle: t('Play on the beat, flowers bloom', 'Main tepat ketukan, bunga mekar'),
    intro: t('Listen to the clicks and play with the beat. Every note waters a flower.', 'Dengarkan ketukannya dan main bersama ketukan. Tiap not menyiram bunga.'),
    chapters: [
      t('Water the first flower bed.', 'Siram bedeng bunga pertama.'),
      t('Lovely! Now the second bed.', 'Cantik! Sekarang bedeng kedua.'),
      t('The last bed, then the garden is full.', 'Bedeng terakhir, lalu kebun penuh.'),
    ],
    ending: t('The whole garden is in bloom!', 'Seluruh kebun bermekaran!'),
    source: { songs: ['song-hotcross', 'song-mary', 'song-twinkle'] },
    mode: 'tempo',
    labels: true,
  },
  {
    id: 'game-fire',
    scene: 'fire',
    color: '#D62839',
    title: t('Chord Firefighters', 'Pemadam Akor'),
    subtitle: t('Chords spray the water', 'Akor menyemprotkan air'),
    intro: t('Fire! Play the chords together to spray water.', 'Kebakaran! Mainkan akornya bersamaan untuk menyemprot air.'),
    chapters: [
      t('Save the bunny house!', 'Selamatkan rumah kelinci!'),
      t('Next, the bear house.', 'Berikutnya, rumah beruang.'),
      t('One more house. You can do it!', 'Satu rumah lagi. Kamu pasti bisa!'),
    ],
    ending: t('All fires out. Hero firefighter!', 'Semua api padam. Pemadam pahlawan!'),
    source: {
      pieces: [
        { title: t('C F G chords', 'Akor C F G'), score: { notes: '[C4E4G4]h [C4E4G4]h | [C4F4A4]h [C4F4A4]h | [B3D4G4]h [B3D4G4]h | [C4E4G4]w | [C4F4A4]h [C4E4G4]h | [B3D4G4]h [C4E4G4]h |' } },
        { title: t('Thirds', 'Terts'), score: { notes: '[C4E4]h [D4F4]h | [E4G4]h [F4A4]h | [G4B4]h [F4A4]h | [E4G4]h [D4F4]h | [C4E4]w |' } },
      ],
    },
    labels: true,
  },
  {
    id: 'game-dino',
    scene: 'dino',
    color: '#8D6E3F',
    title: t('Dino Jump', 'Dino Lompat'),
    subtitle: t('Low notes with the left hand', 'Not rendah dengan tangan kiri'),
    intro: t('Baby dino is going home. Play the low notes to jump over the rocks!', 'Bayi dino mau pulang. Mainkan not rendah untuk melompati batu!'),
    chapters: [
      t('Jump over the rocks!', 'Lompati batu-batu!'),
      t('Across the volcano path.', 'Melewati jalan gunung api.'),
      t('Home is just ahead.', 'Rumah sudah di depan.'),
    ],
    ending: t('Dino is home with mama. Roar!', 'Dino sampai di rumah bersama ibunya. Rawr!'),
    source: { random: { pool: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'], count: 15, clef: 'bass' } },
    labels: true,
  },
  {
    id: 'game-parrot',
    scene: 'parrot',
    color: '#2BB3C9',
    title: t('Copy Parrot', 'Burung Beo'),
    subtitle: t('Listen, then play it back', 'Dengarkan, lalu tirukan'),
    intro: t('Polly the parrot sings three notes. Listen carefully and play them back!', 'Beo menyanyikan tiga not. Dengarkan baik-baik lalu tirukan!'),
    chapters: [
      t('Polly starts with easy tunes.', 'Beo mulai dengan nada mudah.'),
      t('Now some bigger jumps.', 'Sekarang lompatan lebih besar.'),
      t('The last songs of the day.', 'Lagu terakhir hari ini.'),
    ],
    ending: t('Polly is so proud. Squawk! Great ears!', 'Beo bangga sekali. Kwak! Telingamu hebat!'),
    source: { random: { pool: ['C4', 'D4', 'E4', 'F4', 'G4'], count: 12 } },
    echo: 3,
    labels: true,
  },
  {
    id: 'game-balloon',
    scene: 'balloon',
    color: '#E8559B',
    title: t('Note Balloons', 'Balon Not'),
    subtitle: t('Play the note to pop the balloon', 'Mainkan notnya untuk meletuskan balon'),
    intro: t('Balloons are floating up! Each one has a note. Play it to pop!', 'Balon-balon terbang! Tiap balon punya not. Mainkan untuk meletuskannya!'),
    chapters: [
      t('Pop the first balloons.', 'Letuskan balon pertama.'),
      t('More balloons coming!', 'Balon lagi berdatangan!'),
      t('The last bunch. Pop pop pop!', 'Rombongan terakhir. Dor dor dor!'),
    ],
    ending: t('Every balloon popped. Party time!', 'Semua balon meletus. Saatnya pesta!'),
    source: { random: { pool: WHITE_MID, count: 15 } },
  },
];

/** The pieces a game can be played with, for the chooser on its intro card. */
export function gamePieces(g: GameDef): GamePiece[] {
  const s = g.source;
  if ('songs' in s) return s.songs.map((id) => SONGS.find((x) => x.id === id)!).map((x) => ({ title: x.title, score: x.score }));
  if ('pieces' in s) return s.pieces;
  return [{ title: t('Surprise notes', 'Not acak'), score: { notes: '' } }];
}

/** The score for one play: fixed, or freshly random. */
export function gameScore(g: GameDef, piece: number, seed: number): ScoreSource {
  const s = g.source;
  if ('random' in s) {
    return { clef: s.random.clef, notes: randomNotes(s.random.pool, s.random.count, seed) };
  }
  return gamePieces(g)[piece % gamePieces(g).length].score;
}
