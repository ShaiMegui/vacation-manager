<script setup lang="ts">
import { getLocalTimeZone, today } from "@internationalized/date";
import { ChevronLeft, ChevronRight } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { getCalendar, getRequest } from "@/api";
import { errorMessage } from "@/api/http";
import type { CalendarVacation, IsoDate, VacationRequest } from "@/api/types";
import LoadError from "@/components/LoadError.vue";
import MonthAgenda from "@/components/MonthAgenda.vue";
import MonthGrid from "@/components/MonthGrid.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import SeaScene from "@/components/SeaScene.vue";
import SegmentedControl from "@/components/SegmentedControl.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import VacationDialog from "@/components/VacationDialog.vue";
import WeekAgenda from "@/components/WeekAgenda.vue";
import WeekGrid from "@/components/WeekGrid.vue";
import { useAsync } from "@/composables/useAsync";
import { useCanReview } from "@/composables/useCanReview";
import { weekOf, weeksOf } from "@/lib/calendarGrid";
import { addDays, formatMonth, formatRange, isIsoDate } from "@/lib/dates";
import { skyOf, sunOf } from "@/lib/skies";
import { CALENDAR_CLASSES, STATUSES } from "@/lib/statuses";

const route = useRoute();
const router = useRouter();
const canReview = useCanReview();

// The month, "YYYY-MM", or the week, any of its days, lives in the address: Back, refresh and a
// shared link keep it.
const currentDay = today(getLocalTimeZone()).toString();
const currentMonth = currentDay.slice(0, 7);
const week = computed(() => (isIsoDate(route.query.week) ? weekOf(route.query.week) : undefined));
const month = computed(() => {
  const asked = String(route.query.month);
  return /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : currentMonth;
});

const weeks = computed(() => (week.value ? [week.value] : weeksOf(month.value)));
const from = computed(() => weeks.value[0]![0]!);
const to = computed(() => weeks.value.at(-1)![6]!);
const title = computed(() => (week.value ? formatRange(from.value, to.value) : formatMonth(`${month.value}-01`)));
const isCurrent = computed(() => week.value?.includes(currentDay) ?? month.value === currentMonth);

const showMonth = (value: string) => router.push({ query: { month: value === currentMonth ? undefined : value } });
const showWeek = (day: IsoDate) => router.push({ query: { week: weekOf(day)[0] } });
const showPrevious = () =>
  week.value ? showWeek(addDays(from.value, -7)) : showMonth(addDays(`${month.value}-01`, -1).slice(0, 7));
const showNext = () =>
  week.value ? showWeek(addDays(from.value, 7)) : showMonth(addDays(`${month.value}-01`, 31).slice(0, 7));
const showToday = () => (week.value ? showWeek(currentDay) : showMonth(currentMonth));
/** Going from one view to the other stays around the same days. */
const view = computed({
  get: () => (week.value ? "week" : "month"),
  set: (chosen) => {
    if (chosen === "week") void showWeek(isCurrent.value ? currentDay : `${month.value}-01`);
    else void showMonth(isCurrent.value ? currentMonth : to.value.slice(0, 7));
  },
});
/** The landscape follows the month on screen. */
const shownDay = computed(() => (week.value ? to.value : `${month.value}-01`));

const { data, error, isLoading, reload } = useAsync(() => getCalendar(from.value, to.value));
watch([from, to], reload);

const isEmpty = computed(() => {
  const [first, last] = week.value ? [from.value, to.value] : [`${month.value}-01`, `${month.value}-31`];
  return !data.value?.vacations.some(({ startDate, endDate }) => startDate <= last && endDate >= first);
});

const selected = ref<CalendarVacation>();
const reviewed = ref<VacationRequest>();

/** A validator goes straight to the decision. Everyone else sees the details. */
async function select(vacation: CalendarVacation) {
  if (!vacation.id || !canReview(vacation)) {
    selected.value = vacation;
    return;
  }
  try {
    reviewed.value = await getRequest(vacation.id);
  } catch (cause) {
    toast.error(errorMessage(cause));
  }
}
</script>

<template>
  <!-- Like a wall calendar: the picture of the month on top, the days below. -->
  <section class="overflow-hidden rounded-3xl bg-card shadow-lifted">
    <header class="relative isolate flex flex-col gap-5 px-5 pt-6 pb-4 text-white [--sea:8.25rem] md:min-h-72 md:[--sea:4.25rem] md:px-8 md:pt-8 md:pb-3.5">
      <SeaScene :sky="skyOf(shownDay)" :sun="sunOf(shownDay)" class="-z-10" />
      <div class="flex-1 max-md:pb-24">
        <h1 class="font-sans font-medium text-white/90">Team calendar</h1>
        <h2
          class="mt-1 text-4xl leading-none font-bold tracking-tight text-balance"
          :class="week ? 'md:text-5xl' : 'md:text-7xl'"
          aria-live="polite"
        >
          {{ title }}
        </h2>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 text-foreground max-md:w-full">
          <Button
            variant="outline"
            size="icon"
            class="border-transparent max-md:size-11"
            :aria-label="week ? 'Previous week' : 'Previous month'"
            @click="showPrevious"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            class="border-transparent max-md:size-11"
            :aria-label="week ? 'Next week' : 'Next month'"
            @click="showNext"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
          <Button
            class="bg-sun font-semibold text-sun-foreground hover:bg-white! disabled:bg-white/20 disabled:text-white disabled:opacity-100 max-md:h-11 max-md:flex-1"
            :disabled="isCurrent"
            @click="showToday"
          >
            Today
          </Button>
        </div>
        <SegmentedControl
          v-model="view"
          :options="[
            { value: 'month', label: 'Month' },
            { value: 'week', label: 'Week' },
          ]"
          label="View"
          class="max-md:w-full"
        />
      </div>
    </header>

    <Skeleton v-if="isLoading && !data" class="h-160 rounded-none" role="status" aria-label="Loading the calendar" />

    <LoadError v-else-if="error" class="shadow-none!" title="The calendar could not be loaded" :message="error" @retry="reload" />

    <div v-else-if="data" :aria-busy="isLoading" class="transition-opacity" :class="{ 'opacity-60': isLoading }">
      <template v-if="week">
        <WeekGrid class="max-md:hidden" :week="week" :calendar="data" @select="select" />
        <WeekAgenda class="p-4 md:hidden" :week="week" :calendar="data" @select="select" />
      </template>
      <template v-else>
        <MonthGrid class="max-md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
        <MonthAgenda class="p-4 md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
      </template>
    </div>

    <footer class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t px-5 py-3.5 text-sm md:px-8">
      <ul class="flex gap-5" aria-label="Colours">
        <li v-for="status in (['APPROVED', 'PENDING'] as const)" :key="status" class="flex items-center gap-2">
          <span
            class="flex h-6 w-9 items-center justify-center rounded-md border"
            :class="CALENDAR_CLASSES[status]"
            aria-hidden="true"
          >
            <component :is="STATUSES[status].icon" class="size-3.5" />
          </span>
          {{ STATUSES[status].label }}
        </li>
      </ul>
      <p v-if="data && isEmpty && !isLoading" class="font-medium">
        Nobody is off {{ week ? "this week" : `in ${title}` }}.
      </p>
      <p v-else-if="data" class="text-muted-foreground max-md:hidden">Choose a vacation to see its details.</p>
    </footer>
  </section>

  <VacationDialog v-model:vacation="selected" />
  <ReviewDialog v-model:request="reviewed" @changed="reload" />
</template>
