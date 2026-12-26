<script setup lang="ts">
import { getLocalTimeZone, today } from "@internationalized/date";
import { ChevronLeft, ChevronRight } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { getCalendar, getRequest } from "@/api";
import { errorMessage } from "@/api/http";
import type { CalendarVacation, VacationRequest } from "@/api/types";
import LoadError from "@/components/LoadError.vue";
import MonthAgenda from "@/components/MonthAgenda.vue";
import MonthGrid from "@/components/MonthGrid.vue";
import PageHeader from "@/components/PageHeader.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import VacationDialog from "@/components/VacationDialog.vue";
import { useAsync } from "@/composables/useAsync";
import { useCanReview } from "@/composables/useCanReview";
import { weeksOf } from "@/lib/calendarGrid";
import { addDays, formatMonth } from "@/lib/dates";
import { CALENDAR_CLASSES, STATUSES } from "@/lib/statuses";

const route = useRoute();
const router = useRouter();
const canReview = useCanReview();

// The month lives in the address, "YYYY-MM", so Back, refresh and a shared link keep it.
const currentMonth = today(getLocalTimeZone()).toString().slice(0, 7);
const month = computed(() => {
  const asked = String(route.query.month);
  return /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : currentMonth;
});
const firstDay = computed(() => `${month.value}-01`);
const weeks = computed(() => weeksOf(month.value));

const showMonth = (value: string) => router.push({ query: { month: value === currentMonth ? undefined : value } });
const showPrevious = () => showMonth(addDays(firstDay.value, -1).slice(0, 7));
const showNext = () => showMonth(addDays(firstDay.value, 31).slice(0, 7));

const { data, error, isLoading, reload } = useAsync(() =>
  getCalendar(weeks.value[0]![0]!, weeks.value.at(-1)![6]!),
);
watch(month, reload);

const isMonthEmpty = computed(
  () =>
    !data.value?.vacations.some(
      ({ startDate, endDate }) => startDate.slice(0, 7) <= month.value && endDate.slice(0, 7) >= month.value,
    ),
);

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
      <Button variant="outline" size="icon" class="max-md:size-10" aria-label="Previous month" @click="showPrevious">
        <ChevronLeft aria-hidden="true" />
      </Button>
      <h2 class="min-w-40 text-center text-lg font-semibold max-md:flex-1" aria-live="polite">
        {{ formatMonth(firstDay) }}
      </h2>
      <Button variant="outline" size="icon" class="max-md:size-10" aria-label="Next month" @click="showNext">
        <ChevronRight aria-hidden="true" />
      </Button>
      <Button variant="outline" class="ml-2 max-md:h-10" :disabled="month === currentMonth" @click="showMonth(currentMonth)">
        Today
      </Button>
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
    <MonthGrid class="max-md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
    <MonthAgenda class="md:hidden" :month="month" :weeks="weeks" :calendar="data" @select="select" />
    <p v-if="isMonthEmpty && !isLoading" class="mt-4 text-center text-muted-foreground max-md:hidden">
      Nobody is off in {{ formatMonth(firstDay) }}.
    </p>
  </div>

  <VacationDialog v-model:vacation="selected" />
  <ReviewDialog v-model:request="reviewed" @changed="reload" />
</template>
