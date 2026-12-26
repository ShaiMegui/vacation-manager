<script setup lang="ts">
import { Bell, CalendarCheck, CalendarDays, ChevronsUpDown, Inbox, LogOut, Palmtree } from "@lucide/vue";
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAction } from "@/composables/useAction";
import { useStore } from "@/store";
import PersonAvatar from "./PersonAvatar.vue";

const route = useRoute();
const router = useRouter();
const store = useStore();
const { setOpenMobile } = useSidebar();
const { run } = useAction();

const user = computed(() => store.state.user);
const fullName = computed(() => (user.value ? `${user.value.firstName} ${user.value.lastName}` : ""));

const links = computed(() => [
  ...(store.getters.isValidator ? [{ name: "all-requests", label: "All requests", icon: Inbox, badge: 0 }] : []),
  { name: "my-vacations", label: "My vacations", icon: Palmtree, badge: 0 },
  { name: "calendar", label: "Team calendar", icon: CalendarDays, badge: 0 },
  { name: "notifications", label: "Notifications", icon: Bell, badge: store.state.unreadCount },
]);

// On a phone the menu covers the page: close it once a page is chosen.
watch(() => route.fullPath, () => setOpenMobile(false));

async function signOut() {
  if (await run(() => store.dispatch("signOut"), "Signed out")) await router.push({ name: "login" });
}
</script>

<template>
  <Sidebar>
    <SidebarHeader class="px-4 pt-5 pb-3">
      <RouterLink to="/" class="flex items-center gap-2.5 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CalendarCheck class="size-4.5" aria-hidden="true" />
        </span>
        Vacation manager
      </RouterLink>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <nav aria-label="Main">
            <SidebarMenu>
              <SidebarMenuItem v-for="link in links" :key="link.name">
                <SidebarMenuButton as-child :is-active="route.path.startsWith(router.resolve({ name: link.name }).path)" class="h-10 md:h-9">
                  <RouterLink :to="{ name: link.name }">
                    <component :is="link.icon" aria-hidden="true" />
                    <span>{{ link.label }}</span>
                  </RouterLink>
                </SidebarMenuButton>
                <SidebarMenuBadge
                  v-if="link.badge"
                  class="top-1/2! right-2 -translate-y-1/2 rounded-full bg-primary px-1.5 text-primary-foreground!"
                >
                  {{ link.badge }}<span class="sr-only"> unread</span>
                </SidebarMenuBadge>
              </SidebarMenuItem>
            </SidebarMenu>
          </nav>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter v-if="user" class="border-t p-2">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton size="lg">
            <PersonAvatar :name="fullName" />
            <span class="grid min-w-0 flex-1 text-left leading-tight">
              <span class="truncate font-medium">{{ fullName }}</span>
              <span class="truncate text-xs text-muted-foreground">
                {{ user.role === "VALIDATOR" ? "Validator" : "Requester" }}
              </span>
            </span>
            <ChevronsUpDown class="ml-auto text-muted-foreground" aria-hidden="true" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" class="w-(--reka-dropdown-menu-trigger-width)">
          <DropdownMenuItem @select="signOut">
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarFooter>
  </Sidebar>
</template>
