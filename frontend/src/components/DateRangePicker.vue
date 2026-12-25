<script setup lang="ts">
import { type DateValue, getDayOfWeek, parseDate } from "@internationalized/date";
import { useMediaQuery } from "@vueuse/core";
import type { DateRange } from "reka-ui";
import { RangeCalendarRoot } from "reka-ui";
import { computed } from "vue";
import type { IsoDate, TeamCalendar } from "@/api/types";
import {
  RangeCalendarCell,
  RangeCalendarCellTrigger,
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHead,
  RangeCalendarGridRow,
  RangeCalendarHeadCell,
  RangeCalendarNextButton,
  RangeCalendarPrevButton,
} from "@/components/ui/range-calendar";
import { formatRange } from "@/lib/dates";

const props = defineProps<{
  calendar: TeamCalendar;
  /** Dates the user already requested: they cannot be picked again. */
  taken: { startDate: IsoDate; endDate: IsoDate }[];
}>();
const startDate = defineModel<IsoDate>("startDate");
const endDate = defineModel<IsoDate>("endDate");

const range = computed<DateRange>({
  get: () => ({
    start: startDate.value ? parseDate(startDate.value) : undefined,
    end: endDate.value ? parseDate(endDate.value) : undefined,
  }),
  // The end is undefined between the two clicks.
  set: ({ start, end }) => {
    startDate.value = start?.toString();
    endDate.value = end?.toString();
  },
});

const isWide = useMediaQuery("(min-width: 1024px)");

const holidayLabels = computed(() => new Map(props.calendar.holidays.map(({ date, label }) => [date, label])));
const isDayOff = (day: DateValue) =>
  props.calendar.weekendDays.includes(getDayOfWeek(day, "en-US")) || holidayLabels.value.has(day.toString());
const isTaken = (day: DateValue) =>
  props.taken.some((vacation) => vacation.startDate <= day.toString() && day.toString() <= vacation.endDate);

const holidaysIn = (month: DateValue) =>
  props.calendar.holidays.filter(({ date }) => date.startsWith(month.toString().slice(0, 7)));

const monthTitle = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
</script>

<template>
  <div>
    <RangeCalendarRoot
      v-slot="{ grid, weekDays }"
      v-model="range"
      :default-placeholder="parseDate(startDate ?? calendar.today)"
      :min-value="parseDate(calendar.today)"
      :is-date-unavailable="isTaken"
      :number-of-months="isWide ? 2 : 1"
      :week-starts-on="0"
      weekday-format="short"
      locale="en-GB"
      calendar-label="Vacation dates"
      prevent-deselect
      allow-non-contiguous-ranges
      disable-days-outside-current-view
      class="relative"
    >
      <RangeCalendarPrevButton class="absolute top-0 left-0 size-10 opacity-100 md:size-9" aria-label="Previous month" />
      <RangeCalendarNextButton class="absolute top-0 right-0 size-10 opacity-100 md:size-9" aria-label="Next month" />

      <div class="grid gap-8 lg:grid-cols-2">
        <div v-for="month in grid" :key="month.value.toString()">
          <p class="flex h-10 items-center justify-center font-medium md:h-9">
            {{ monthTitle.format(month.value.toDate("UTC")) }}
          </p>
          <RangeCalendarGrid class="mt-3 w-full border-collapse">
            <RangeCalendarGridHead>
              <RangeCalendarGridRow class="grid grid-cols-7">
                <RangeCalendarHeadCell v-for="day in weekDays" :key="day" class="w-full text-xs">
                  {{ day }}
                </RangeCalendarHeadCell>
              </RangeCalendarGridRow>
            </RangeCalendarGridHead>
            <RangeCalendarGridBody>
              <RangeCalendarGridRow
                v-for="(week, index) in month.rows"
                :key="index"
                class="mt-1 grid grid-cols-7"
              >
                <RangeCalendarCell
                  v-for="day in week"
                  :key="day.toString()"
                  :date="day"
                  class="has-data-outside-view:invisible"
                >
                  <!-- Without its type, a button inside a form submits it. -->
                  <RangeCalendarCellTrigger
                    type="button"
                    :day="day"
                    :month="month.value"
                    class="relative h-11 w-full md:h-10"
                    :class="{
                      'not-data-selection-start:not-data-selection-end:text-muted-foreground': isDayOff(day),
                    }"
                  >
                    {{ day.day }}
                    <span
                      v-if="holidayLabels.has(day.toString())"
                      class="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current"
                    >
                      <span class="sr-only">{{ holidayLabels.get(day.toString()) }}</span>
                    </span>
                  </RangeCalendarCellTrigger>
                </RangeCalendarCell>
              </RangeCalendarGridRow>
            </RangeCalendarGridBody>
          </RangeCalendarGrid>
        </div>
      </div>

      <ul class="mt-5 grid gap-1 border-t pt-4 text-sm text-muted-foreground">
        <li>Click the first day, then the last one. For a single day, click it twice.</li>
        <template v-for="month in grid" :key="month.value.toString()">
          <li v-for="holiday in holidaysIn(month.value)" :key="holiday.date">
            {{ formatRange(holiday.date, holiday.date) }} is a public holiday: {{ holiday.label }}
          </li>
        </template>
      </ul>
    </RangeCalendarRoot>
  </div>
</template>
