<script setup lang="ts">
import { getLocalTimeZone, today } from "@internationalized/date";
import { Plus } from "@lucide/vue";
import { computed, ref } from "vue";
import type { Balance, VacationRequest } from "@/api/types";
import { Button } from "@/components/ui/button";
import { useGrowing } from "@/composables/useGrowing";
import { formatRange } from "@/lib/dates";
import { describeNextVacation } from "@/lib/nextVacation";
import { skyOf } from "@/lib/skies";
import { STATUSES } from "@/lib/statuses";
import { useStore } from "@/store";
import SeaScene from "./SeaScene.vue";
import SunDisc from "./SunDisc.vue";

/** The next vacation, and the balance as a sun: it crosses the sky as the days are used. */
const props = defineProps<{ balances: Balance[]; requests: VacationRequest[] }>();
const store = useStore();

const currentDay = today(getLocalTimeZone()).toString();
const next = computed(() => describeNextVacation(props.requests, currentDay));

const year = ref(props.balances[0]!.year);
const balance = computed(() => props.balances.find((candidate) => candidate.year === year.value) ?? props.balances[0]!);
const share = (days: number) => Math.min(1, days / Math.max(1, balance.value.annualAllowance));

const remaining = useGrowing(() => balance.value.remaining);
const usedShare = useGrowing(() => share(balance.value.used));
const plannedShare = useGrowing(() => share(balance.value.used + balance.value.pending));

const RADIUS = 148;
/** A point of the half circle, from its left end (0) to its right end (1). */
const pointAt = (progress: number) => ({
  x: 160 - RADIUS * Math.cos(Math.PI * progress),
  y: 160 - RADIUS * Math.sin(Math.PI * progress),
});
const arc = (from: number, to: number) => {
  const [start, end] = [pointAt(from), pointAt(to)];
  return `M${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}`;
};
const sun = computed(() => {
  const { x, y } = pointAt(usedShare.value);
  return { left: `${(x / 320) * 100}%`, top: `${(y / 160) * 100}%` };
});
</script>

<template>
  <section class="relative isolate overflow-hidden rounded-3xl text-white shadow-lifted [--sea:6.5rem] md:[--sea:5rem]">
    <SeaScene :sky="skyOf(next.request?.startDate ?? currentDay)" class="-z-10 max-md:[&_.boat]:hidden [&_.right-hill]:hidden">
      <template #sky>
        <div class="absolute right-1/2 bottom-0 h-40 w-80 translate-x-1/2 md:right-10 md:translate-x-0">
          <svg viewBox="0 0 320 160" class="size-full overflow-visible" fill="none" stroke-linecap="round">
            <path :d="arc(plannedShare, 1)" stroke="#fff" stroke-opacity="0.55" stroke-width="3" stroke-dasharray="0.1 9" />
            <path
              v-if="plannedShare > usedShare"
              :d="arc(usedShare, plannedShare)"
              stroke="var(--sun)"
              stroke-width="6"
              stroke-dasharray="0.1 9"
            />
            <path v-if="usedShare > 0" :d="arc(0, usedShare)" stroke="#fff" stroke-width="6" stroke-dasharray="0.1 9" />
          </svg>
          <SunDisc class="absolute size-11 -translate-1/2" :style="sun" />
        </div>
      </template>
    </SeaScene>

    <div class="flex flex-col gap-x-8 px-6 pt-7 md:min-h-84 md:flex-row md:justify-between md:px-10 md:pt-10">
      <div class="max-w-md max-md:text-center">
        <p class="font-medium text-white/90">Hello {{ store.state.user?.firstName }}</p>
        <h1 class="mt-1 text-3xl leading-[1.08] font-bold tracking-tight text-balance md:text-[2.75rem]">{{ next.title }}</h1>
        <p class="mt-3 text-white/90">
          <template v-if="next.request">
            {{ formatRange(next.request.startDate, next.request.endDate) }},
            {{ STATUSES[next.request.status].label.toLowerCase() }}
          </template>
          <template v-else>Choose your dates and a validator will review them.</template>
        </p>
        <Button as-child size="lg" class="mt-6 bg-sun font-semibold text-sun-foreground hover:bg-white!">
          <RouterLink :to="{ name: 'new-request' }"><Plus aria-hidden="true" /> Request vacation</RouterLink>
        </Button>
      </div>

      <div
        class="flex shrink-0 flex-col justify-end text-center max-md:mt-6 max-md:h-44 md:w-80"
        role="group"
        :aria-label="`Balance for ${balance.year}`"
      >
        <!-- Dark: it sits on the bright part of the sky, just above the horizon. -->
        <p class="pb-2 text-foreground">
          <span class="block font-heading text-6xl leading-none font-bold tracking-tight tabular-nums">
            {{ Math.round(remaining) }}
          </span>
          <span class="text-sm font-semibold">of {{ balance.annualAllowance }} days left</span>
        </p>
      </div>
    </div>

    <div class="flex h-(--sea) flex-wrap items-center justify-center gap-x-8 gap-y-1 px-6 pt-3 text-sm md:justify-end md:px-10 md:pt-6">
      <div v-if="balances.length > 1" role="group" aria-label="Year of the balance" class="flex gap-1">
        <button
          v-for="{ year: option } in balances"
          :key="option"
          type="button"
          :aria-pressed="option === year"
          class="h-9 rounded-lg px-3 font-medium tabular-nums outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white aria-pressed:bg-white aria-pressed:text-foreground md:h-8"
          @click="year = option"
        >
          {{ option }}
        </button>
      </div>
      <p v-else class="font-medium">{{ balance.year }}</p>
      <dl class="flex gap-6">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-white" aria-hidden="true" />
          <dt>Used</dt>
          <dd class="font-semibold tabular-nums">{{ balance.used }}</dd>
        </div>
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-sun" aria-hidden="true" />
          <dt>Pending</dt>
          <dd class="font-semibold tabular-nums">{{ balance.pending }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
