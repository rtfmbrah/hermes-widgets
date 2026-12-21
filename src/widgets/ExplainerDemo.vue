<script setup lang="ts">
import StepStage from '@/components/scrolly/StepStage.vue'

type IconKey = 'shirt' | 'dollar' | 'box'

const items: Array<{ key: IconKey, label: string }> = [
  { key: 'shirt', label: 'Catalog' },
  { key: 'dollar', label: 'Checkout' },
  { key: 'box', label: 'Shipping' },
]

const services = items.map((item, i) => ({ ...item, x: 56 + i * 204 }))

const steps = [
  {
    label: 'Monolith',
    caption: 'Alles steckt in einem Programm: drei Funktionen, ein Fenster, ein Deployment.',
    duration: 3400,
  },
  {
    label: 'Microservices',
    caption: 'Jede Funktion wird ein eigener Dienst – verbunden über schmale Schnittstellen.',
    duration: 3800,
  },
  {
    label: 'Eine Bestellung',
    caption: 'Ein Klick löst mehrere Aufrufe aus; jeder Dienst antwortet für sich.',
    duration: 4200,
  },
]

const labels = [
  'Monolith: ein Fenster mit drei Funktionen',
  'Microservices: drei verbundene Dienste mit Nachrichten dazwischen',
  'Eine Bestellung wandert als Nachricht durch die drei Dienste',
]
</script>

<template>
  <div class="hw-scope @container p-3 pb-2">
    <div class="mx-auto max-w-[680px]">
      <StepStage :steps="steps" aria-label="Animierte Erklärung: Monolith und Microservices">
        <template #default="{ index }">
          <svg
            viewBox="0 0 680 310"
            class="ex-scene h-full w-full"
            :class="`step-${index}`"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            :aria-label="labels[index]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="ex-hdr" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#8f7ff8" />
                <stop offset="1" stop-color="#5f4fe0" />
              </linearGradient>
              <pattern id="ex-dots" width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" class="bg-dot" />
              </pattern>
            </defs>

            <rect x="0" y="0" width="680" height="310" fill="url(#ex-dots)" />

            <!-- Step 1: monolith -->
            <g class="g-monolith">
              <g class="float slow">
                <polygon points="230,78 214,66 434,66 450,78" class="face-top" />
                <polygon points="230,78 214,66 214,256 230,268" class="face-side" />
                <rect x="230" y="78" width="220" height="190" rx="12" class="block-front" />
                <path d="M230 90a12 12 0 0 1 12-12h196a12 12 0 0 1 12 12v16H230Z" fill="url(#ex-hdr)" />
                <text x="244" y="97" class="mono-code">&lt;/&gt;</text>
                <circle cx="430" cy="92" r="2.4" class="head-dot" />
                <circle cx="421" cy="92" r="2.4" class="head-dot" />
                <circle cx="412" cy="92" r="2.4" class="head-dot" />

                <g v-for="(item, i) in items" :key="item.key">
                  <rect x="242" :y="116 + i * 48" width="196" height="42" rx="7" class="row-bg" />
                  <circle cx="264" :cy="137 + i * 48" r="13" class="icon-disc" />
                  <g :transform="`translate(264 ${137 + i * 48}) scale(0.82)`" class="icon-mark">
                    <path v-if="item.key === 'shirt'" d="M-7 -5L-3 -8Q0 -5.5 3 -8L7 -5L10 -1L6 2L5 0V7H-5V0L-6 2L-10 -1Z" fill="#fff" />
                    <text v-else-if="item.key === 'dollar'" x="0" y="4.5" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">$</text>
                    <path v-else d="M-7 -4.5L0 -8L7 -4.5V4.5L0 8L-7 4.5ZM-7 -4.5L0 -1L7 -4.5M0 -1V8" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" />
                  </g>
                  <text x="286" :y="141 + i * 48" class="row-label">{{ item.label }}</text>
                  <rect x="358" :y="130 + i * 48" width="64" height="4" rx="2" class="bar strong" />
                  <rect x="358" :y="140 + i * 48" width="40" height="4" rx="2" class="bar" />
                </g>
              </g>

              <g class="callout">
                <text x="84" y="116" text-anchor="middle" class="callout-text">Ein Programm</text>
                <circle cx="84" cy="134" r="11" class="badge" />
                <text x="84" y="138" text-anchor="middle" class="badge-text">1</text>
                <path d="M95 136C130 140 176 146 214 152" class="leader" />
              </g>
            </g>

            <!-- Steps 2/3: microservices -->
            <g class="g-services">
              <g class="links">
                <path d="M224 164C232 130 244 130 252 164" />
                <path d="M428 164C436 130 448 130 456 164" />
              </g>

              <g class="packet">
                <rect x="-9" y="-6.5" width="18" height="13" rx="2.4" fill="#7c6cf0" stroke="#fff" stroke-width="1.1" />
                <path d="M-9 -6.5L0 1L9 -6.5" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" />
                <animateMotion dur="2.4s" repeatCount="indefinite" rotate="auto" path="M224 164C232 130 244 130 252 164" />
              </g>
              <g class="packet">
                <rect x="-9" y="-6.5" width="18" height="13" rx="2.4" fill="#7c6cf0" stroke="#fff" stroke-width="1.1" />
                <path d="M-9 -6.5L0 1L9 -6.5" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" />
                <animateMotion dur="2.4s" begin="1.05s" repeatCount="indefinite" rotate="auto" path="M428 164C436 130 448 130 456 164" />
              </g>

              <g
                v-for="(svc, i) in services"
                :key="svc.key"
                class="svc"
                :style="{ transitionDelay: `${i * 110}ms` }"
              >
                <g class="float" :style="{ animationDelay: `${i * 0.55}s` }">
                  <polygon :points="`${svc.x},118 ${svc.x - 10},110 ${svc.x + 150},110 ${svc.x + 160},118`" class="face-top" />
                  <polygon :points="`${svc.x},118 ${svc.x - 10},110 ${svc.x - 10},202 ${svc.x},210`" class="face-side" />
                  <rect :x="svc.x" y="118" width="160" height="92" rx="10" class="block-front" />
                  <path :d="`M${svc.x} 128a10 10 0 0 1 10-10h140a10 10 0 0 1 10 10v14h-160Z`" fill="url(#ex-hdr)" />
                  <text :x="svc.x + 10" y="137" class="mono-code small">&lt;/&gt;</text>
                  <circle :cx="svc.x + 146" cy="131" r="2" class="head-dot" />
                  <circle :cx="svc.x + 139" cy="131" r="2" class="head-dot" />
                  <circle :cx="svc.x + 132" cy="131" r="2" class="head-dot" />

                  <circle :cx="svc.x + 36" cy="170" r="14" class="icon-disc" />
                  <g :transform="`translate(${svc.x + 36} 170) scale(0.85)`" class="icon-mark">
                    <path v-if="svc.key === 'shirt'" d="M-7 -5L-3 -8Q0 -5.5 3 -8L7 -5L10 -1L6 2L5 0V7H-5V0L-6 2L-10 -1Z" fill="#fff" />
                    <text v-else-if="svc.key === 'dollar'" x="0" y="4.5" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">$</text>
                    <path v-else d="M-7 -4.5L0 -8L7 -4.5V4.5L0 8L-7 4.5ZM-7 -4.5L0 -1L7 -4.5M0 -1V8" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" />
                  </g>
                  <text :x="svc.x + 58" y="168" class="row-label">{{ svc.label }}</text>
                  <rect :x="svc.x + 58" y="176" width="72" height="4" rx="2" class="bar strong" />
                  <rect :x="svc.x + 58" y="186" width="44" height="4" rx="2" class="bar" />

                  <circle :cx="svc.x + 36" cy="170" r="21" class="ring" :style="{ animationDelay: `${i * 0.4}s` }" />
                </g>
              </g>

              <g class="callout">
                <text x="340" y="70" text-anchor="middle" class="callout-text">Drei Dienste</text>
                <circle cx="340" cy="88" r="11" class="badge" />
                <text x="340" y="92" text-anchor="middle" class="badge-text">2</text>
                <path d="M340 99V110" class="leader" />
              </g>
            </g>
          </svg>
        </template>
      </StepStage>
    </div>
  </div>
</template>

<style scoped>
.ex-scene text {
  font-family: inherit;
}
.bg-dot {
  fill: var(--h-fg);
  opacity: 0.1;
}

.face-top {
  fill: var(--h-fg);
  fill-opacity: 0.09;
  stroke: var(--h-fg);
  stroke-opacity: 0.5;
  stroke-width: 1.1;
  stroke-linejoin: round;
}
.face-side {
  fill: var(--h-fg);
  fill-opacity: 0.14;
  stroke: var(--h-fg);
  stroke-opacity: 0.5;
  stroke-width: 1.1;
  stroke-linejoin: round;
}
.block-front {
  fill: var(--h-panel);
  stroke: var(--h-fg);
  stroke-opacity: 0.55;
  stroke-width: 1.2;
}
.mono-code {
  fill: #fff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 600;
}
.mono-code.small {
  font-size: 8px;
}
.head-dot {
  fill: #fff;
  opacity: 0.85;
}
.row-bg {
  fill: var(--h-fg);
  fill-opacity: 0.05;
  stroke: var(--h-bd);
  stroke-width: 1;
}
.icon-disc {
  fill: #6f5fe6;
}
.row-label {
  fill: var(--h-fg);
  font-size: 11.5px;
  font-weight: 500;
}
.bar {
  fill: var(--h-fg);
  opacity: 0.16;
}
.bar.strong {
  opacity: 0.34;
}

.callout-text {
  fill: var(--h-fg);
  font-size: 10.5px;
  font-weight: 600;
}
.badge {
  fill: #7c6cf0;
}
.badge-text {
  fill: #fff;
  font-size: 10.5px;
  font-weight: 700;
}
.leader {
  fill: none;
  stroke: var(--h-mut);
  stroke-width: 1.1;
  stroke-dasharray: 3 3;
  stroke-linecap: round;
}

/* Transitions between steps */
.g-monolith,
.g-services {
  transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1);
  transform-box: fill-box;
  transform-origin: center;
}
.g-monolith {
  opacity: 1;
}
.step-1 .g-monolith,
.step-2 .g-monolith {
  opacity: 0;
  transform: translateY(10px) scale(0.96);
  pointer-events: none;
}
.g-services {
  opacity: 0;
}
.step-1 .g-services,
.step-2 .g-services {
  opacity: 1;
}

.svc {
  opacity: 0;
  transform: translateY(16px);
  transition: opacity 0.45s ease, transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
  transform-box: fill-box;
  transform-origin: center;
}
.step-1 .svc,
.step-2 .svc {
  opacity: 1;
  transform: none;
}

.links path {
  fill: none;
  stroke: var(--h-fg);
  stroke-opacity: 0.45;
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-dasharray: 90;
  stroke-dashoffset: 90;
  transition: stroke-dashoffset 0.7s ease 0.2s;
}
.step-1 .links path,
.step-2 .links path {
  stroke-dashoffset: 0;
}

.packet {
  opacity: 0;
  transition: opacity 0.4s ease 0.45s;
}
.step-1 .packet,
.step-2 .packet {
  opacity: 1;
}

.float {
  animation: ex-float 4.6s ease-in-out infinite;
}
.float.slow {
  animation-duration: 6.5s;
}
@keyframes ex-float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

.ring {
  fill: none;
  stroke: #a99bff;
  stroke-width: 2;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
}
.step-2 .ring {
  animation: ex-ring 1.9s ease-out infinite;
}
@keyframes ex-ring {
  0% {
    opacity: 0.65;
    transform: scale(0.8);
  }
  100% {
    opacity: 0;
    transform: scale(1.45);
  }
}

@media (prefers-reduced-motion: reduce) {
  .float,
  .step-2 .ring {
    animation: none;
  }
  .g-monolith,
  .g-services,
  .svc,
  .links path,
  .packet {
    transition-duration: 0.01s;
  }
}
</style>
