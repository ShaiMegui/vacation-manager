<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import type { CalendarVacation, IsoDate, TeamCalendar } from "@/api/types";
import { formatDate, formatRange, weekdayOf } from "@/lib/dates";
import StatusBadge from "./StatusBadge.vue";

/** The month on a phone: a small grid to pick a day, then who is off that day. */
const props = defineProps<{ month: string; weeks: IsoDate[][]; calendar: TeamCalendar }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();

const MAX_DOTS = 4;

const selectedDay = ref<IsoDate>("");
watch(
  () => props.month,
  (month) => {
    const { today } = props.calendar;
    selectedDay.value = today.startsWith(month) ? today : `${month}-01`;
  },
  { immediate: true },
);

const vacationsOn = (day: IsoDate) =>
  props.calendar.vacations.filter(({ startDate, endDate }) => startDate <= day && day <= endDate);
const selectedVacations = computed(() => vacationsOn(selectedDay.value));

const holidays = computed(() => new Map(props.calendar.holidays.map(({ date, label }) => [date, label])));
const isDayOff = (day: IsoDate) => props.calendar.weekendDays.includes(weekdayOf(day)) || holidays.value.has(day);
const labelOf = (day: IsoDate) =>
  [formatDate(day), holidays.value.get(day), `${vacationsOn(day).length} off`].filter(Boolean).join(", ");
</script>

<template>
  <div>
    <div class="rounded-xl border p-2">
      <div class="grid grid-cols-7 py-1 text-center text-xs text-muted-foreground" aria-hidden="true">
        <span v-for="name in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="name">{{ name }}</span>
      </div>
      <div v-for="week in weeks" :key="week[0]" class="grid grid-cols-7">
        <template v-for="day in week" :key="day">
          <button
            v-if="day.startsWith(month)"
            type="button"
            class="group flex h-13 flex-col items-center gap-1 rounded-lg pt-1 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted"
            :class="{ 'text-muted-foreground': isDayOff(day) }"
            :aria-pressed="day === selectedDay"
            :aria-current="day === calendar.today ? 'date' : undefined"
            :aria-label="labelOf(day)"
            @click="selectedDay = day"
          >
            <span
              class="flex size-7 items-center justify-center rounded-full tabular-nums group-aria-[current=date]:bg-primary group-aria-[current=date]:font-medium group-aria-[current=date]:text-primary-foreground"
            >
              {{ Number(day.slice(8)) }}
            </span>
            <span class="flex gap-0.5">
              <span
                v-for="(vacation, index) in vacationsOn(day).slice(0, MAX_DOTS)"
                :key="index"
                class="size-1.5 rounded-full"
                :class="vacation.status === 'APPROVED' ? 'bg-approved' : 'border border-pending'"
              />
            </span>
          </button>
          <span v-else />
        </template>
      </div>
    </div>

    <section aria-live="polite" class="mt-6">
      <h2 class="font-semibold">{{ formatDate(selectedDay) }}</h2>
      <p v-if="holidays.has(selectedDay)" class="mt-0.5 text-sm text-muted-foreground">
        Public holiday: {{ holidays.get(selectedDay) }}
      </p>

      <p v-if="selectedVacations.length === 0" class="mt-3 rounded-xl border border-dashed py-8 text-center text-muted-foreground">
        Nobody is off this day.
      </p>
      <ul v-else class="mt-3 divide-y rounded-xl border">
        <li v-for="(vacation, index) in selectedVacations" :key="index">
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            @click="$emit('select', vacation)"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ vacation.employeeName }}</span>
              <span class="text-sm text-muted-foreground">{{ formatRange(vacation.startDate, vacation.endDate) }}</span>
            </span>
            <StatusBadge :status="vacation.status" />
            <ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
