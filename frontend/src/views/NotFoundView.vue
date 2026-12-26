<script setup lang="ts">
import SeaScene from "@/components/SeaScene.vue";
import { Button } from "@/components/ui/button";
import { SUNSET } from "@/lib/skies";
</script>

<template>
  <section class="relative isolate flex min-h-[70svh] flex-col items-center overflow-hidden rounded-3xl px-6 pt-16 text-center text-white shadow-lifted [--sea:9rem]">
    <SeaScene :sky="SUNSET" :sun="{ x: 50, y: 12 }" class="-z-10 [&_.birds]:hidden" />
    <h1 class="text-4xl font-bold tracking-tight md:text-6xl">Page not found</h1>
    <p class="mt-3 text-white/90">This address does not lead anywhere. It may have changed.</p>
    <Button as-child size="lg" class="mt-6 bg-sun font-semibold text-sun-foreground hover:bg-white!">
      <RouterLink to="/">Go to the home page</RouterLink>
    </Button>
  </section>
</template>
