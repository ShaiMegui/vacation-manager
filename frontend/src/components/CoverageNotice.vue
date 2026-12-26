<script setup lang="ts">
import { CircleCheck, Users } from "@lucide/vue";
import { getCoverage } from "@/api";
import type { VacationRequest } from "@/api/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/composables/useAsync";
import { formatDays, formatRange } from "@/lib/dates";
import StatusBadge from "./StatusBadge.vue";

/** Before a decision: which colleagues are off, or asking to be, on the same dates. */
const props = defineProps<{ request: VacationRequest }>();

const { data, error, isLoading } = useAsync(() =>
  getCoverage(props.request.startDate, props.request.endDate, props.request.userId),
);
</script>

<template>
  <Skeleton v-if="isLoading" class="h-16" role="status" aria-label="Checking who else is off" />

  <p v-else-if="error" class="text-sm text-muted-foreground">Could not check who else is off on these dates.</p>

  <Alert v-else-if="data?.peopleAway === 0">
    <CircleCheck aria-hidden="true" />
    <AlertDescription>Nobody else is off on these dates.</AlertDescription>
  </Alert>

  <Alert v-else-if="data" class="border-pending/30">
    <Users aria-hidden="true" />
    <AlertTitle>
      {{ data.peopleAway === 1 ? "1 other person is" : `${data.peopleAway} other people are` }}
      off, or asking to be, on these dates
    </AlertTitle>
    <AlertDescription class="w-full">
      <ul class="mt-2 grid gap-2.5">
        <li v-for="vacation in data.vacations" :key="vacation.id" class="flex items-center justify-between gap-3">
          <span>
            <span class="block font-medium text-foreground">{{ vacation.employeeName }}</span>
            {{ formatRange(vacation.startDate, vacation.endDate) }},
            {{ formatDays(vacation.sharedWorkingDays) }} in common
          </span>
          <StatusBadge :status="vacation.status" />
        </li>
      </ul>
    </AlertDescription>
  </Alert>
</template>
