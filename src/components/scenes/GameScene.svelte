<script lang="ts">
  import type { Component } from 'svelte';
  import RaceScene from './RaceScene.svelte';
  import RiverScene from './RiverScene.svelte';
  import RocketScene from './RocketScene.svelte';
  import TrainScene from './TrainScene.svelte';
  import DiverScene from './DiverScene.svelte';
  import GardenScene from './GardenScene.svelte';
  import FireScene from './FireScene.svelte';
  import DinoScene from './DinoScene.svelte';
  import ParrotScene from './ParrotScene.svelte';
  import BalloonScene from './BalloonScene.svelte';
  import type { SceneProps } from '../../lib/storyEngine';
  import type { GameSceneId } from '../../lib/games/games';

  let { scene, ...rest }: SceneProps & { scene: GameSceneId } = $props();

  const SCENES: Record<GameSceneId, Component<SceneProps>> = {
    race: RaceScene,
    river: RiverScene,
    rocket: RocketScene,
    train: TrainScene,
    diver: DiverScene,
    garden: GardenScene,
    fire: FireScene,
    dino: DinoScene,
    parrot: ParrotScene,
    balloon: BalloonScene,
  };
  const Scene = $derived(SCENES[scene]);
</script>

<div class="scene" aria-hidden="true">
  <Scene {...rest} />
</div>

<style>
  .scene,
  .scene :global(> svg) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .scene :global(.oops) {
    animation: sceneOops 0.36s ease-in-out;
  }

  .scene :global(.hop-in) {
    animation: hopIn 0.5s ease-out;
  }

  @keyframes sceneOops {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-9px); }
    75% { transform: translateX(9px); }
  }

  @keyframes hopIn {
    0% { transform: translateY(-14px); }
    40% { transform: translateY(-56px); }
    100% { transform: translateY(0); }
  }
</style>
