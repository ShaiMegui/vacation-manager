<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation, IsoDate, TeamCalendar } from "@/api/types";
import { formatDate } from "@/lib/dates";
import VacationList from "./VacationList.vue";

/** One week on a phone: the seven days, one under the other. */
const props = defineProps<{ week: IsoDate[]; calendar: TeamCalendar }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();

const days = computed(() =>
  props.week.map((day) => ({
    day,
    holiday: props.calendar.holidays.find(({ date }) => date === day)?.label,
    vacations: props.calendar.vacations.filter(({ startDate, endDate }) => startDate <= day && day <= endDate),
  })),
);
</script>

<template>
  <ol class="grid gap-5">
    <li v-for="{ day, holiday, vacations } in days" :key="day">
      <h3
        class="flex items-center gap-2 font-medium"
        :aria-current="day === calendar.today ? 'date' : undefined"
      >
        {{ formatDate(day) }}
        <span
          v-if="day === calendar.today"
          class="rounded-full bg-sun px-2 py-0.5 font-sans text-xs font-semibold text-sun-foreground"
        >
          Today
        </span>
      </h3>
      <p v-if="holiday" class="text-sm text-muted-foreground">Public holiday: {{ holiday }}</p>
      <p v-if="vacations.length === 0" class="mt-1 text-sm text-muted-foreground">Nobody is off.</p>
      <VacationList v-else class="mt-2" :vacations="vacations" @select="$emit('select', $event)" />
    </li>
  </ol>
</template>
