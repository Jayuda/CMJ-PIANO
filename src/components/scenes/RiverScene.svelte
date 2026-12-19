<script lang="ts">
  import { untrack } from 'svelte';
  import Buddy from './Buddy.svelte';
  import Cloud from './Cloud.svelte';
  import Fruit from './Fruit.svelte';
  import { fruitKind, wrap, type SceneProps } from '../../lib/storyEngine';

  let { s, mascot, hat, mood }: SceneProps = $props();

  const FLOW = 62; // px per second
  const GAP = 250;
  const ENTER_X = 760;
  const HAND = { x: 470, y: 300 };
  const BASKET = { x: 150, y: 300 };

  let fruitX = $state(ENTER_X);
  let net = $state({ ...HAND });
  let caught = $state<{ kind: number; x: number; y: number; at: number } | null>(null);
  let lastUnit = untrack(() => s.unit);
  let lastTime = untrack(() => s.time);

  const kindAt = (i: number) => fruitKind(s.tokens[i], i);
  const bobY = (x: number, t: number) => 218 + Math.sin(x / 70 + t * 2) * 7;

  // The river keeps flowing on its own clock; typing only moves the net.
  $effect(() => {
    const { time, unit, units, typed, text } = s;
    untrack(() => {
      const dt = Math.max(0, time - lastTime);
      lastTime = time;
      if (unit !== lastUnit) {
        caught = { kind: kindAt(lastUnit), x: fruitX, y: bobY(fruitX, time), at: time };
        lastUnit = unit;
        fruitX = Math.min(900, fruitX + GAP);
      } else {
        fruitX -= FLOW * dt;
        if (fruitX < -70) fruitX = 1070; // missed: the same fruit floats round again
      }
      const reach = unit < units && text ? typed / text.length : 0;
      const aimX = HAND.x + (fruitX - HAND.x) * reach;
      const aimY = HAND.y - 40 + (bobY(fruitX, time) - HAND.y + 40) * reach;
      const ease = Math.min(1, dt * 12);
      net = { x: net.x + (aimX - net.x) * ease, y: net.y + (aimY - net.y) * ease };
    });
  });

  const fly = $derived(caught ? Math.min(1, (s.time - caught.at) / 0.7) : 1);
  const inBasket = $derived(Math.max(0, s.unit - (fly < 1 ? 1 : 0)));
  const labelW = $derived(Math.max(58, s.text.length * 21 + 26));
</script>

<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice">
  <rect width="1000" height="400" fill="#BDEBFB" />
  <Cloud x={wrap(200, s.time * 8, 1300)} y={96} scale={0.8} />
  <Cloud x={wrap(800, s.time * 8, 1300)} y={110} scale={0.9} />
  <path d="M0 150 Q160 92 330 144 T660 138 T1000 130 V400 H0 Z" fill="#8FD694" />
  {#each [60, 250, 610, 800, 950] as x, i}
    <rect x={x - 7} y="112" width="14" height="52" rx="6" fill="#9C6B43" />
    <circle cx={x} cy="96" r="36" fill={i % 2 ? '#3FA66B' : '#52B97B'} />
    {#each [[-14, -8], [12, -2], [-2, 14]] as [dx, dy]}
      <circle cx={x + dx} cy={96 + dy} r="5.5" fill={i % 2 ? '#FF9F1C' : '#EF3E4A'} />
    {/each}
  {/each}
  <!-- River -->
  <path d="M0 168 H1000 V290 H0 Z" fill="#4CC3EA" />
  <path d="M0 168 H1000 V178 H0 Z" fill="#2FA8D3" opacity="0.5" />
  {#each Array.from({ length: 14 }) as _, i}
    {@const x = wrap(i * 97, s.time * (FLOW + (i % 3) * 14), 1358)}
    <path d={`M${x} ${190 + (i % 5) * 20} q14 -8 28 0 t28 0`} fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.6" />
  {/each}

  {#each [2, 1] as ahead}
    {#if s.unit + ahead < s.units}
      {@const x = fruitX + GAP * ahead}
      <Fruit kind={kindAt(s.unit + ahead)} {x} y={bobY(x, s.time)} scale={0.8} rotate={Math.sin(s.time * 1.6 + ahead) * 10} />
    {/if}
  {/each}

  {#if s.unit < s.units}
    {@const y = bobY(fruitX, s.time)}
    <ellipse cx={fruitX} cy={y + 24} rx="40" ry="8" fill="#FFFFFF" opacity="0.45" />
    <Fruit kind={kindAt(s.unit)} x={fruitX} {y} scale={1.1} rotate={Math.sin(s.time * 1.6) * 8} />
    {#if s.text}
      <g transform={`translate(${Math.max(labelW / 2 + 8, Math.min(992 - labelW / 2, fruitX))} ${y - 66})`}>
        <rect x={-labelW / 2} y="-22" width={labelW} height="42" rx="21" fill="#FFFFFF" stroke="#FFB703" stroke-width="4" />
        <text y="9" text-anchor="middle" font-size="29" font-weight="900" letter-spacing="2"><tspan fill="#2A9D5C">{s.text.slice(0, s.typed)}</tspan><tspan fill="#1E354D">{s.text.slice(s.typed)}</tspan></text>
      </g>
    {/if}
  {/if}

  <!-- Near bank -->
  <path d="M0 292 Q120 276 260 290 T560 288 T1000 284 V400 H0 Z" fill="#6CC070" />
  {#each [330, 610, 700, 880, 960] as x, i}
    <circle cx={x} cy={360 - (i % 2) * 24} r="6" fill={i % 2 ? '#FFE066' : '#FF8FAB'} />
  {/each}

  <!-- Net -->
  <line x1={HAND.x + 34} y1={HAND.y + 16} x2={net.x} y2={net.y + 8} stroke="#9C6B43" stroke-width="8" stroke-linecap="round" />
  <path d={`M${net.x - 38} ${net.y} Q${net.x} ${net.y + 70} ${net.x + 38} ${net.y} Z`} fill="#FFFFFF" opacity="0.45" />
  <path d={`M${net.x - 26} ${net.y + 4} L${net.x + 10} ${net.y + 32} M${net.x + 26} ${net.y + 4} L${net.x - 10} ${net.y + 32}`} stroke="#FFFFFF" stroke-width="3" />
  <ellipse cx={net.x} cy={net.y} rx="39" ry="11" fill="none" stroke="#EF476F" stroke-width="7" />

  <!-- Basket -->
  {#each Array.from({ length: Math.min(inBasket, 12) }) as _, i}
    <Fruit kind={kindAt(i)} x={BASKET.x - 48 + (i % 4) * 32} y={BASKET.y + 14 - Math.floor(i / 4) * 22} scale={0.62} rotate={i * 40} />
  {/each}
  <path d={`M${BASKET.x - 76} ${BASKET.y + 16} H${BASKET.x + 76} L${BASKET.x + 58} ${BASKET.y + 84} H${BASKET.x - 58} Z`} fill="#D69A5B" />
  <path d={`M${BASKET.x - 70} ${BASKET.y + 38} H${BASKET.x + 70} M${BASKET.x - 64} ${BASKET.y + 60} H${BASKET.x + 64}`} stroke="#B87B3D" stroke-width="5" />
  <rect x={BASKET.x - 82} y={BASKET.y + 8} width="164" height="15" rx="7.5" fill="#B87B3D" />

  <g class:oops={s.oops}>
    <Buddy {mascot} {hat} {mood} x={HAND.x} y={326} size={136} />
  </g>

  {#if caught && fly < 1}
    <Fruit
      kind={caught.kind}
      x={caught.x + (BASKET.x - caught.x) * fly}
      y={caught.y + (BASKET.y - caught.y) * fly - Math.sin(fly * Math.PI) * 110}
      rotate={fly * 360}
    />
  {/if}
</svg>
