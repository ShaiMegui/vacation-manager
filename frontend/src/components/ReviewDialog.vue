<script setup lang="ts">
import { type ComponentPublicInstance, computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { approveRequest, getRequest, rejectRequest } from "@/api";
import type { VacationRequest } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/composables/useAction";
import { formatDays, formatRange } from "@/lib/dates";
import CoverageNotice from "./CoverageNotice.vue";
import PersonAvatar from "./PersonAvatar.vue";
import TripDialogContent from "./TripDialogContent.vue";

/** The request under review. The dialog is open as long as there is one. */
const request = defineModel<VacationRequest>("request");
/** The request was decided, or turns out to have been edited: what the page shows is outdated. */
const emit = defineEmits<{ changed: [] }>();

const { isRunning, run } = useAction();
const isRejecting = ref(false);
const comment = ref("");
const commentError = ref("");

watch(request, () => {
  isRejecting.value = false;
  comment.value = "";
  commentError.value = "";
});

const isOpen = computed({
  get: () => request.value !== undefined,
  set: (open) => {
    if (!open && !isRunning.value) request.value = undefined;
  },
});

const commentField = useTemplateRef<ComponentPublicInstance>("comment-field");
async function startRejecting() {
  isRejecting.value = true;
  await nextTick();
  commentField.value?.$el.focus();
}

async function decide(reviewed: VacationRequest, action: () => Promise<unknown>, outcome: string) {
  if (await run(action, `${reviewed.employeeName}'s vacation ${outcome}`)) {
    request.value = undefined;
    emit("changed");
    return;
  }
  // Refused because it was edited in the meantime: show the new version.
  const latest = await getRequest(reviewed.id).catch(() => undefined);
  if (latest && request.value && latest.updatedAt !== reviewed.updatedAt) {
    request.value = latest;
    emit("changed");
  }
}

function approve(reviewed: VacationRequest) {
  return decide(reviewed, () => approveRequest(reviewed), "approved");
}

function reject(reviewed: VacationRequest) {
  if (!comment.value.trim()) {
    commentError.value = "Explain why, so they know what to change.";
    return;
  }
  return decide(reviewed, () => rejectRequest(reviewed, comment.value.trim()), "rejected");
}
</script>

<template>
  <Dialog v-model:open="isOpen">
    <TripDialogContent v-if="request" :vacation="request">
      <DialogHeader class="flex-row items-center gap-3">
        <PersonAvatar :name="request.employeeName" class="size-11" />
        <div>
          <DialogTitle class="font-heading text-xl font-bold">
            {{ isRejecting ? "Reject" : "Review" }} {{ request.employeeName }}'s request
          </DialogTitle>
          <DialogDescription class="mt-1">
            {{ formatRange(request.startDate, request.endDate) }}, {{ formatDays(request.workingDays) }}
          </DialogDescription>
        </div>
      </DialogHeader>

      <!-- The key loads it again when the dates change under review. -->
      <CoverageNotice :key="request.updatedAt" :request="request" />

      <form v-if="isRejecting" id="reject-form" class="grid gap-2" @submit.prevent="reject(request)">
        <Label for="comment">Why are you rejecting it?</Label>
        <Textarea
          id="comment"
          ref="comment-field"
          v-model="comment"
          rows="4"
          maxlength="1000"
          :aria-invalid="commentError !== ''"
          aria-describedby="comment-help"
        />
        <p id="comment-help" class="text-sm" :class="commentError ? 'text-destructive' : 'text-muted-foreground'">
          {{ commentError || `${request.employeeName} will read this comment.` }}
        </p>
      </form>
      <div v-else>
        <h3 class="text-sm text-muted-foreground">Reason</h3>
        <p class="mt-1 whitespace-pre-line">{{ request.reason ?? "No reason given" }}</p>
      </div>

      <DialogFooter v-if="isRejecting" class="sm:-mx-5">
        <Button variant="outline" :disabled="isRunning" @click="isRejecting = false">Back</Button>
        <Button type="submit" form="reject-form" variant="destructive" :disabled="isRunning">
          <Spinner v-if="isRunning" /> Reject request
        </Button>
      </DialogFooter>
      <DialogFooter v-else class="sm:-mx-5">
        <Button variant="outline" :disabled="isRunning" @click="startRejecting">Reject</Button>
        <Button class="bg-approved hover:bg-approved/88" :disabled="isRunning" @click="approve(request)">
          <Spinner v-if="isRunning" /> Approve
        </Button>
      </DialogFooter>
    </TripDialogContent>
  </Dialog>
</template>
