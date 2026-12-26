<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation, IsoDate, TeamCalendar } from "@/api/types";
import { placeBars } from "@/lib/calendarGrid";
import { formatRange, weekdayOf } from "@/lib/dates";
import { CALENDAR_CLASSES, STATUSES } from "@/lib/statuses";

/** The month on a wide screen: one row per week, one bar per vacation. */
const props = defineProps<{ month: string; weeks: IsoDate[][]; calendar: TeamCalendar }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();

const MIN_LANES = 2;

const rows = computed(() =>
  props.weeks.map((week) => {
    const bars = placeBars(week, props.calendar.vacations);
    const lanes = Math.max(MIN_LANES, ...bars.map((bar) => bar.lane));
    return { week, bars, template: `2.25rem repeat(${lanes}, 1.75rem) 0.5rem` };
  }),
);

const holidays = computed(() => new Map(props.calendar.holidays.map(({ date, label }) => [date, label])));
const isDayOff = (day: IsoDate) => props.calendar.weekendDays.includes(weekdayOf(day)) || holidays.value.has(day);
</script>

<template>
  <div class="overflow-hidden rounded-xl border">
    <div class="grid grid-cols-7 border-b bg-muted/50 text-sm font-medium" aria-hidden="true">
      <span v-for="name in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="name" class="px-3 py-2">
        {{ name }}
      </span>
    </div>

    <div
      v-for="{ week, bars, template } in rows"
      :key="week[0]"
      class="grid grid-cols-7 border-b last:border-b-0"
      :style="{ gridTemplateRows: template }"
    >
      <div
        v-for="(day, index) in week"
        :key="day"
        class="flex min-w-0 items-start gap-1 border-l px-1.5 pt-1.5 text-sm first:border-l-0"
        :class="{ 'bg-muted/50': isDayOff(day), 'text-muted-foreground/70': !day.startsWith(month) }"
        :style="{ gridColumn: index + 1, gridRow: '1 / -1' }"
      >
        <time
          :datetime="day"
          :aria-current="day === calendar.today ? 'date' : undefined"
          class="flex size-6 shrink-0 items-center justify-center rounded-full tabular-nums aria-[current=date]:bg-primary aria-[current=date]:font-medium aria-[current=date]:text-primary-foreground"
        >
          {{ Number(day.slice(8)) }}
        </time>
        <span v-if="holidays.has(day)" class="truncate pt-0.5 text-xs text-muted-foreground" :title="holidays.get(day)">
          {{ holidays.get(day) }}
        </span>
      </div>

      <button
        v-for="{ vacation, column, span, lane, startsEarlier, endsLater } in bars"
        :key="`${lane}-${column}`"
        type="button"
        class="my-0.5 flex min-w-0 items-center gap-1.5 border px-2 text-xs font-medium transition-[filter] outline-none hover:brightness-95 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/60"
        :class="[
          CALENDAR_CLASSES[vacation.status],
          startsEarlier ? 'border-l-0' : 'ml-1 rounded-l-md',
          endsLater ? 'border-r-0' : 'mr-1 rounded-r-md',
        ]"
        :style="{ gridColumn: `${column} / span ${span}`, gridRow: lane + 1 }"
        :aria-label="`${vacation.employeeName}, ${formatRange(vacation.startDate, vacation.endDate)}, ${STATUSES[vacation.status].label}`"
        @click="$emit('select', vacation)"
      >
        <component :is="STATUSES[vacation.status].icon" class="size-3.5 shrink-0" aria-hidden="true" />
        <span class="truncate">{{ vacation.employeeName }}</span>
      </button>
    </div>
  </div>
</template>
