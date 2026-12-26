<script setup lang="ts">
import { Plane } from "@lucide/vue";
import type { IsoDate } from "@/api/types";
import { formatDayMonth, formatDays, formatWeekdayLong } from "@/lib/dates";

/** From the first day to the last one, like the route on a boarding pass. */
defineProps<{ startDate?: IsoDate; endDate?: IsoDate; workingDays?: number }>();
</script>

<template>
  <div class="grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5">
    <div v-for="(date, index) in [startDate, endDate]" :key="index" :class="index ? 'order-3 text-right' : ''">
      <p class="text-xs opacity-90">{{ date ? formatWeekdayLong(date) : index ? "Last day" : "First day" }}</p>
      <p class="font-heading text-2xl leading-tight font-bold tracking-tight whitespace-nowrap sm:text-3xl">
        {{ date ? formatDayMonth(date) : "Choose" }}
      </p>
      <p class="text-xs tabular-nums opacity-90">{{ date?.slice(0, 4) ?? "a date" }}</p>
    </div>
    <div class="order-2 text-center">
      <div class="flex items-center gap-1.5" aria-hidden="true">
        <span class="size-1.5 rounded-full bg-current opacity-60" />
        <span class="h-px flex-1 border-t-2 border-dotted border-current opacity-40" />
        <Plane
          class="size-5 rotate-45 fill-current transition-transform duration-700 ease-out motion-reduce:transition-none"
          :class="{ '-translate-x-4 opacity-50': !endDate }"
        />
        <span class="h-px flex-1 border-t-2 border-dotted border-current opacity-40" />
        <span class="size-1.5 rounded-full bg-current opacity-60" />
      </div>
      <p v-if="workingDays !== undefined" class="mt-1 text-xs font-medium">{{ formatDays(workingDays) }}</p>
    </div>
  </div>
</template>
