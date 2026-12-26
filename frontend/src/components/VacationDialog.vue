<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, formatDays } from "@/lib/dates";
import StatusBadge from "./StatusBadge.vue";

/** What the whole team can see of a vacation. The dialog is open as long as there is one. */
const vacation = defineModel<CalendarVacation>("vacation");

const isOpen = computed({
  get: () => vacation.value !== undefined,
  set: (open) => {
    if (!open) vacation.value = undefined;
  },
});
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogContent v-if="vacation" class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ vacation.employeeName }}</DialogTitle>
        <DialogDescription>{{ formatDays(vacation.workingDays) }} of vacation</DialogDescription>
      </DialogHeader>

      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3">
        <dt class="text-muted-foreground">First day</dt>
        <dd class="font-medium">{{ formatDate(vacation.startDate) }}</dd>
        <dt class="text-muted-foreground">Last day</dt>
        <dd class="font-medium">{{ formatDate(vacation.endDate) }}</dd>
        <dt class="text-muted-foreground">Status</dt>
        <dd><StatusBadge :status="vacation.status" /></dd>
      </dl>

      <DialogFooter v-if="vacation.id">
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'request', params: { id: vacation.id } }">Open request</RouterLink>
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
