<script setup lang="ts">
import { ChevronRight, Palmtree, Plus } from "@lucide/vue";
import { computed, ref } from "vue";
import { getBalance, getMyRequests } from "@/api";
import type { RequestStatus } from "@/api/types";
import BalanceSummary from "@/components/BalanceSummary.vue";
import LoadError from "@/components/LoadError.vue";
import PageHeader from "@/components/PageHeader.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import StatusFilter from "@/components/StatusFilter.vue";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/composables/useAsync";
import { formatDays, formatRange } from "@/lib/dates";
import { STATUS_KEYS, STATUSES } from "@/lib/statuses";

const { data, error, isLoading, reload } = useAsync(async () => {
  const [requests, balance] = await Promise.all([getMyRequests(), getBalance()]);
  // Vacations booked for next year count in next year's allowance: show it as soon as there is one.
  const nextYear = balance.year + 1;
  const hasNextYear = requests.some(
    (request) =>
      (request.status === "PENDING" || request.status === "APPROVED") && request.endDate >= `${nextYear}-01-01`,
  );
  return { requests, balances: hasNextYear ? [balance, await getBalance(nextYear)] : [balance] };
});

const status = ref<RequestStatus>();
const visible = computed(() =>
  (data.value?.requests ?? []).filter((request) => !status.value || request.status === status.value),
);
const counts = computed(
  () =>
    Object.fromEntries(
      STATUS_KEYS.map((key) => [key, data.value?.requests.filter((request) => request.status === key).length ?? 0]),
    ) as Record<RequestStatus, number>,
);
</script>

<template>
  <PageHeader title="My vacations">
    <Button as-child>
      <RouterLink :to="{ name: 'new-request' }"><Plus aria-hidden="true" /> Request vacation</RouterLink>
    </Button>
  </PageHeader>

  <div v-if="isLoading" role="status" aria-label="Loading your vacations" class="grid gap-4">
    <Skeleton class="h-32 rounded-xl" />
    <Skeleton class="mt-6 h-9 w-80 max-w-full" />
    <Skeleton v-for="row in 4" :key="row" class="h-16" />
  </div>

  <LoadError v-else-if="error" title="Your vacations could not be loaded" :message="error" @retry="reload" />

  <template v-else-if="data">
    <div class="grid gap-4" :class="{ 'lg:grid-cols-2': data.balances.length > 1 }">
      <BalanceSummary v-for="balance in data.balances" :key="balance.year" :balance="balance" />
    </div>

    <Empty v-if="data.requests.length === 0" class="mt-8 border py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Palmtree aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>No vacation yet</EmptyTitle>
        <EmptyDescription>Choose your dates and a validator will review them.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'new-request' }">Request vacation</RouterLink>
        </Button>
      </EmptyContent>
    </Empty>

    <section v-else aria-label="My requests" class="mt-8">
      <StatusFilter v-model="status" :counts="counts" />

      <p v-if="visible.length === 0" class="mt-3 rounded-xl border border-dashed py-12 text-center text-muted-foreground">
        You have no {{ status && STATUSES[status].label.toLowerCase() }} requests.
      </p>

      <ul v-else class="mt-3 divide-y rounded-xl border">
        <li
          v-for="request in visible"
          :key="request.id"
          class="relative flex items-center gap-4 px-4 py-4 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 md:px-5"
        >
          <div class="grid min-w-0 flex-1 gap-x-6 gap-y-1 md:grid-cols-[13rem_9rem_1fr] md:items-center">
            <RouterLink
              :to="{ name: 'request', params: { id: request.id } }"
              class="font-medium outline-none after:absolute after:inset-0"
            >
              {{ formatRange(request.startDate, request.endDate) }}
            </RouterLink>
            <span class="text-sm text-muted-foreground tabular-nums">{{ formatDays(request.workingDays) }}</span>
            <span class="truncate text-sm text-muted-foreground max-md:hidden">{{ request.reason }}</span>
          </div>
          <StatusBadge :status="request.status" />
          <ChevronRight class="size-4 shrink-0 text-muted-foreground max-sm:hidden" aria-hidden="true" />
        </li>
      </ul>
    </section>
  </template>
</template>
