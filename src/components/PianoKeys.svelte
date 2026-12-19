<script lang="ts">
  import { isBlackKey, midiName, NOTE_COLORS, spellMidi, type NoteNames } from '../lib/music/theory';

  interface Props {
    /** Lowest and highest key shown (snapped out to whole C-to-B octaves). */
    low?: number;
    high?: number;
    /** Keys to press now (pulse blue). */
    targets?: number[];
    /** Key that was just played right / wrong. */
    good?: number | null;
    wrong?: number | null;
    /** Keys currently held (from touch or keyboard). */
    held?: number[];
    /** Key heard by the microphone right now. */
    heard?: number | null;
    names?: NoteNames | null;
    height?: number;
    onpress?: (midi: number) => void;
    onrelease?: (midi: number) => void;
  }

  let {
    low = 60,
    high = 72,
    targets = [],
    good = null,
    wrong = null,
    held = [],
    heard = null,
    names = 'letters',
    height = 150,
    onpress,
    onrelease,
  }: Props = $props();

  const first = $derived(Math.floor(Math.min(low, high - 11) / 12) * 12);
  const last = $derived(Math.ceil((Math.max(high, low + 11) + 1) / 12) * 12);
  const keys = $derived(Array.from({ length: last - first + 1 }, (_, i) => first + i));
  const whites = $derived(keys.filter((k) => !isBlackKey(k)));

  function whiteIndex(midi: number): number {
    return whites.findIndex((w) => w === midi);
  }

  function blackLeft(midi: number): number {
    // A black key sits across the line after the white key below it.
    const below = whiteIndex(midi - 1);
    return ((below + 1) / whites.length) * 100;
  }

  const pointerKey = new Map<number, number>();

  function down(e: PointerEvent, midi: number) {
    e.preventDefault();
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    pointerKey.set(e.pointerId, midi);
    onpress?.(midi);
  }

  function enter(e: PointerEvent, midi: number) {
    // Sliding a finger across keys plays each one, like a glissando.
    if (!pointerKey.has(e.pointerId) || pointerKey.get(e.pointerId) === midi) return;
    onrelease?.(pointerKey.get(e.pointerId)!);
    pointerKey.set(e.pointerId, midi);
    onpress?.(midi);
  }

  function up(e: PointerEvent) {
    const midi = pointerKey.get(e.pointerId);
    if (midi === undefined) return;
    pointerKey.delete(e.pointerId);
    onrelease?.(midi);
  }

  function cls(midi: number) {
    return {
      target: targets.includes(midi),
      good: good === midi,
      wrong: wrong === midi,
      held: held.includes(midi),
      heard: heard === midi,
    };
  }
</script>

<svelte:window onpointerup={up} onpointercancel={up} />

<div class="piano" style={`height: ${height}px`} role="group" aria-label="piano">
  {#each whites as midi}
    {@const p = spellMidi(midi)}
    <button
      class="white"
      class:target={cls(midi).target}
      class:good={cls(midi).good}
      class:wrong={cls(midi).wrong}
      class:held={cls(midi).held}
      class:heard={cls(midi).heard}
      style={`--note: ${NOTE_COLORS[p.step]}`}
      aria-label={midiName(midi, 'letters') + p.octave}
      onpointerdown={(e) => down(e, midi)}
      onpointerenter={(e) => enter(e, midi)}
    >
      {#if names}
        <span class="name" class:middle-c={midi === 60}>{midiName(midi, names)}</span>
      {/if}
    </button>
  {/each}
  {#each keys.filter(isBlackKey) as midi}
    <button
      class="black"
      class:target={cls(midi).target}
      class:good={cls(midi).good}
      class:wrong={cls(midi).wrong}
      class:held={cls(midi).held}
      class:heard={cls(midi).heard}
      style={`left: ${blackLeft(midi)}%; width: ${(100 / whites.length) * 0.62}%`}
      aria-label={midiName(midi, 'letters') + spellMidi(midi).octave}
      onpointerdown={(e) => down(e, midi)}
      onpointerenter={(e) => enter(e, midi)}
    ></button>
  {/each}
</div>

<style>
  .piano {
    position: relative;
    display: flex;
    width: 100%;
    padding: 0 4px 6px;
    border-radius: 18px;
    background: linear-gradient(180deg, #3b2f5c, #261d40);
    touch-action: none;
  }

  button {
    transition: background 0.1s ease, transform 0.08s ease;
  }

  button:hover:not(:disabled) {
    transform: none;
  }

  .white {
    position: relative;
    flex: 1;
    margin: 0 1.5px;
    border-radius: 0 0 12px 12px;
    background: linear-gradient(180deg, #ffffff 70%, #edf2f8);
    box-shadow: inset 0 -6px 0 #d6dfea;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 12px;
  }

  .name {
    font-size: 15px;
    font-weight: 900;
    color: var(--note);
  }

  .name.middle-c {
    padding: 1px 7px;
    border-radius: 99px;
    background: var(--note);
    color: #ffffff;
  }

  .black {
    position: absolute;
    top: 0;
    height: 60%;
    transform: translateX(-50%);
    border-radius: 0 0 8px 8px;
    background: linear-gradient(180deg, #2b2d42, #11121c);
    box-shadow: inset 0 -5px 0 #000000;
    z-index: 2;
  }

  .black:hover:not(:disabled),
  .black:active:not(:disabled) {
    transform: translateX(-50%);
  }

  .white.target {
    background: linear-gradient(180deg, #d9e9ff 30%, #9cc4ff);
    animation: pulse 1s ease-in-out infinite;
  }

  .black.target {
    background: linear-gradient(180deg, #5b9cff, #2f6fe0);
    animation: pulse 1s ease-in-out infinite;
  }

  .white.held,
  .white.heard {
    background: linear-gradient(180deg, #f3f6fa, #dfe7f1);
    box-shadow: inset 0 -2px 0 #c6d2e0;
  }

  .black.held,
  .black.heard {
    background: #454866;
  }

  .white.good {
    background: linear-gradient(180deg, #c9f4d8, #6fd394);
  }

  .black.good {
    background: #2bb673;
  }

  .white.wrong {
    background: linear-gradient(180deg, #ffe7c7, #ffbf73);
  }

  .black.wrong {
    background: #f08a24;
  }

  @keyframes pulse {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.12); }
  }
</style>
