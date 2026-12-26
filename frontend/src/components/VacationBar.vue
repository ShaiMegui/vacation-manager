<script setup lang="ts">
import type { CalendarVacation } from "@/api/types";
import type { Bar } from "@/lib/calendarGrid";
import { formatRange } from "@/lib/dates";
import { CALENDAR_CLASSES, STATUSES } from "@/lib/statuses";

/** A vacation inside a week of the calendar. It has no rounded end on the side where it goes on. */
defineProps<{ bar: Bar }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();
</script>

<template>
  <button
    type="button"
    class="my-0.5 flex min-w-0 items-center gap-1.5 border px-2 text-left text-xs font-medium transition-[filter] outline-none hover:brightness-95 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/60"
    :class="[
      CALENDAR_CLASSES[bar.vacation.status],
      bar.startsEarlier ? 'border-l-0' : 'ml-1 rounded-l-md',
      bar.endsLater ? 'border-r-0' : 'mr-1 rounded-r-md',
    ]"
    :style="{ gridColumn: `${bar.column} / span ${bar.span}`, gridRow: bar.lane + 1 }"
    :aria-label="`${bar.vacation.employeeName}, ${formatRange(bar.vacation.startDate, bar.vacation.endDate)}, ${STATUSES[bar.vacation.status].label}`"
    @click="$emit('select', bar.vacation)"
  >
    <slot>
      <component :is="STATUSES[bar.vacation.status].icon" class="size-3.5 shrink-0" aria-hidden="true" />
      <span class="truncate">{{ bar.vacation.employeeName }}</span>
    </slot>
  </button>
</template>
