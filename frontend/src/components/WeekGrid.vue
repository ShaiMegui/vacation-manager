<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation, IsoDate, TeamCalendar } from "@/api/types";
import { placeBars } from "@/lib/calendarGrid";
import { formatRange, formatWeekday, weekdayOf } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import PersonAvatar from "./PersonAvatar.vue";
import VacationBar from "./VacationBar.vue";

/** One week on a wide screen: tall bars that show who is off and until when. */
const props = defineProps<{ week: IsoDate[]; calendar: TeamCalendar }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();

const MIN_LANES = 5;

const bars = computed(() => placeBars(props.week, props.calendar.vacations));
const template = computed(
  () => `auto repeat(${Math.max(MIN_LANES, ...bars.value.map((bar) => bar.lane))}, 4rem) 0.5rem`,
);

const holidays = computed(() => new Map(props.calendar.holidays.map(({ date, label }) => [date, label])));
const isDayOff = (day: IsoDate) => props.calendar.weekendDays.includes(weekdayOf(day)) || holidays.value.has(day);
const countOn = (day: IsoDate) =>
  props.calendar.vacations.filter(({ startDate, endDate }) => startDate <= day && day <= endDate).length;
</script>

<template>
  <div class="grid grid-cols-7" :style="{ gridTemplateRows: template }">
    <div
      v-for="(day, index) in week"
      :key="day"
      class="border-l first:border-l-0"
      :class="day === calendar.today ? 'bg-sun/15' : isDayOff(day) && 'bg-muted/60'"
      :style="{ gridColumn: index + 1, gridRow: '1 / -1' }"
    />
    <div
      v-for="(day, index) in week"
      :key="`${day}-title`"
      class="min-w-0 border-b px-3 py-3"
      :style="{ gridColumn: index + 1, gridRow: 1 }"
    >
      <time
        :datetime="day"
        :aria-current="day === calendar.today ? 'date' : undefined"
        class="group flex items-center gap-1.5 text-sm font-semibold"
      >
        {{ formatWeekday(day) }}
        <span
          class="flex size-7 items-center justify-center rounded-full tabular-nums group-aria-[current=date]:bg-sun group-aria-[current=date]:text-sun-foreground"
        >
          {{ Number(day.slice(8)) }}
        </span>
      </time>
      <p class="mt-1 truncate text-xs text-muted-foreground" :title="holidays.get(day)">
        {{ holidays.get(day) ?? (countOn(day) ? `${countOn(day)} off` : "Nobody off") }}
      </p>
    </div>

    <VacationBar
      v-for="bar in bars"
      :key="`${bar.lane}-${bar.column}`"
      :bar="bar"
      class="my-1 gap-2.5"
      @select="$emit('select', $event)"
    >
      <PersonAvatar :name="bar.vacation.employeeName" class="ring-2 ring-white/80 max-lg:hidden" :class="{ hidden: bar.span === 1 }" />
      <span class="grid min-w-0 gap-0.5">
        <span class="truncate text-sm">{{ bar.vacation.employeeName }}</span>
        <span class="flex min-w-0 items-center gap-1 font-normal">
          <component :is="STATUSES[bar.vacation.status].icon" class="size-3.5 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ formatRange(bar.vacation.startDate, bar.vacation.endDate) }}</span>
        </span>
      </span>
    </VacationBar>
  </div>
</template>
