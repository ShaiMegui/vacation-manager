<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";
import type { CalendarVacation } from "@/api/types";
import { formatRange } from "@/lib/dates";
import PersonAvatar from "./PersonAvatar.vue";
import StatusBadge from "./StatusBadge.vue";

/** Who is off on a day, on a phone. */
defineProps<{ vacations: CalendarVacation[] }>();
defineEmits<{ select: [vacation: CalendarVacation] }>();
</script>

<template>
  <ul class="divide-y rounded-xl border">
    <li v-for="(vacation, index) in vacations" :key="index">
      <button
        type="button"
        class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        @click="$emit('select', vacation)"
      >
        <PersonAvatar :name="vacation.employeeName" />
        <span class="min-w-0 flex-1">
          <span class="block truncate font-medium">{{ vacation.employeeName }}</span>
          <span class="text-sm text-muted-foreground">{{ formatRange(vacation.startDate, vacation.endDate) }}</span>
        </span>
        <StatusBadge :status="vacation.status" />
        <ChevronRight class="max-sm:hidden size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  </ul>
</template>
