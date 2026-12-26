<script setup lang="ts">
import { getLocalTimeZone, today } from "@internationalized/date";
import type { IsoDate } from "@/api/types";
import { skyOf, sunOf } from "@/lib/skies";
import SeaScene from "./SeaScene.vue";
import TripRoute from "./TripRoute.vue";

/** The top of a boarding pass: the dates in front of the sky of their month. */
defineProps<{ startDate?: IsoDate; endDate?: IsoDate; workingDays?: number }>();

const currentDay = today(getLocalTimeZone()).toString();
</script>

<template>
  <div class="relative isolate flex flex-col gap-6 overflow-hidden px-5 pt-5 pb-30 text-white [--sea:2.75rem]">
    <SeaScene :sky="skyOf(startDate ?? currentDay)" :sun="{ ...sunOf(startDate ?? currentDay), y: 0 }" class="-z-10" />
    <slot />
    <TripRoute :start-date="startDate" :end-date="endDate" :working-days="workingDays" />
  </div>
</template>
