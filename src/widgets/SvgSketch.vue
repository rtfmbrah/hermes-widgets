<script setup lang="ts">
import SvgStage from '@/components/svg/SvgStage.vue'
</script>

<template>
  <div class="hw-scope @container p-4 pb-3">
    <h2 class="text-[15px] font-semibold">
      SVG-Skizze: Regelkreis
    </h2>
    <p class="mt-0.5 text-xs text-muted-foreground">
      Freie SVG-Fläche über <span class="font-mono text-[11px]">SvgStage</span> – Linien, Flächen, Pfeile und Beschriftungen mit den <span class="font-mono text-[11px]">sg-*</span>-Klassen.
    </p>

    <div class="mx-auto mt-2.5 max-w-[640px]">
      <SvgStage view-box="0 0 520 200" label="Regelkreis: Regler, Strecke und Rückführung">
        <defs>
          <marker id="sk-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 1L9 5L0 9Z" fill="var(--h-mut)" />
          </marker>
          <marker id="sk-arrow-acc" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 1L9 5L0 9Z" fill="var(--h-acc)" />
          </marker>
        </defs>

        <text x="18" y="28" class="sg-text-mut">Führungsgröße w</text>
        <line x1="18" y1="68" x2="56" y2="68" class="sg-mut" marker-end="url(#sk-arrow)" />

        <circle cx="70" cy="68" r="12" class="sg-box" />
        <line x1="62" y1="63" x2="68" y2="63" class="sg-line sg-mut" />
        <line x1="65" y1="60" x2="65" y2="66" class="sg-line sg-mut" />
        <line x1="73" y1="74" x2="79" y2="74" class="sg-line sg-mut" />

        <line x1="82" y1="68" x2="108" y2="68" class="sg-mut" marker-end="url(#sk-arrow)" />
        <text x="90" y="58" class="sg-text-mut">e</text>

        <rect x="110" y="43" width="110" height="50" rx="8" class="sg-box" />
        <text x="165" y="64" text-anchor="middle" class="sg-text">Regler</text>
        <text x="165" y="81" text-anchor="middle" class="sg-text-mut sg-mono">Kp + Ki + Kd</text>

        <line x1="220" y1="68" x2="276" y2="68" class="sg-mut" marker-end="url(#sk-arrow)" />
        <text x="248" y="58" text-anchor="middle" class="sg-text-mut">u</text>

        <rect x="280" y="43" width="130" height="50" rx="8" class="sg-box" />
        <text x="345" y="64" text-anchor="middle" class="sg-text">Strecke</text>
        <text x="345" y="81" text-anchor="middle" class="sg-text-mut sg-mono">System</text>

        <line x1="410" y1="68" x2="472" y2="68" class="sg-acc" marker-end="url(#sk-arrow-acc)" />
        <circle cx="428" cy="68" r="3.2" class="sg-acc-fill" />
        <text x="452" y="40" text-anchor="middle" class="sg-text">Regelgröße y</text>
        <text x="452" y="54" text-anchor="middle" class="sg-text-mut">Messung</text>

        <line x1="343" y1="106" x2="343" y2="96" class="sg-mut" marker-end="url(#sk-arrow)" />
        <rect x="290" y="106" width="106" height="24" rx="5" class="sg-box" />
        <text x="343" y="122" text-anchor="middle" class="sg-text-mut sg-mono">Störgröße z</text>

        <path d="M428 68V150Q428 162 416 162H84Q70 162 70 150V81" class="sg-mut sg-dashed" marker-end="url(#sk-arrow)" />
        <text x="250" y="181" text-anchor="middle" class="sg-text-mut">Rückführung (Sensor)</text>
      </SvgStage>
    </div>

    <p class="mt-1.5 text-[11px] text-muted-foreground">
      Beliebig erweiterbar: eigene <span class="font-mono">viewBox</span>, Farbklassen und Formen im Slot.
    </p>
  </div>
</template>
