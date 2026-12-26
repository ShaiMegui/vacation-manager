<script setup lang="ts">
import { ArrowLeft, Pencil } from "@lucide/vue";
import { computed, ref } from "vue";
import { cancelRequest, getRequest } from "@/api";
import type { VacationRequest } from "@/api/types";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import LoadError from "@/components/LoadError.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/composables/useAction";
import { useAsync } from "@/composables/useAsync";
import { formatDate, formatDays, formatMoment, formatRange } from "@/lib/dates";
import { useStore } from "@/store";

const props = defineProps<{ id: string }>();
const store = useStore();

const { data: request, error, isLoading, reload } = useAsync(() => getRequest(props.id));

const isOwn = computed(() => request.value?.userId === store.state.user?.id);
const isPending = computed(() => request.value?.status === "PENDING");
const canReview = computed(() => isPending.value && !isOwn.value && store.getters.isValidator);
const backTo = computed(() =>
  isOwn.value || !store.getters.isValidator
    ? { to: { name: "my-vacations" }, label: "My vacations" }
    : { to: { name: "all-requests" }, label: "All requests" },
);

const isCancelOpen = ref(false);
const { isRunning, run } = useAction();
async function cancel() {
  const isDone = await run(() => cancelRequest(props.id), "Request cancelled");
  isCancelOpen.value = false;
  if (isDone) await reload();
}

const reviewed = ref<VacationRequest>();
</script>

<template>
  <div v-if="isLoading && !request" role="status" aria-label="Loading the request" class="grid gap-4">
    <Skeleton class="h-5 w-32" />
    <Skeleton class="h-9 w-72 max-w-full" />
    <Skeleton class="mt-4 h-72 rounded-xl" />
  </div>

  <LoadError v-else-if="error" title="This request could not be loaded" :message="error" @retry="reload" />

  <template v-else-if="request">
    <RouterLink
      :to="backTo.to"
      class="-ml-1 inline-flex items-center gap-1.5 rounded-md p-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ArrowLeft class="size-4" aria-hidden="true" /> {{ backTo.label }}
    </RouterLink>

    <header class="mt-3 mb-6 flex flex-wrap items-center justify-between gap-4 md:mb-8">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 class="text-2xl font-semibold tracking-tight">{{ formatRange(request.startDate, request.endDate) }}</h1>
        <StatusBadge :status="request.status" />
      </div>
      <div v-if="isPending && isOwn" class="flex gap-2 max-sm:w-full max-sm:*:flex-1">
        <ConfirmDialog
          v-model:open="isCancelOpen"
          title="Cancel this request?"
          description="The dates become free again. You cannot undo this, but you can send a new request."
          confirm-label="Cancel request"
          dismiss-label="Keep it"
          :is-busy="isRunning"
          @confirm="cancel"
        >
          <Button variant="outline">Cancel request</Button>
        </ConfirmDialog>
        <Button as-child>
          <RouterLink :to="{ name: 'edit-request', params: { id } }"><Pencil aria-hidden="true" /> Edit</RouterLink>
        </Button>
      </div>
      <Button v-else-if="canReview" @click="reviewed = request">Review request</Button>
    </header>

    <dl class="grid gap-x-8 gap-y-6 rounded-xl border p-5 sm:grid-cols-2 md:p-6">
      <div>
        <dt class="text-sm text-muted-foreground">Employee</dt>
        <dd class="mt-1 font-medium">{{ request.employeeName }}</dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">Duration</dt>
        <dd class="mt-1 font-medium">{{ formatDays(request.workingDays) }}</dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">First day</dt>
        <dd class="mt-1 font-medium">{{ formatDate(request.startDate) }}</dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">Last day</dt>
        <dd class="mt-1 font-medium">{{ formatDate(request.endDate) }}</dd>
      </div>
      <div class="sm:col-span-2">
        <dt class="text-sm text-muted-foreground">Reason</dt>
        <dd class="mt-1 max-w-prose whitespace-pre-line">{{ request.reason ?? "No reason given" }}</dd>
      </div>
      <div class="sm:col-span-2">
        <dt class="text-sm text-muted-foreground">Requested</dt>
        <dd class="mt-1">{{ formatMoment(request.createdAt) }}</dd>
      </div>
      <div v-if="request.decidedBy && request.decidedAt" class="border-t pt-6 sm:col-span-2">
        <dt class="text-sm text-muted-foreground">
          {{ request.status === "APPROVED" ? "Approved" : "Rejected" }} by {{ request.decidedBy }},
          {{ formatMoment(request.decidedAt) }}
        </dt>
        <dd class="mt-1 max-w-prose whitespace-pre-line">{{ request.decisionComment ?? "No comment" }}</dd>
      </div>
    </dl>
  </template>

  <ReviewDialog v-model:request="reviewed" @decided="reload" />
</template>
