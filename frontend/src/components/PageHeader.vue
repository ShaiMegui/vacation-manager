<script setup lang="ts">
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <header class="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4 md:mb-8">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight">{{ title }}</h1>
      <p v-if="description" class="mt-1 text-muted-foreground">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
      <slot />
    </div>
  </header>
</template>
