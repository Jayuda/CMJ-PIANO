<script lang="ts">
  import Icon from './Icon.svelte';
  import TopBar from './TopBar.svelte';
  import { UI } from '../lib/i18n';
  import { isUnlocked, LESSONS, UNITS } from '../lib/music/curriculum';
  import type { Lesson, PlayerProgress } from '../lib/types';

  let { progress, onBack, onPlay }: { progress: PlayerProgress; onBack: () => void; onPlay: (l: Lesson) => void } = $props();
  const lang = $derived(progress.settings.language);
  const t = $derived(UI[lang]);
  const nextUp = $derived(LESSONS.find((l) => !progress.results[l.id]?.stars)?.id ?? null);

  // Scroll the next lesson into view when the map opens.
  function focusNext(node: HTMLElement, active: boolean) {
    if (active) requestAnimationFrame(() => node.scrollIntoView({ block: 'center' }));
  }
</script>

<div class="screen">
  <TopBar title={t.training} subtitle={t.trainingSub} settings={progress.settings} {onBack} />

  <div class="map">
    {#each UNITS as unit, u}
      <section class="unit" style={`--c: ${unit.color}`}>
        <div class="unit-head">
          <span class="num">{u + 1}</span>
          <div>
            <h3>{unit.title[lang]}</h3>
            <p>{unit.subtitle[lang]}</p>
          </div>
        </div>
        <div class="lessons">
          {#each unit.lessons as lesson, i}
            {@const stars = progress.results[lesson.id]?.stars ?? 0}
            {@const open = isUnlocked(lesson.id, progress.results)}
            <button
              class="lesson"
              class:next={lesson.id === nextUp}
              class:done={stars > 0}
              disabled={!open}
              title={open ? '' : t.locked}
              onclick={() => onPlay(lesson)}
              use:focusNext={lesson.id === nextUp}
            >
              <span class="dot">
                {#if !open}
                  <Icon name="lock" size={22} />
                {:else if stars > 0}
                  <Icon name="check" size={26} stroke={3.4} />
                {:else}
                  {i + 1}
                {/if}
              </span>
              <span class="name">{lesson.title[lang]}</span>
              <span class="stars">
                {#each [1, 2, 3] as k}
                  <span class:earned={stars >= k}><Icon name="star" size={16} /></span>
                {/each}
              </span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</div>

<style>
  .screen {
    height: 100%;
    max-width: 1100px;
    margin: 0 auto;
    padding: 14px 22px 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .map {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-bottom: 24vh;
  }

  .unit {
    padding: 16px 18px 18px;
    border-radius: 28px;
    background: var(--card-bg);
    border: 4px solid color-mix(in srgb, var(--c) 45%, #ffffff);
    box-shadow: var(--shadow-soft);
  }

  .unit-head {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 12px;
  }

  .num {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: var(--c);
    color: #ffffff;
    font-size: 24px;
    font-weight: 900;
  }

  h3 {
    margin: 0;
    font-size: 21px;
    font-weight: 900;
  }

  .unit-head p {
    margin: 0;
    font-weight: 700;
    color: var(--ink-soft);
  }

  .lessons {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px;
  }

  .lesson {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 12px 8px;
    border-radius: 20px;
    background: #ffffff;
    border: 3px solid #e3edf5;
  }

  .lesson:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .lesson.next {
    border-color: var(--c);
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--c) 25%, transparent);
    animation: floatSlow 2.4s ease-in-out infinite;
  }

  .dot {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--c) 20%, #ffffff);
    color: color-mix(in srgb, var(--c) 70%, #10202f);
    font-size: 22px;
    font-weight: 900;
  }

  .done .dot {
    background: var(--c);
    color: #ffffff;
  }

  .name {
    font-size: 15px;
    font-weight: 900;
    text-align: center;
    line-height: 1.2;
  }

  .stars {
    display: flex;
    gap: 2px;
    color: #d5dee8;
  }

  .stars .earned {
    color: #ffb703;
  }
</style>
