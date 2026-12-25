<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, formatDays } from "@/lib/dates";
import { useStore } from "@/store";
import StatusBadge from "./StatusBadge.vue";

/** What the whole team can see of a vacation. The dialog is open as long as there is one. */
const vacation = defineModel<CalendarVacation>("vacation");
const store = useStore();

const isOpen = computed({
  get: () => vacation.value !== undefined,
  set: (open) => {
    if (!open) vacation.value = undefined;
  },
});
// The full request, with its reason, is for its owner and the validators.
const canOpenRequest = computed(
  () => store.getters.isValidator || vacation.value?.userId === store.state.user?.id,
);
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

      <DialogFooter v-if="canOpenRequest">
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'request', params: { id: vacation.id } }">Open request</RouterLink>
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
