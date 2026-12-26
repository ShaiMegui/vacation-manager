<script setup lang="ts">
import { ArrowLeft, Pencil } from "@lucide/vue";
import { computed, ref } from "vue";
import { cancelRequest, getRequest } from "@/api";
import type { VacationRequest } from "@/api/types";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import LoadError from "@/components/LoadError.vue";
import PersonAvatar from "@/components/PersonAvatar.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import StatusHistory from "@/components/StatusHistory.vue";
import TripArt from "@/components/TripArt.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/composables/useAction";
import { useAsync } from "@/composables/useAsync";
import { useCanReview } from "@/composables/useCanReview";
import { formatDate, formatDays, formatRange } from "@/lib/dates";
import { useStore } from "@/store";

const props = defineProps<{ id: string }>();
const store = useStore();

const { data: request, error, isLoading, reload } = useAsync(() => getRequest(props.id));

const isOwn = computed(() => request.value?.userId === store.state.user?.id);
const isPending = computed(() => request.value?.status === "PENDING");
const canReview = useCanReview();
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
  <div v-if="isLoading && !request" role="status" aria-label="Loading the request" class="grid gap-5">
    <Skeleton class="h-5 w-32" />
    <div class="grid gap-6 lg:grid-cols-[1fr_21rem]">
      <Skeleton class="h-120 rounded-3xl" />
      <Skeleton class="h-60 rounded-2xl" />
    </div>
  </div>

  <LoadError v-else-if="error" title="This request could not be loaded" :message="error" @retry="reload" />

  <template v-else-if="request">
    <RouterLink
      :to="backTo.to"
      class="-ml-1 inline-flex items-center gap-1.5 rounded-md p-1 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ArrowLeft class="size-4" aria-hidden="true" /> {{ backTo.label }}
    </RouterLink>

    <div class="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
      <article class="overflow-hidden rounded-3xl bg-card shadow-lifted">
        <TripArt
          :start-date="request.startDate"
          :end-date="request.endDate"
          :working-days="request.workingDays"
          class="md:px-9 md:pt-8 md:[--sea:3.5rem]"
        >
          <div class="flex items-center justify-between gap-4">
            <h1 class="text-lg font-bold">
              Vacation request
              <span class="sr-only">, {{ formatRange(request.startDate, request.endDate) }}</span>
            </h1>
            <StatusBadge :status="request.status" />
          </div>
        </TripArt>

        <dl class="grid gap-x-8 gap-y-6 p-5 sm:grid-cols-2 md:px-9 md:py-8">
          <div>
            <dt class="text-sm text-muted-foreground">Employee</dt>
            <dd class="mt-1.5 flex items-center gap-2.5 font-medium">
              <PersonAvatar :name="request.employeeName" /> {{ request.employeeName }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted-foreground">Duration</dt>
            <dd class="mt-1.5 font-medium">{{ formatDays(request.workingDays) }}</dd>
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
        </dl>

        <!-- The stub: what can be done with the request. -->
        <div
          v-if="(isPending && isOwn) || canReview(request)"
          class="relative flex justify-end gap-2 border-t-2 border-dashed p-5 before:absolute before:-top-3 before:-left-3 before:size-6 before:rounded-full before:bg-background after:absolute after:-top-3 after:-right-3 after:size-6 after:rounded-full after:bg-background max-sm:*:flex-1 md:px-9"
        >
          <template v-if="isPending && isOwn">
            <ConfirmDialog
              v-model:open="isCancelOpen"
              title="Cancel this request?"
              description="The dates become free again. You cannot undo this, but you can send a new request."
              confirm-label="Cancel request"
              dismiss-label="Keep it"
              :is-busy="isRunning"
              @confirm="cancel"
            >
              <Button variant="outline" size="lg">Cancel request</Button>
            </ConfirmDialog>
            <Button as-child size="lg">
              <RouterLink :to="{ name: 'edit-request', params: { id } }"><Pencil aria-hidden="true" /> Edit</RouterLink>
            </Button>
          </template>
          <Button v-else size="lg" @click="reviewed = request">Review request</Button>
        </div>
      </article>

      <!-- The key loads the history again once the status has changed. -->
      <StatusHistory :key="request.status" :request-id="id" class="panel p-5 md:p-6" />
    </div>
  </template>

  <ReviewDialog v-model:request="reviewed" @changed="reload" />
</template>
