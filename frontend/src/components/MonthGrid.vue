<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation, IsoDate, TeamCalendar } from "@/api/types";
import { placeBars } from "@/lib/calendarGrid";
import { weekdayOf } from "@/lib/dates";
import VacationBar from "./VacationBar.vue";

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
  <div>
    <div class="grid grid-cols-7 border-b text-sm font-semibold text-muted-foreground" aria-hidden="true">
      <span v-for="name in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="name" class="px-3 py-2.5">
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
        :class="[
          day === calendar.today ? 'bg-sun/15' : isDayOff(day) && 'bg-muted/60',
          { 'text-muted-foreground/70': !day.startsWith(month) },
        ]"
        :style="{ gridColumn: index + 1, gridRow: '1 / -1' }"
      >
        <time
          :datetime="day"
          :aria-current="day === calendar.today ? 'date' : undefined"
          class="flex size-6.5 shrink-0 items-center justify-center rounded-full font-medium tabular-nums aria-[current=date]:bg-sun aria-[current=date]:font-bold aria-[current=date]:text-sun-foreground"
        >
          {{ Number(day.slice(8)) }}
        </time>
        <span v-if="holidays.has(day)" class="truncate pt-0.5 text-xs text-muted-foreground" :title="holidays.get(day)">
          {{ holidays.get(day) }}
        </span>
      </div>

      <VacationBar
        v-for="bar in bars"
        :key="`${bar.lane}-${bar.column}`"
        :bar="bar"
        @select="$emit('select', $event)"
      />
    </div>
  </div>
</template>
