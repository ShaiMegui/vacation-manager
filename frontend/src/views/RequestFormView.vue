<script setup lang="ts">
import { CircleAlert, TriangleAlert } from "@lucide/vue";
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { createRequest, getCalendar, getPlannedBalance, getRequest, updateRequest } from "@/api";
import { errorMessage } from "@/api/http";
import type { IsoDate, PlannedBalance } from "@/api/types";
import DateRangePicker from "@/components/DateRangePicker.vue";
import LoadError from "@/components/LoadError.vue";
import PageHeader from "@/components/PageHeader.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useAsync } from "@/composables/useAsync";
import { addDays, formatDate, formatDays } from "@/lib/dates";
import { useStore } from "@/store";

/** With an id, edits that request. Without one, creates a new one. */
const props = defineProps<{ id?: string }>();
const router = useRouter();
const store = useStore();

const startDate = ref<IsoDate>();
const endDate = ref<IsoDate>();
const reason = ref("");

const { data, error, isLoading, reload } = useAsync(async () => {
  // Yesterday, so that the company's current day is in the range in every time zone.
  const from = addDays(new Date().toISOString().slice(0, 10), -1);
  const [calendar, request] = await Promise.all([
    getCalendar(from, addDays(from, 365)),
    props.id ? getRequest(props.id) : undefined,
  ]);
  if (request) {
    startDate.value = request.startDate;
    endDate.value = request.endDate;
    reason.value = request.reason ?? "";
  }
  return { calendar, request };
});

const taken = computed(() =>
  (data.value?.calendar.vacations ?? []).filter(
    (vacation) => vacation.userId === store.state.user?.id && vacation.id !== props.id,
  ),
);
const isEditable = computed(
  () => !data.value?.request || (data.value.request.status === "PENDING" && data.value.request.userId === store.state.user?.id),
);

const isSaving = ref(false);
const saveError = ref("");

// The API counts the days: it knows the weekend, the holidays and the balance.
const planned = ref<PlannedBalance>();
watch([startDate, endDate], async ([start, end]) => {
  saveError.value = "";
  planned.value = undefined;
  if (!start || !end) return;
  const result = await getPlannedBalance(start, end, props.id).catch(() => undefined);
  if (start === startDate.value && end === endDate.value) planned.value = result;
});
const isAllDaysOff = computed(() => planned.value?.requestedDays === 0);
const isOverlapping = computed(() => {
  const [start, end] = [startDate.value, endDate.value];
  return Boolean(start && end && taken.value.some((other) => other.startDate <= end && start <= other.endDate));
});

async function save() {
  if (!startDate.value || !endDate.value) {
    saveError.value = "Choose the first and the last day of your vacation.";
    return;
  }
  isSaving.value = true;
  saveError.value = "";
  const input = { startDate: startDate.value, endDate: endDate.value, reason: reason.value.trim() || null };
  try {
    if (props.id) {
      await updateRequest(props.id, input);
      toast.success("Changes saved");
      await router.push({ name: "request", params: { id: props.id } });
    } else {
      await createRequest(input);
      toast.success("Vacation requested. You will be told once it is reviewed.");
      await router.push({ name: "my-vacations" });
    }
  } catch (cause) {
    saveError.value = errorMessage(cause);
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <PageHeader
    :title="id ? 'Edit request' : 'Request vacation'"
    description="Weekends and public holidays are not taken from your balance."
  />

  <div v-if="isLoading" role="status" aria-label="Loading the calendar" class="grid gap-6 xl:grid-cols-[1fr_20rem]">
    <Skeleton class="h-105 rounded-xl" />
    <Skeleton class="h-105 rounded-xl" />
  </div>

  <LoadError v-else-if="error" title="The form could not be loaded" :message="error" @retry="reload" />

  <Alert v-else-if="!isEditable">
    <CircleAlert aria-hidden="true" />
    <AlertDescription>Only pending requests can be edited, by the person who made them.</AlertDescription>
  </Alert>

  <form v-else-if="data" class="grid items-start gap-6 xl:grid-cols-[1fr_20rem]" @submit.prevent="save">
    <DateRangePicker
      v-model:start-date="startDate"
      v-model:end-date="endDate"
      :calendar="data.calendar"
      :taken="taken"
      class="rounded-xl border p-4 md:p-6"
    />

    <div class="grid gap-5 rounded-xl border p-4 md:p-6">
      <dl class="grid gap-4" aria-live="polite">
        <div>
          <dt class="text-sm text-muted-foreground">First day</dt>
          <dd class="mt-0.5 font-medium" :class="{ 'font-normal text-muted-foreground': !startDate }">
            {{ startDate ? formatDate(startDate) : "Not chosen yet" }}
          </dd>
        </div>
        <div>
          <dt class="text-sm text-muted-foreground">Last day</dt>
          <dd class="mt-0.5 font-medium" :class="{ 'font-normal text-muted-foreground': !endDate }">
            {{ endDate ? formatDate(endDate) : "Not chosen yet" }}
          </dd>
        </div>
        <div v-if="planned" class="flex items-baseline justify-between gap-4 border-t pt-4">
          <dt class="font-medium">{{ formatDays(planned.requestedDays) }}</dt>
          <dd class="text-sm text-muted-foreground">{{ planned.remaining }} left in {{ planned.year }}</dd>
        </div>
      </dl>

      <Alert v-if="isOverlapping" variant="destructive" role="alert">
        <CircleAlert aria-hidden="true" />
        <AlertDescription>You already have a request on some of these days. Choose other dates.</AlertDescription>
      </Alert>
      <Alert v-else-if="isAllDaysOff">
        <CircleAlert aria-hidden="true" />
        <AlertDescription>These dates are already days off, there is nothing to request.</AlertDescription>
      </Alert>
      <Alert v-else-if="planned?.exceedsAllowance" class="border-pending/30 bg-pending-soft text-pending">
        <TriangleAlert aria-hidden="true" />
        <AlertDescription class="text-pending">
          This goes over your yearly allowance, counting your pending requests. You can still send it.
        </AlertDescription>
      </Alert>

      <div class="grid gap-2">
        <Label for="reason">Reason <span class="font-normal text-muted-foreground">(optional)</span></Label>
        <Textarea id="reason" v-model="reason" rows="3" maxlength="1000" aria-describedby="reason-help" />
        <p id="reason-help" class="text-sm text-muted-foreground">Only you and the validators can read it.</p>
      </div>

      <Alert v-if="saveError" variant="destructive" role="alert">
        <CircleAlert aria-hidden="true" />
        <AlertDescription>{{ saveError }}</AlertDescription>
      </Alert>

      <div class="grid gap-2">
        <Button type="submit" size="lg" :disabled="isSaving || isAllDaysOff || isOverlapping">
          <Spinner v-if="isSaving" />
          {{ id ? "Save changes" : "Request vacation" }}
        </Button>
        <Button variant="ghost" as-child>
          <RouterLink :to="id ? { name: 'request', params: { id } } : { name: 'my-vacations' }">
            {{ id ? "Discard changes" : "Back to my vacations" }}
          </RouterLink>
        </Button>
      </div>
    </div>
  </form>
</template>