<script setup lang="ts">
import { SearchX } from "@lucide/vue";
import { computed, ref, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getAllRequests, getUsers } from "@/api";
import type { RequestStatus, VacationRequest } from "@/api/types";
import LoadError from "@/components/LoadError.vue";
import PersonAvatar from "@/components/PersonAvatar.vue";
import ReviewDialog from "@/components/ReviewDialog.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import StatusFilter from "@/components/StatusFilter.vue";
import TeamOverview from "@/components/TeamOverview.vue";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAsync } from "@/composables/useAsync";
import { useCanReview } from "@/composables/useCanReview";
import { formatDays, formatRange } from "@/lib/dates";
import { STATUS_KEYS } from "@/lib/statuses";

const PAGE_SIZE = 8;
const EVERYONE = "everyone";

const route = useRoute();
const router = useRouter();

// The filters live in the address, so Back, refresh and a shared link all keep them.
const filters = computed(() => ({
  status: STATUS_KEYS.find((key) => key === route.query.status),
  userId: typeof route.query.user === "string" ? route.query.user : undefined,
  page: Math.max(1, Number.parseInt(String(route.query.page), 10) || 1),
}));
const isFiltered = computed(() => Boolean(filters.value.status || filters.value.userId));

function setFilters(changes: { status?: RequestStatus; userId?: string; page?: number }) {
  // Any other change goes back to the first page.
  const { status, userId, page } = { ...filters.value, page: 1, ...changes };
  return router.push({ query: { status, user: userId, page: page > 1 ? page : undefined } });
}

const status = computed({ get: () => filters.value.status, set: (value) => setFilters({ status: value }) });
const person = computed({
  get: () => filters.value.userId ?? EVERYONE,
  set: (value) => setFilters({ userId: value === EVERYONE ? undefined : value }),
});

const { data: users } = useAsync(getUsers);
const { data, error, isLoading, reload } = useAsync(() => getAllRequests({ ...filters.value, pageSize: PAGE_SIZE }));
watch(filters, (next, previous) => {
  if (JSON.stringify(next) !== JSON.stringify(previous)) void reload();
});

const firstShown = computed(() => (data.value ? (data.value.page - 1) * PAGE_SIZE + 1 : 0));
const lastShown = computed(() => (data.value ? firstShown.value + data.value.items.length - 1 : 0));

const canReview = useCanReview();
const reviewed = ref<VacationRequest>();

const overview = useTemplateRef("overview");
function reloadAll() {
  void reload();
  void overview.value?.reload();
}
</script>

<template>
  <TeamOverview ref="overview" @show-pending="setFilters({ status: 'PENDING', userId: undefined })" />

  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <StatusFilter v-model="status" />
    <Select v-model="person">
      <SelectTrigger aria-label="Filter by person" class="h-10! w-full border-transparent bg-card shadow-panel sm:w-52"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem :value="EVERYONE">Everyone</SelectItem>
        <SelectItem v-for="user in users" :key="user.id" :value="user.id">{{ user.name }}</SelectItem>
      </SelectContent>
    </Select>
  </div>

  <div v-if="isLoading && !data" role="status" aria-label="Loading requests" class="grid gap-3">
    <Skeleton v-for="row in PAGE_SIZE" :key="row" class="h-14 rounded-xl" />
  </div>

  <LoadError v-else-if="error" title="The requests could not be loaded" :message="error" @retry="reloadAll" />

  <Empty v-else-if="data?.items.length === 0" class="panel py-16">
    <EmptyHeader>
      <EmptyMedia variant="icon"><SearchX aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>{{ isFiltered ? "No request matches" : "No request yet" }}</EmptyTitle>
      <EmptyDescription>
        {{ isFiltered ? "Try another status or another person." : "Requests from the team will show up here." }}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent v-if="isFiltered">
      <Button variant="outline" @click="setFilters({ status: undefined, userId: undefined })">Clear filters</Button>
    </EmptyContent>
  </Empty>

  <div v-else-if="data" :aria-busy="isLoading" class="transition-opacity" :class="{ 'opacity-60': isLoading }">
    <div class="panel overflow-hidden max-md:hidden">
      <Table>
        <TableHeader>
          <TableRow class="bg-muted/50 hover:bg-muted/50">
            <TableHead class="pl-5">Employee</TableHead>
            <TableHead>Dates</TableHead>
            <TableHead>Duration</TableHead>
            <TableHead>Status</TableHead>
            <TableHead class="pr-5"><span class="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="request in data.items" :key="request.id" class="h-16 hover:bg-accent/50">
            <TableCell class="pl-5">
              <span class="flex items-center gap-3 font-medium">
                <PersonAvatar :name="request.employeeName" /> {{ request.employeeName }}
              </span>
            </TableCell>
            <TableCell class="tabular-nums">{{ formatRange(request.startDate, request.endDate) }}</TableCell>
            <TableCell class="text-muted-foreground tabular-nums">{{ formatDays(request.workingDays) }}</TableCell>
            <TableCell><StatusBadge :status="request.status" /></TableCell>
            <TableCell class="pr-5 text-right">
              <Button v-if="canReview(request)" size="sm" @click="reviewed = request">
                Review<span class="sr-only"> {{ request.employeeName }}'s request</span>
              </Button>
              <Button v-else size="sm" variant="ghost" as-child>
                <RouterLink :to="{ name: 'request', params: { id: request.id } }">
                  View<span class="sr-only"> {{ request.employeeName }}'s request</span>
                </RouterLink>
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <ul class="grid gap-3 md:hidden">
      <li v-for="request in data.items" :key="request.id" class="panel grid gap-3 p-4">
        <div class="flex items-center justify-between gap-3">
          <span class="flex min-w-0 items-center gap-3 font-medium">
            <PersonAvatar :name="request.employeeName" /> <span class="truncate">{{ request.employeeName }}</span>
          </span>
          <StatusBadge :status="request.status" />
        </div>
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm">
            {{ formatRange(request.startDate, request.endDate) }}
            <span class="block text-muted-foreground">{{ formatDays(request.workingDays) }}</span>
          </p>
          <Button v-if="canReview(request)" class="h-10" @click="reviewed = request">Review</Button>
          <Button v-else variant="outline" class="h-10" as-child>
            <RouterLink :to="{ name: 'request', params: { id: request.id } }">View</RouterLink>
          </Button>
        </div>
      </li>
    </ul>

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-muted-foreground tabular-nums">{{ firstShown }}–{{ lastShown }} of {{ data.total }} requests</p>
      <Pagination
        v-if="data.total > PAGE_SIZE"
        v-slot="{ page }"
        :page="filters.page"
        :items-per-page="PAGE_SIZE"
        :total="data.total"
        class="mx-0 w-auto"
        @update:page="(page: number) => setFilters({ page })"
      >
        <PaginationContent v-slot="{ items }">
          <PaginationPrevious />
          <template v-for="(item, index) in items" :key="index">
            <PaginationItem v-if="item.type === 'page'" :value="item.value" :is-active="item.value === page">
              {{ item.value }}
            </PaginationItem>
            <PaginationEllipsis v-else :index="index" />
          </template>
          <PaginationNext />
        </PaginationContent>
      </Pagination>
    </div>
  </div>

  <ReviewDialog v-model:request="reviewed" @changed="reloadAll" />
</template>
