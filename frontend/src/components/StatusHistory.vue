<script setup lang="ts">
import { getHistory } from "@/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/composables/useAsync";
import { formatMoment } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";

const props = defineProps<{ requestId: string }>();

const { data: entries, error, isLoading, reload } = useAsync(() => getHistory(props.requestId));
</script>

<template>
  <section aria-labelledby="history-title">
    <h2 id="history-title" class="text-lg font-bold">History</h2>

    <div v-if="isLoading" role="status" aria-label="Loading the history" class="mt-4 grid gap-4">
      <Skeleton v-for="row in 2" :key="row" class="h-10 w-72 max-w-full" />
    </div>

    <p v-else-if="error" role="alert" class="mt-3 text-sm text-muted-foreground">
      The history could not be loaded.
      <Button variant="link" class="h-auto p-0" @click="reload">Try again</Button>
    </p>

    <ol v-else class="mt-4">
      <li v-for="entry in entries" :key="entry.id" class="group relative flex gap-4 pb-6 last:pb-0">
        <span class="absolute top-8 bottom-0 left-4 w-px bg-border group-last:hidden" aria-hidden="true" />
        <span
          class="flex size-8 shrink-0 items-center justify-center rounded-full"
          :class="STATUSES[entry.toStatus].classes"
        >
          <component :is="STATUSES[entry.toStatus].icon" class="size-4" aria-hidden="true" />
        </span>
        <div class="min-w-0 pt-1">
          <p>
            <span class="font-medium">{{ entry.fromStatus ? STATUSES[entry.toStatus].label : "Requested" }}</span>
            by {{ entry.actorName }}
          </p>
          <p class="text-sm text-muted-foreground">{{ formatMoment(entry.createdAt) }}</p>
          <p v-if="entry.comment" class="mt-2 max-w-prose rounded-lg bg-muted px-3 py-2 whitespace-pre-line">
            {{ entry.comment }}
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>
