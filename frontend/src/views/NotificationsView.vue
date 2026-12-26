<script setup lang="ts">
import { BellOff } from "@lucide/vue";
import { getNotifications, markNotificationRead } from "@/api";
import type { NotificationItem } from "@/api/types";
import LoadError from "@/components/LoadError.vue";
import PageHeader from "@/components/PageHeader.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsync } from "@/composables/useAsync";
import { formatMoment, formatRange } from "@/lib/dates";
import { STATUSES } from "@/lib/statuses";
import { useStore } from "@/store";

const store = useStore();
const { data, error, isLoading, reload } = useAsync(getNotifications);

const statusOf = ({ type }: NotificationItem) => STATUSES[type === "REQUEST_APPROVED" ? "APPROVED" : "REJECTED"];

/** Runs beside the navigation to the request. If it fails, the notification simply stays unread. */
async function markRead(notification: NotificationItem) {
  if (notification.readAt) return;
  await markNotificationRead(notification.id).catch(() => undefined);
  await store.dispatch("loadUnreadCount");
}
</script>

<template>
  <PageHeader title="Notifications" description="Decisions on your vacation requests." />

  <div v-if="isLoading" role="status" aria-label="Loading your notifications" class="grid gap-3">
    <Skeleton v-for="row in 3" :key="row" class="h-20" />
  </div>

  <LoadError v-else-if="error" title="Your notifications could not be loaded" :message="error" @retry="reload" />

  <Empty v-else-if="data?.items.length === 0" class="border py-16">
    <EmptyHeader>
      <EmptyMedia variant="icon"><BellOff aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>No notifications yet</EmptyTitle>
      <EmptyDescription>You will read here when a validator approves or rejects a request.</EmptyDescription>
    </EmptyHeader>
  </Empty>

  <ul v-else-if="data" class="divide-y rounded-xl border">
    <li
      v-for="notification in data.items"
      :key="notification.id"
      class="relative flex gap-4 px-4 py-4 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 md:px-5"
    >
      <span
        class="flex size-9 shrink-0 items-center justify-center rounded-full"
        :class="statusOf(notification).classes"
      >
        <component :is="statusOf(notification).icon" class="size-4.5" aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1">
        <RouterLink
          :to="{ name: 'request', params: { id: notification.requestId } }"
          class="outline-none after:absolute after:inset-0"
          :class="{ 'font-semibold': !notification.readAt }"
          @click="markRead(notification)"
        >
          Your vacation {{ formatRange(notification.startDate, notification.endDate) }} was
          {{ statusOf(notification).label.toLowerCase() }}
        </RouterLink>
        <p v-if="notification.comment" class="mt-0.5 max-w-prose text-muted-foreground">{{ notification.comment }}</p>
        <p class="mt-1 text-sm text-muted-foreground">{{ formatMoment(notification.createdAt) }}</p>
      </div>
      <span v-if="!notification.readAt" class="mt-2 size-2.5 shrink-0 rounded-full bg-primary">
        <span class="sr-only">Unread</span>
      </span>
    </li>
  </ul>
</template>
