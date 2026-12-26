<script setup lang="ts">
import { computed } from "vue";
import type { Balance } from "@/api/types";

const props = defineProps<{ balance: Balance }>();

const share = (days: number) => `${Math.min(100, (days / Math.max(1, props.balance.annualAllowance)) * 100)}%`;
const parts = computed(() => [
  { label: "Used", days: props.balance.used, swatch: "bg-primary" },
  { label: "Pending", days: props.balance.pending, swatch: "bg-pending/60" },
  { label: "Left", days: props.balance.remaining, swatch: "bg-muted ring-1 ring-border ring-inset" },
]);
</script>

<template>
  <section :aria-labelledby="`balance-${balance.year}`" class="rounded-xl border p-5 md:p-6">
    <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <h2 :id="`balance-${balance.year}`">
        <span class="block text-sm text-muted-foreground">Your balance for {{ balance.year }}</span>
        <span class="mt-1 block text-3xl font-semibold tracking-tight tabular-nums">
          {{ balance.remaining }}
          <span class="text-base font-normal tracking-normal text-muted-foreground">
            of {{ balance.annualAllowance }} days left
          </span>
        </span>
      </h2>
      <dl class="flex gap-6 text-sm">
        <div v-for="part in parts" :key="part.label" class="flex items-center gap-2">
          <span class="size-2.5 rounded-full" :class="part.swatch" aria-hidden="true" />
          <dt class="text-muted-foreground">{{ part.label }}</dt>
          <dd class="font-medium tabular-nums">{{ part.days }}</dd>
        </div>
      </dl>
    </div>
    <div class="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div v-if="balance.used" class="bg-primary" :style="{ width: share(balance.used) }" />
      <div v-if="balance.pending" class="bg-pending/60" :style="{ width: share(balance.pending) }" />
    </div>
  </section>
</template>
