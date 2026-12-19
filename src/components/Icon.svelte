<script lang="ts" module>
  /** Stroke icons on a 24 x 24 grid. No font or emoji is involved, so they always render. */
  const PATHS = {
    back: 'M15 5 L8 12 L15 19',
    next: 'M9 5 L16 12 L9 19',
    play: 'M8 5 L19 12 L8 19 Z',
    stop: 'M7 7 H17 V17 H7 Z',
    replay: 'M5 12 A7 7 0 1 0 8 6.3 M8 2.5 V6.5 H4',
    close: 'M6 6 L18 18 M18 6 L6 18',
    check: 'M5 12.5 L10 17 L19 7',
    plus: 'M12 5 V19 M5 12 H19',
    lock: 'M7 11 V8 A5 5 0 0 1 17 8 V11 M5.5 11 H18.5 V20 H5.5 Z',
    mic: 'M12 3 A3 3 0 0 1 15 6 V11 A3 3 0 0 1 9 11 V6 A3 3 0 0 1 12 3 Z M6 11 A6 6 0 0 0 18 11 M12 17 V21 M8.5 21 H15.5',
    micOff: 'M12 3 A3 3 0 0 1 15 6 V11 A3 3 0 0 1 9 11 V6 A3 3 0 0 1 12 3 Z M6 11 A6 6 0 0 0 18 11 M12 17 V21 M4 4 L20 20',
    speaker: 'M4 9 H8 L13 5 V19 L8 15 H4 Z M16.5 9 A4 4 0 0 1 16.5 15 M19 6.5 A8 8 0 0 1 19 17.5',
    speakerOff: 'M4 9 H8 L13 5 V19 L8 15 H4 Z M16 9.5 L21 14.5 M21 9.5 L16 14.5',
    voice: 'M4 18 V15 A4 4 0 0 1 8 11 H10 A4 4 0 0 1 14 15 V18 M9 3 A3.5 3.5 0 1 1 9 10 A3.5 3.5 0 1 1 9 3 M17 7 A5 5 0 0 1 17 13 M19.5 4.5 A8.5 8.5 0 0 1 19.5 15.5',
    settings: 'M12 8.5 A3.5 3.5 0 1 1 12 15.5 A3.5 3.5 0 1 1 12 8.5 M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.3 5.3 L7 7 M17 17 L18.7 18.7 M5.3 18.7 L7 17 M17 7 L18.7 5.3',
    star: 'M12 3 L14.7 8.6 L20.8 9.4 L16.4 13.6 L17.5 19.7 L12 16.8 L6.5 19.7 L7.6 13.6 L3.2 9.4 L9.3 8.6 Z',
    ear: 'M7 9 A5 5 0 0 1 17 9 C17 12 14 13 14 16 A3 3 0 0 1 8.5 17.5 M10 9.5 A2 2 0 0 1 14 9.5 C14 11 12 11.5 12 13',
    note: 'M9 18 V5 L19 3 V16 M9 18 A2.5 2.5 0 1 1 4 18 A2.5 2.5 0 1 1 9 18 M19 16 A2.5 2.5 0 1 1 14 16 A2.5 2.5 0 1 1 19 16',
    piano: 'M3 5 H21 V19 H3 Z M7.5 5 V19 M12 5 V19 M16.5 5 V19 M6 5 V12 H9 V5 M15 5 V12 H18 V5',
    book: 'M4 5 A2 2 0 0 1 6 3 H12 V20 H6 A2 2 0 0 0 4 22 Z M12 3 H18 A2 2 0 0 1 20 5 V22 A2 2 0 0 0 18 20 H12',
    game: 'M7 8 H17 A4 4 0 0 1 21 12 V14 A3 3 0 0 1 15.5 15.5 L14.5 14 H9.5 L8.5 15.5 A3 3 0 0 1 3 14 V12 A4 4 0 0 1 7 8 Z M7.5 10.5 V13.5 M6 12 H9 M15.5 11 H15.6 M17.5 13 H17.6',
    hat: 'M3 17 C6 15 18 15 21 17 C18 19 6 19 3 17 Z M7 16 L8.5 7 C10 5.5 14 5.5 15.5 7 L17 16',
    globe: 'M12 3 A9 9 0 1 1 12 21 A9 9 0 1 1 12 3 M3 12 H21 M12 3 C8.5 7 8.5 17 12 21 M12 3 C15.5 7 15.5 17 12 21',
    trash: 'M5 7 H19 M10 7 V4.5 H14 V7 M7 7 L8 20 H16 L17 7 M10.5 11 V16 M13.5 11 V16',
    metronome: 'M8 21 L10 3 H14 L16 21 Z M12 15 L17 6 M7.5 17 H16.5',
    keyboard: 'M3 6 H21 V18 H3 Z M6 9.5 H6.1 M9 9.5 H9.1 M12 9.5 H12.1 M15 9.5 H15.1 M18 9.5 H18.1 M6 12.5 H6.1 M9 12.5 H9.1 M12 12.5 H12.1 M15 12.5 H15.1 M18 12.5 H18.1 M8 15.5 H16',
    trophy: 'M8 4 H16 V9 A4 4 0 0 1 8 9 Z M8 6 H4.5 A3 3 0 0 0 8 10.5 M16 6 H19.5 A3 3 0 0 1 16 10.5 M12 13 V17 M8.5 20 H15.5 L15 17 H9 Z',
  } as const;

  export type IconName = keyof typeof PATHS;
  const FILLED: IconName[] = ['play', 'star', 'stop'];
</script>

<script lang="ts">
  interface Props {
    name: IconName;
    size?: number;
    /** Fill closed shapes (stars and play buttons look friendlier solid). */
    filled?: boolean;
    stroke?: number;
  }

  let { name, size = 22, filled, stroke = 2.4 }: Props = $props();
  const solid = $derived(filled ?? FILLED.includes(name));
</script>

<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={solid ? 'currentColor' : 'none'}
  stroke="currentColor"
  stroke-width={stroke}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={PATHS[name]} />
</svg>

<style>
  .icon {
    flex-shrink: 0;
    display: block;
  }
</style>
