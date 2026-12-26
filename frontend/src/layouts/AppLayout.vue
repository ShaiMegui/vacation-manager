<script setup lang="ts">
import { Bell } from "@lucide/vue";
import { useWindowFocus } from "@vueuse/core";
import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import AppSidebar from "@/components/AppSidebar.vue";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useStore } from "@/store";

const route = useRoute();
const store = useStore();

const unreadCount = computed(() => store.state.unreadCount);
const isFocused = useWindowFocus();
// shortcut: refreshed on each page and on return to the tab; use a push channel if it must be live.
watch(
  [() => route.fullPath, isFocused],
  () => {
    if (isFocused.value) void store.dispatch("loadUnreadCount");
  },
  { immediate: true },
);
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
      <header class="sticky top-0 z-20 flex h-14 items-center gap-2 bg-sidebar px-3 text-white md:hidden">
        <SidebarTrigger class="size-10 hover:bg-white/10 hover:text-white" />
        <span class="font-heading text-lg font-bold">Vacation manager</span>
        <Button variant="ghost" size="icon" as-child class="relative ml-auto size-10 hover:bg-white/10 hover:text-white">
          <RouterLink
            :to="{ name: 'notifications' }"
            :aria-label="unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'"
          >
            <Bell aria-hidden="true" />
            <span v-if="unreadCount" class="absolute top-2 right-2 size-2.5 rounded-full bg-sun ring-2 ring-sidebar" />
          </RouterLink>
        </Button>
      </header>
      <div class="mx-auto w-full max-w-6xl px-4 py-5 md:px-8 md:py-8">
        <RouterView />
      </div>
    </SidebarInset>
  </SidebarProvider>
</template>
