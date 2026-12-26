<script setup lang="ts">
import { TriangleAlert } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

defineProps<{ title: string; message: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <Empty role="alert" class="border py-14">
    <EmptyHeader>
      <EmptyMedia variant="icon"><TriangleAlert aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>{{ title }}</EmptyTitle>
      <EmptyDescription>{{ message }}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button variant="outline" @click="$emit('retry')">Try again</Button>
    </EmptyContent>
  </Empty>
</template>
