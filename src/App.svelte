<script lang="ts">
  import { onMount } from 'svelte';
  import Backdrop from './components/Backdrop.svelte';
  import HomeScreen from './components/HomeScreen.svelte';
  import TrainingMap from './components/TrainingMap.svelte';
  import PlayScreen from './components/PlayScreen.svelte';
  import SongPicker from './components/SongPicker.svelte';
  import GamePicker from './components/GamePicker.svelte';
  import GameScreen from './components/GameScreen.svelte';
  import SettingsModal from './components/SettingsModal.svelte';
  import ClosetModal from './components/ClosetModal.svelte';
  import CelebrationModal from './components/CelebrationModal.svelte';
  import AddSongModal from './components/AddSongModal.svelte';
  import { bindComputerKeyboard, setSensitivity, startMic, stopMic } from './lib/input/noteInput.svelte';
  import { LESSONS, nextLesson } from './lib/music/curriculum';
  import { allSongs } from './lib/music/songs';
  import { GAMES, type GameDef } from './lib/games/games';
  import { defaultProgress, deleteCustomSong, loadProgress, resetProgress, saveCustomSong, saveResult, updateSettings } from './lib/storage';
  import type { CustomSong, HatId, Lesson, PlayerProgress, Settings, Song, Summary } from './lib/types';

  type Route =
    | { name: 'home' }
    | { name: 'training' }
    | { name: 'lesson'; lesson: Lesson }
    | { name: 'songs' }
    | { name: 'song'; song: Song }
    | { name: 'games' }
    | { name: 'game'; game: GameDef };

  let progress = $state<PlayerProgress>(defaultProgress());
  let route = $state<Route>({ name: 'home' });
  let playKey = $state(0);
  let modal = $state<'settings' | 'closet' | 'addSong' | null>(null);
  let celebration = $state<{ summary: Summary; hats: HatId[] } | null>(null);
  const settings = $derived(progress.settings);
  const songs = $derived(allSongs(progress.custom_songs));

  let micKey = '';
  function syncMic(s: Settings) {
    const key = s.mic_device ?? '';
    if (key === micKey) {
      setSensitivity(s.mic_sensitivity);
      return;
    }
    micKey = key;
    startMic(s.mic_device, s.mic_sensitivity);
  }

  onMount(() => {
    bindComputerKeyboard();
    loadProgress()
      .catch(() => defaultProgress())
      .then((p) => {
        progress = p;
        micKey = '\u0000'; // force the first start
        syncMic(p.settings);
      });
    return () => {
      stopMic();
    };
  });

  async function changeSettings(next: Settings) {
    progress = { ...progress, settings: next };
    syncMic(next);
    try {
      progress = await updateSettings(next);
    } catch {
      // keep the local change
    }
  }

  function go(next: Route) {
    celebration = null;
    route = next;
    playKey++;
  }

  const currentId = $derived(
    route.name === 'lesson' ? route.lesson.id : route.name === 'song' ? route.song.id : route.name === 'game' ? route.game.id : null
  );

  async function finished(summary: Summary) {
    if (!currentId) return;
    try {
      const out = await saveResult(currentId, summary.stars, summary.accuracy);
      progress = out.progress;
      celebration = { summary, hats: out.newly_unlocked_hats };
    } catch {
      celebration = { summary, hats: [] };
    }
  }

  function back() {
    celebration = null;
    if (route.name === 'lesson') route = { name: 'training' };
    else if (route.name === 'song') route = { name: 'songs' };
    else if (route.name === 'game') route = { name: 'games' };
    else route = { name: 'home' };
  }

  const next = $derived.by((): Route | null => {
    if (route.name === 'lesson') {
      const n = nextLesson(route.lesson.id);
      return n ? { name: 'lesson', lesson: n } : null;
    }
    if (route.name === 'song') {
      const i = songs.findIndex((s) => s.id === (route as { song: Song }).song.id);
      return i >= 0 && i + 1 < songs.length ? { name: 'song', song: songs[i + 1] } : null;
    }
    if (route.name === 'game') {
      const i = GAMES.findIndex((g) => g.id === (route as { game: GameDef }).game.id);
      return i + 1 < GAMES.length ? { name: 'game', game: GAMES[i + 1] } : null;
    }
    return null;
  });

  async function addSong(song: CustomSong) {
    progress = await saveCustomSong(song);
    modal = null;
  }

  async function removeSong(id: string) {
    progress = await deleteCustomSong(id);
  }
</script>

<Backdrop />

<main>
  {#if route.name === 'home'}
    <HomeScreen
      {progress}
      onOpen={(name) => go({ name })}
      onSettings={() => (modal = 'settings')}
      onCloset={() => (modal = 'closet')}
    />
  {:else if route.name === 'training'}
    <TrainingMap {progress} onBack={() => go({ name: 'home' })} onPlay={(lesson) => go({ name: 'lesson', lesson })} />
  {:else if route.name === 'lesson'}
    {#key playKey}
      <PlayScreen
        id={route.lesson.id}
        piece={route.lesson}
        title={route.lesson.title[settings.language]}
        tip={route.lesson.tip[settings.language]}
        {settings}
        subtitle={`${LESSONS.indexOf(route.lesson) + 1} / ${LESSONS.length}`}
        onBack={back}
        onDone={finished}
      />
    {/key}
  {:else if route.name === 'songs'}
    <SongPicker
      {progress}
      {songs}
      onBack={() => go({ name: 'home' })}
      onPlay={(song) => go({ name: 'song', song })}
      onAdd={() => (modal = 'addSong')}
      onDelete={removeSong}
    />
  {:else if route.name === 'song'}
    {#key playKey}
      <PlayScreen
        id={route.song.id}
        piece={route.song}
        title={route.song.title[settings.language]}
        subtitle={route.song.origin[settings.language]}
        {settings}
        modeSwitch
        onBack={back}
        onDone={finished}
      />
    {/key}
  {:else if route.name === 'games'}
    <GamePicker {progress} onBack={() => go({ name: 'home' })} onPlay={(game) => go({ name: 'game', game })} />
  {:else if route.name === 'game'}
    {#key playKey}
      <GameScreen game={route.game} {settings} onBack={back} onDone={finished} />
    {/key}
  {/if}
</main>

{#if celebration}
  <CelebrationModal
    summary={celebration.summary}
    hats={celebration.hats}
    {settings}
    hasNext={next !== null}
    onBack={back}
    onReplay={() => go(route)}
    onNext={() => next && go(next)}
  />
{/if}

{#if modal === 'settings'}
  <SettingsModal {settings} onChange={changeSettings} onClose={() => (modal = null)} onReset={async () => (progress = await resetProgress())} />
{:else if modal === 'closet'}
  <ClosetModal {progress} onChange={changeSettings} onClose={() => (modal = null)} />
{:else if modal === 'addSong'}
  <AddSongModal {settings} onSave={addSong} onClose={() => (modal = null)} />
{/if}

<style>
  main {
    position: relative;
    z-index: 1;
    height: 100%;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  }
</style>
