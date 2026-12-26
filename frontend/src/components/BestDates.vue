<script setup lang="ts">
import { getBestDates } from "@/api";
import type { IsoDate } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/composables/useAsync";
import { formatDays, formatRange } from "@/lib/dates";
import { skyOf } from "@/lib/skies";
import SeaScene from "./SeaScene.vue";

/** Postcards of the dates that public holidays stretch the most. Choosing one fills in the form. */
const startDate = defineModel<IsoDate>("startDate");
const endDate = defineModel<IsoDate>("endDate");

const { data: suggestions, error, isLoading, reload } = useAsync(getBestDates);
</script>

<template>
  <!-- Nothing to say without a public holiday in the coming year, or without days left. -->
  <section v-if="isLoading || error || suggestions?.length" aria-labelledby="best-dates-title">
    <h2 id="best-dates-title" class="text-lg font-bold">Best dates</h2>
    <p class="mt-1 text-muted-foreground">Take a few days around a public holiday, and be off for much longer.</p>

    <p v-if="error" role="alert" class="mt-3 text-sm">
      The best dates could not be loaded.
      <Button variant="link" class="h-auto p-0" @click="reload">Try again</Button>
    </p>

    <!-- On a phone, the postcards slide sideways to keep the calendar close. -->
    <ul
      v-else
      class="-mx-4 mt-3 grid auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto px-4 pt-1 pb-6 max-md:snap-x max-md:scroll-px-4 md:auto-cols-fr md:overflow-visible md:pb-0"
      :aria-busy="isLoading"
    >
      <template v-if="isLoading">
        <li v-for="card in 3" :key="card"><Skeleton class="h-53 rounded-2xl" /></li>
      </template>
      <li v-for="best in suggestions" v-else :key="best.startDate" class="snap-start">
        <button
          type="button"
          class="flex size-full flex-col overflow-hidden rounded-2xl bg-card text-left shadow-panel transition-[translate,box-shadow] duration-300 ease-out outline-none hover:-translate-y-1 hover:shadow-lifted focus-visible:ring-3 focus-visible:ring-ring aria-pressed:ring-3 aria-pressed:ring-primary motion-reduce:transition-none"
          :aria-pressed="best.startDate === startDate && best.endDate === endDate"
          @click="[startDate, endDate] = [best.startDate, best.endDate]"
        >
          <span class="relative isolate block w-full px-5 pt-4 pb-16 text-white [--sea:1.5rem]">
            <SeaScene :sky="skyOf(best.startDate)" :sun="{ x: 78, y: 8 }" class="-z-10" />
            <span class="block font-heading text-3xl leading-tight font-bold tracking-tight">{{ best.daysOff }} days off</span>
            <span class="block text-sm font-medium">{{ formatRange(best.offFrom, best.offTo) }}</span>
          </span>
          <span class="grid gap-0.5 px-5 py-4">
            <span class="font-semibold">for {{ formatDays(best.workingDays) }}</span>
            <span class="text-sm text-muted-foreground">{{ formatRange(best.startDate, best.endDate) }}</span>
            <span class="text-sm text-muted-foreground">{{ best.holidays.join(" and ") }}</span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
