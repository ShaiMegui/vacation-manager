<script setup lang="ts">
import type { IsoDate, RequestStatus } from "@/api/types";
import { DialogContent } from "@/components/ui/dialog";
import StatusBadge from "./StatusBadge.vue";
import TripArt from "./TripArt.vue";

/** A dialog about one vacation, opened like a boarding pass. */
defineProps<{ vacation: { startDate: IsoDate; endDate: IsoDate; workingDays: number; status: RequestStatus } }>();
</script>

<template>
  <DialogContent
    class="max-h-[calc(100svh-2rem)] gap-0 overflow-x-hidden overflow-y-auto rounded-3xl p-0 shadow-lifted *:data-[slot=dialog-close]:top-3.5 *:data-[slot=dialog-close]:right-3.5 *:data-[slot=dialog-close]:text-white *:data-[slot=dialog-close]:hover:bg-white/20 sm:max-w-lg"
  >
    <TripArt :start-date="vacation.startDate" :end-date="vacation.endDate" :working-days="vacation.workingDays" class="pb-28">
      <StatusBadge :status="vacation.status" class="-mb-1" />
    </TripArt>
    <div class="grid gap-4 p-4 sm:p-5 sm:pb-4">
      <slot />
    </div>
  </DialogContent>
</template>
