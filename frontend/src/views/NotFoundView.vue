<script setup lang="ts">
import { Compass } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
</script>

<template>
  <Empty class="py-24">
    <EmptyHeader>
      <EmptyMedia variant="icon"><Compass aria-hidden="true" /></EmptyMedia>
      <EmptyTitle>Page not found</EmptyTitle>
      <EmptyDescription>This address does not lead anywhere. It may have changed.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button as-child><RouterLink to="/">Back to my requests</RouterLink></Button>
    </EmptyContent>
  </Empty>
</template>
