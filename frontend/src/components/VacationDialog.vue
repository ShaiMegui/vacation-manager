<script setup lang="ts">
import { computed } from "vue";
import type { CalendarVacation } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, formatDays } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import PersonAvatar from "./PersonAvatar.vue";
import TripDialogContent from "./TripDialogContent.vue";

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
    <TripDialogContent v-if="vacation" :vacation="vacation">
      <DialogHeader class="flex-row items-center gap-3">
        <PersonAvatar :name="vacation.employeeName" class="size-11" />
        <div>
          <DialogTitle class="font-heading text-xl font-bold">{{ vacation.employeeName }}</DialogTitle>
          <DialogDescription class="mt-1">{{ formatDays(vacation.workingDays) }} of vacation</DialogDescription>
        </div>
      </DialogHeader>

      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2.5">
        <dt class="text-muted-foreground">First day</dt>
        <dd class="font-medium">{{ formatDate(vacation.startDate) }}</dd>
        <dt class="text-muted-foreground">Last day</dt>
        <dd class="font-medium">{{ formatDate(vacation.endDate) }}</dd>
        <dt class="text-muted-foreground">Status</dt>
        <dd class="font-medium">{{ STATUSES[vacation.status].label }}</dd>
      </dl>

      <DialogFooter v-if="vacation.id" class="sm:-mx-5">
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'request', params: { id: vacation.id } }">Open request</RouterLink>
        </Button>
      </DialogFooter>
    </TripDialogContent>
  </Dialog>
</template>
