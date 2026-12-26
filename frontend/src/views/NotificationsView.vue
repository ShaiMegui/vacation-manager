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
    <Skeleton v-for="row in 3" :key="row" class="h-20 rounded-2xl" />
  </div>

  <LoadError v-else-if="error" title="Your notifications could not be loaded" :message="error" @retry="reload" />

  <Empty v-else-if="data?.items.length === 0" class="panel py-16">
    <EmptyHeader>
      <EmptyMedia variant="icon"><BellOff aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>No notifications yet</EmptyTitle>
      <EmptyDescription>You will read here when a validator approves or rejects a request.</EmptyDescription>
    </EmptyHeader>
  </Empty>

  <ul v-else-if="data" class="grid gap-3">
    <li
      v-for="notification in data.items"
      :key="notification.id"
      class="panel relative flex gap-4 p-4 transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lifted has-focus-visible:ring-3 has-focus-visible:ring-ring motion-reduce:transition-none md:p-5"
    >
      <span
        class="flex size-11 shrink-0 items-center justify-center rounded-xl"
        :class="statusOf(notification).classes"
      >
        <component :is="statusOf(notification).icon" class="size-5.5" aria-hidden="true" />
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
      <span v-if="!notification.readAt" class="mt-2 size-2.5 shrink-0 rounded-full bg-sun ring-4 ring-sun/25">
        <span class="sr-only">Unread</span>
      </span>
    </li>
  </ul>
</template>
