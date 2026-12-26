<script setup lang="ts">
import { getLocalTimeZone, today } from "@internationalized/date";
import { computed } from "vue";
import { getAllRequests, getCalendar } from "@/api";
import { useAsync } from "@/composables/useAsync";
import { useGrowing } from "@/composables/useGrowing";
import { addDays } from "@/lib/dates";
import { skyOf, sunOf } from "@/lib/skies";
import { useStore } from "@/store";
import PersonAvatar from "./PersonAvatar.vue";
import SeaScene from "./SeaScene.vue";

/** What a validator wants to know first: what waits for them, and who is off now and soon. */
defineEmits<{ showPending: [] }>();
const store = useStore();

const MAX_FACES = 5;
const currentDay = today(getLocalTimeZone()).toString();

const { data, error, reload } = useAsync(async () => {
  const [pending, calendar] = await Promise.all([
    getAllRequests({ status: "PENDING", page: 1, pageSize: 1 }),
    getCalendar(currentDay, addDays(currentDay, 7)),
  ]);
  const approved = calendar.vacations.filter(({ status }) => status === "APPROVED");
  const namesOf = (vacations: typeof approved) => [...new Set(vacations.map(({ employeeName }) => employeeName))];
  return {
    pending: pending.total,
    offToday: namesOf(approved.filter(({ startDate }) => startDate <= currentDay)),
    leavingSoon: namesOf(approved.filter(({ startDate }) => startDate > currentDay)),
  };
});
defineExpose({ reload });

const pendingCount = useGrowing(() => data.value?.pending ?? 0);
const groups = computed(() => [
  { label: "Off today", names: data.value?.offToday, empty: "Everybody is here" },
  { label: "Leaving in the next 7 days", names: data.value?.leavingSoon, empty: "Nobody is leaving" },
]);
</script>

<template>
  <header class="mb-8">
    <div class="relative isolate overflow-hidden rounded-3xl px-6 pt-8 pb-40 text-white [--sea:5.25rem] md:px-10 md:pt-9">
      <SeaScene :sky="skyOf(currentDay)" :sun="sunOf(currentDay)" class="-z-10" />
      <p class="font-medium text-white/90">Hello {{ store.state.user?.firstName }}</p>
      <h1 class="mt-1 text-4xl leading-none font-bold tracking-tight md:text-5xl">All requests</h1>
    </div>

    <div class="relative -mt-16 grid grid-cols-2 gap-3 px-3 md:grid-cols-3 md:gap-4 md:px-8">
      <button
        type="button"
        class="flex min-h-28 flex-col justify-between gap-3 rounded-2xl bg-sun p-4 max-md:col-span-2 md:p-5 text-left text-sun-foreground shadow-lifted transition-[translate] duration-300 ease-out outline-none hover:-translate-y-1 focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none"
        @click="$emit('showPending')"
      >
        <span class="text-sm font-semibold">Waiting for a decision</span>
        <span class="font-heading text-4xl leading-none font-bold tabular-nums">
          {{ data ? Math.round(pendingCount) : "–" }}
        </span>
      </button>

      <section v-for="{ label, names, empty } in groups" :key="label" class="flex min-h-28 flex-col justify-between gap-3 rounded-2xl bg-card p-4 shadow-lifted md:p-5">
        <h2 class="font-sans text-sm font-semibold text-muted-foreground">{{ label }}</h2>
        <p v-if="error" class="text-sm">Could not be loaded.</p>
        <p v-else-if="names?.length === 0" class="font-medium">{{ empty }}</p>
        <div v-else-if="names" class="flex items-center gap-3">
          <span class="font-heading text-4xl leading-none font-bold tabular-nums">{{ names.length }}</span>
          <ul class="flex -space-x-2">
            <li v-for="name in names.slice(0, MAX_FACES)" :key="name" :title="name" class="max-md:nth-[n+4]:hidden">
              <PersonAvatar :name="name" class="size-9 ring-2 ring-card" />
              <span class="sr-only">{{ name }}</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </header>
</template>
