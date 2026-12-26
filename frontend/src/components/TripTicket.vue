<script setup lang="ts">
import type { VacationRequest } from "@/api/types";
import { formatRange } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import TripRoute from "./TripRoute.vue";

/** One of my requests, as a boarding pass whose stub carries the status. */
defineProps<{ request: VacationRequest }>();
</script>

<template>
  <article
    class="ticket-shadow group relative transition-[translate,filter] duration-300 ease-out hover:-translate-y-1 has-focus-visible:-translate-y-1 motion-reduce:transition-none"
  >
    <div class="ticket flex overflow-hidden rounded-2xl bg-card">
      <div class="min-w-0 flex-1 p-4 sm:p-5">
        <TripRoute :start-date="request.startDate" :end-date="request.endDate" :working-days="request.workingDays" />
        <p class="mt-3 truncate border-t border-dashed pt-3 text-sm text-muted-foreground">
          {{ request.reason ?? "No reason given" }}
        </p>
      </div>
      <div
        class="flex w-(--stub) shrink-0 flex-col items-center justify-center gap-1.5 border-l-2 border-dashed border-current/25 text-xs font-semibold sm:text-sm"
        :class="STATUSES[request.status].classes"
      >
        <component :is="STATUSES[request.status].icon" class="size-6" aria-hidden="true" />
        {{ STATUSES[request.status].label }}
      </div>
    </div>
    <RouterLink
      :to="{ name: 'request', params: { id: request.id } }"
      class="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span class="sr-only">
        {{ formatRange(request.startDate, request.endDate) }}, {{ STATUSES[request.status].label }}
      </span>
    </RouterLink>
  </article>
</template>

<style scoped>
.ticket {
  --stub: 5.75rem;
  /* Two half-moons punched where the stub tears off. */
  mask:
    radial-gradient(circle 9px at calc(100% - var(--stub)) 0, transparent 96%, #000),
    radial-gradient(circle 9px at calc(100% - var(--stub)) 100%, transparent 96%, #000);
  mask-composite: intersect;
}
/* A mask also cuts box shadows, so the shadow is drawn around it. */
.ticket-shadow {
  filter: drop-shadow(0 1px 1px rgb(11 46 79 / 0.08)) drop-shadow(0 10px 16px rgb(11 46 79 / 0.1));
}
.ticket-shadow:hover {
  filter: drop-shadow(0 1px 1px rgb(11 46 79 / 0.08)) drop-shadow(0 20px 24px rgb(11 46 79 / 0.18));
}
</style>
