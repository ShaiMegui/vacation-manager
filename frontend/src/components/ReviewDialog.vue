<script setup lang="ts">
import { type ComponentPublicInstance, computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { approveRequest, rejectRequest } from "@/api";
import type { VacationRequest } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/composables/useAction";
import { formatDays, formatRange } from "@/lib/dates";

/** The request under review. The dialog is open as long as there is one. */
const request = defineModel<VacationRequest>("request");
const emit = defineEmits<{ decided: [] }>();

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

async function decide(action: () => Promise<unknown>, message: string) {
  if (await run(action, message)) {
    request.value = undefined;
    emit("decided");
  }
}

function approve({ id, employeeName }: VacationRequest) {
  return decide(() => approveRequest(id), `${employeeName}'s vacation approved`);
}

function reject({ id, employeeName }: VacationRequest) {
  if (!comment.value.trim()) {
    commentError.value = "Explain why, so they know what to change.";
    return;
  }
  return decide(() => rejectRequest(id, comment.value.trim()), `${employeeName}'s vacation rejected`);
}
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogContent v-if="request" class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ isRejecting ? "Reject" : "Review" }} {{ request.employeeName }}'s request</DialogTitle>
        <DialogDescription>
          {{ formatRange(request.startDate, request.endDate) }}, {{ formatDays(request.workingDays) }}
        </DialogDescription>
      </DialogHeader>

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

      <DialogFooter v-if="isRejecting">
        <Button variant="outline" :disabled="isRunning" @click="isRejecting = false">Back</Button>
        <Button type="submit" form="reject-form" variant="destructive" :disabled="isRunning">
          <Spinner v-if="isRunning" /> Reject request
        </Button>
      </DialogFooter>
      <DialogFooter v-else>
        <Button variant="outline" :disabled="isRunning" @click="startRejecting">Reject</Button>
        <Button :disabled="isRunning" @click="approve(request)">
          <Spinner v-if="isRunning" /> Approve
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
