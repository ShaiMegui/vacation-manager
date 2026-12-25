<script setup lang="ts">
import type { RequestStatus } from "@/api/types";
import { STATUS_KEYS, STATUSES } from "@/lib/statuses";

defineProps<{ counts?: Record<RequestStatus, number> }>();
/** Undefined shows every status. */
const status = defineModel<RequestStatus>();

const options = [undefined, ...STATUS_KEYS];
</script>

<template>
  <div role="group" aria-label="Filter by status" class="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
    <button
      v-for="option in options"
      :key="option ?? 'all'"
      type="button"
      :aria-pressed="status === option"
      class="h-10 shrink-0 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground md:h-9"
      @click="status = option"
    >
      {{ option ? STATUSES[option].label : "All" }}
      <span v-if="counts && option" class="ml-1 font-normal text-muted-foreground tabular-nums">{{ counts[option] }}</span>
    </button>
  </div>
</template>
