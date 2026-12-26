<script setup lang="ts">
import { computed } from "vue";
import { type Sky, skyVariables } from "@/lib/skies";
import SunDisc from "./SunDisc.vue";

/**
 * The landscape behind the main screens, purely decorative. It fills its parent.
 * The height of the water is set with the --sea variable.
 */
const props = defineProps<{
  sky: Sky;
  /** Where the sun is, in percent of the sky, from the left and from the horizon. */
  sun?: { x: number; y: number };
}>();

const variables = computed(() => skyVariables(props.sky));
/** Kept whole on a narrow screen. */
const sunLeft = computed(() => `min(${props.sun?.x}%, 100% - 3rem)`);
</script>

<template>
  <div class="scene absolute inset-0 overflow-hidden" :style="variables" aria-hidden="true">
    <div class="sky absolute inset-x-0 top-0 bottom-(--sea)">
      <span class="haze top-[58%] left-[42%] h-1.5 w-72 max-md:hidden" />
      <span class="haze top-[26%] right-[6%] h-2 w-56 max-md:hidden" />
      <slot name="sky" />
      <SunDisc
        v-if="sun"
        class="sunrise absolute -translate-x-1/2 translate-y-1/2 transition-[left,bottom] duration-1000"
        :style="{ left: sunLeft, bottom: `${sun.y}%` }"
      />
      <svg class="absolute bottom-0 h-28 w-full overflow-visible" viewBox="0 0 1200 112" preserveAspectRatio="xMidYMax slice">
        <path
          fill="var(--sky-hills)"
          d="M0 112V44C52 22 104 20 158 40S268 88 392 112Z"
        />
        <path
          class="right-hill"
          fill="var(--sky-hills)"
          d="M1200 112V30C1140 12 1080 26 1020 54S900 102 812 112Z"
        />
        <path
          fill="color-mix(in oklab, var(--sky-hills) 45%, var(--sky-deep))"
          d="M0 112V80C44 66 96 68 142 86S214 108 262 112Z"
        />
        <path
          class="right-hill"
          fill="color-mix(in oklab, var(--sky-hills) 45%, var(--sky-deep))"
          d="M1200 112V74C1156 62 1112 74 1076 92S1010 110 968 112Z"
        />
      </svg>
      <svg class="birds absolute top-[22%] left-[58%] w-16 text-white/70 max-md:hidden" viewBox="0 0 64 24" fill="none">
        <path
          d="M2 12q6-8 12 0 6-8 12 0M36 20q5-6 10 0 5-6 10 0M44 6q4-5 8 0 4-5 8 0"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
        />
      </svg>
    </div>

    <div class="sea absolute inset-x-0 bottom-0 h-(--sea)">
      <slot name="sea" />
      <span v-if="sun" class="absolute top-1.5 -translate-x-1/2 transition-[left] duration-1000" :style="{ left: sunLeft }">
        <span
          v-for="(width, index) in [84, 58, 70, 40, 48, 24]"
          :key="width"
          class="glint mx-auto mb-2 block h-1 rounded-full"
          :style="{ width: `${width}px`, opacity: 0.8 - index * 0.12, animationDelay: `${index * -0.7}s` }"
        />
      </span>
      <svg class="boat absolute -top-7 left-[26%] w-12" viewBox="0 0 48 44" fill="none">
        <path d="M23 4c9 8 13 17 14 26H23Z" fill="#fff" />
        <path d="M20 9c-7 7-10 14-11 21h11Z" fill="#fff" fill-opacity="0.72" />
        <path d="M3 33h42c-2 6-6 9-11 9H13C8 42 5 39 3 33Z" fill="var(--sky-deep)" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.scene {
  container-type: size;
  transition:
    --sky-high 0.9s,
    --sky-low 0.9s,
    --sky-horizon 0.9s,
    --sky-sun 0.9s,
    --sky-hills 0.9s,
    --sky-sea 0.9s,
    --sky-deep 0.9s;
}
/* It stays deep where the text is, and lights up near the horizon. */
.sky {
  background: linear-gradient(
    to bottom,
    var(--sky-high),
    color-mix(in oklab, var(--sky-high) 45%, var(--sky-low)) 56%,
    var(--sky-low) 76%,
    var(--sky-horizon)
  );
}
.sea {
  background: linear-gradient(to bottom, var(--sky-sea), var(--sky-deep) 78%);
  box-shadow: inset 0 1px rgb(255 255 255 / 0.35);
}
.haze {
  position: absolute;
  border-radius: 999px;
  background: var(--sky-horizon);
  opacity: 0.4;
  filter: blur(7px);
}
.glint {
  background: var(--sky-sun);
}
/* No room for them above a line of text. */
@container (height < 17rem) {
  .birds,
  .haze {
    display: none;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .sunrise {
    animation: sunrise 1.6s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
  .glint {
    animation: shimmer 4.5s ease-in-out infinite alternate;
  }
  .boat {
    animation: sail 26s ease-in-out infinite alternate;
  }
}
@keyframes sunrise {
  from {
    bottom: -12%;
  }
}
@keyframes shimmer {
  from {
    transform: translateX(-7px) scaleX(0.82);
  }
  to {
    transform: translateX(7px) scaleX(1.08);
  }
}
@keyframes sail {
  from {
    transform: translateX(0) rotate(-1.5deg);
  }
  to {
    transform: translateX(110px) rotate(1.5deg);
  }
}
</style>
