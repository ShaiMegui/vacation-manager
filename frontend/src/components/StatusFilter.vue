<script setup lang="ts">
import { computed } from "vue";
import type { RequestStatus } from "@/api/types";
import { STATUS_KEYS, STATUSES } from "@/lib/statuses";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{ counts?: Record<RequestStatus, number> }>();
/** Undefined shows every status. */
const status = defineModel<RequestStatus>();

const options = computed(() => [
  { value: undefined, label: "All" },
  ...STATUS_KEYS.map((key) => ({ value: key, label: STATUSES[key].label, count: props.counts?.[key] })),
]);
</script>

<template>
  <SegmentedControl v-model="status" :options="options" label="Filter by status" />
</template>
