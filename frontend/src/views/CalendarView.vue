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
import PageHeader from "@/components/PageHeader.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import VacationDialog from "@/components/VacationDialog.vue";
import WeekAgenda from "@/components/WeekAgenda.vue";
import WeekGrid from "@/components/WeekGrid.vue";
import { useAsync } from "@/composables/useAsync";
import { useCanReview } from "@/composables/useCanReview";
import { weekOf, weeksOf } from "@/lib/calendarGrid";
import { addDays, formatMonth, formatRange, isIsoDate } from "@/lib/dates";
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
function showView(view: "month" | "week") {
  if (view === "week") return showWeek(isCurrent.value ? currentDay : `${month.value}-01`);
  return showMonth(isCurrent.value ? currentMonth : to.value.slice(0, 7));
}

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
  <PageHeader title="Team calendar" description="Who is off, and when." />

  <div class="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
    <div class="flex items-center gap-2 max-md:w-full">
      <Button variant="outline" size="icon" class="max-md:size-10" :aria-label="week ? 'Previous week' : 'Previous month'" @click="showPrevious">
        <ChevronLeft aria-hidden="true" />
      </Button>
      <h2 class="min-w-48 text-center text-lg font-semibold max-md:min-w-0 max-md:flex-1 max-md:text-base" aria-live="polite">
        {{ title }}
      </h2>
      <Button variant="outline" size="icon" class="max-md:size-10" :aria-label="week ? 'Next week' : 'Next month'" @click="showNext">
        <ChevronRight aria-hidden="true" />
      </Button>
      <Button variant="outline" class="ml-2 max-md:h-10" :disabled="isCurrent" @click="showToday">
        Today
      </Button>
    </div>
    <div role="group" aria-label="View" class="flex gap-1 rounded-lg bg-muted p-1 max-md:w-full">
      <button
        v-for="view in (['month', 'week'] as const)"
        :key="view"
        type="button"
        :aria-pressed="(week ? 'week' : 'month') === view"
        class="h-7 rounded-md px-3 text-sm font-medium text-muted-foreground capitalize outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm max-md:h-9 max-md:flex-1"
        @click="showView(view)"
      >
        {{ view }}
      </button>
    </div>
    <ul class="flex gap-4 text-sm" aria-label="Colours">
      <li v-for="status in (['APPROVED', 'PENDING'] as const)" :key="status" class="flex items-center gap-2">
        <span
          class="flex size-6 items-center justify-center rounded-md border"
          :class="CALENDAR_CLASSES[status]"
          aria-hidden="true"
        >
          <component :is="STATUSES[status].icon" class="size-3.5" />
        </span>
        {{ STATUSES[status].label }}
      </li>
    </ul>
  </div>

  <Skeleton v-if="isLoading && !data" class="h-160 rounded-xl" role="status" aria-label="Loading the calendar" />

  <LoadError v-else-if="error" title="The calendar could not be loaded" :message="error" @retry="reload" />

  <div v-else-if="data" :aria-busy="isLoading" class="transition-opacity" :class="{ 'opacity-60': isLoading }">
    <template v-if="week">
      <WeekGrid class="max-md:hidden" :week="week" :calendar="data" @select="select" />
      <WeekAgenda class="md:hidden" :week="week" :calendar="data" @select="select" />
    </template>
    <template v-else>
      <MonthGrid class="max-md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
      <MonthAgenda class="md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
    </template>
    <p v-if="isEmpty && !isLoading" class="mt-4 text-center text-muted-foreground max-md:hidden">
      Nobody is off {{ week ? "this week" : `in ${title}` }}.
    </p>
  </div>

  <VacationDialog v-model:vacation="selected" />
  <ReviewDialog v-model:request="reviewed" @changed="reload" />
</template>
