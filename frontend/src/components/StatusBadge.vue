<script setup lang="ts">
import type { RequestStatus } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { STATUSES } from "@/lib/statuses";

defineProps<{ status: RequestStatus }>();
</script>

<template>
  <Badge :class="[STATUSES[status].classes, 'h-6 px-2.5']">
    <component :is="STATUSES[status].icon" aria-hidden="true" />
    {{ STATUSES[status].label }}
  </Badge>
</template>
