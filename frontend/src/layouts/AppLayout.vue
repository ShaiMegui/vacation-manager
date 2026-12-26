<script setup lang="ts">
import AppSidebar from "@/components/AppSidebar.vue";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
</script>

<template>
  <SidebarProvider>
    <a
      href="#content"
      class="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to content
    </a>
    <AppSidebar />
    <SidebarInset id="content" tabindex="-1" class="min-w-0 outline-none">
      <header class="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background px-3 md:hidden">
        <SidebarTrigger class="size-10" />
        <span class="font-semibold">Vacation manager</span>
      </header>
      <div class="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">
        <RouterView />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
