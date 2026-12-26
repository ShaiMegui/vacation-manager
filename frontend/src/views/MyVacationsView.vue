<script setup lang="ts">
import { Palmtree } from "@lucide/vue";
import { computed, ref } from "vue";
import { getBalance, getMyRequests } from "@/api";
import type { RequestStatus } from "@/api/types";
import LoadError from "@/components/LoadError.vue";
import StatusFilter from "@/components/StatusFilter.vue";
import TripTicket from "@/components/TripTicket.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import VacationHero from "@/components/VacationHero.vue";
import { useAsync } from "@/composables/useAsync";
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
  <div v-if="isLoading" role="status" aria-label="Loading your vacations" class="grid gap-5">
    <Skeleton class="h-105 rounded-3xl" />
    <Skeleton class="mt-4 h-10 w-80 max-w-full rounded-xl" />
    <div class="grid gap-5 lg:grid-cols-2">
      <Skeleton v-for="ticket in 4" :key="ticket" class="h-40 rounded-2xl" />
    </div>
  </div>

  <LoadError v-else-if="error" title="Your vacations could not be loaded" :message="error" @retry="reload" />

  <template v-else-if="data">
    <VacationHero :balances="data.balances" :requests="data.requests" />

    <Empty v-if="data.requests.length === 0" class="panel mt-8 py-16">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Palmtree aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>No vacation yet</EmptyTitle>
        <EmptyDescription>Your requests will line up here, with their status.</EmptyDescription>
      </EmptyHeader>
    </Empty>

    <section v-else aria-labelledby="my-requests" class="mt-10">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="my-requests" class="text-2xl font-bold tracking-tight">My vacations</h2>
        <StatusFilter v-model="status" :counts="counts" />
      </div>

      <p v-if="visible.length === 0" class="panel mt-5 py-14 text-center text-muted-foreground">
        You have no {{ status && STATUSES[status].label.toLowerCase() }} requests.
      </p>
      <ul v-else class="mt-5 grid gap-5 lg:grid-cols-2">
        <li v-for="request in visible" :key="request.id"><TripTicket :request="request" /></li>
      </ul>
    </section>
  </template>
</template>
