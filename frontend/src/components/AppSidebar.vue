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

const isActive = (name: string) => route.path.startsWith(router.resolve({ name }).path);
/** The lit background slides from one page to the next. -1 when no link matches the page. */
const activeIndex = computed(() => links.value.findIndex(({ name }) => isActive(name)));

// On a phone the menu covers the page: close it once a page is chosen.
watch(() => route.fullPath, () => setOpenMobile(false));

async function signOut() {
  if (await run(() => store.dispatch("signOut"), "Signed out")) await router.push({ name: "login" });
}
</script>

<template>
  <Sidebar>
    <SidebarHeader class="px-4 pt-5 pb-3">
      <RouterLink to="/" class="flex items-center gap-2.5 rounded-md font-heading text-lg font-bold text-white outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring">
        <span class="flex size-9 items-center justify-center rounded-xl bg-sun text-sun-foreground">
          <CalendarCheck class="size-4.5" aria-hidden="true" />
        </span>
        Vacation manager
      </RouterLink>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <nav aria-label="Main">
            <SidebarMenu class="relative gap-1">
              <li
                v-if="activeIndex >= 0"
                class="absolute inset-x-0 top-0 h-11 rounded-xl bg-white/14 transition-[translate] duration-300 ease-out before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:bg-sun motion-reduce:transition-none"
                :style="{ translate: `0 ${activeIndex * 3}rem` }"
                aria-hidden="true"
              />
              <SidebarMenuItem v-for="link in links" :key="link.name">
                <SidebarMenuButton as-child :is-active="isActive(link.name)" class="h-11 gap-3 rounded-xl px-4 hover:bg-white/8 data-active:bg-transparent">
                  <RouterLink :to="{ name: link.name }">
                    <component :is="link.icon" aria-hidden="true" />
                    <span>{{ link.label }}</span>
                  </RouterLink>
                </SidebarMenuButton>
                <SidebarMenuBadge
                  v-if="link.badge"
                  class="top-1/2! right-2 -translate-y-1/2 rounded-full bg-sun px-1.5 font-semibold text-sun-foreground!"
                >
                  {{ link.badge }}<span class="sr-only"> unread</span>
                </SidebarMenuBadge>
              </SidebarMenuItem>
            </SidebarMenu>
          </nav>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter v-if="user" class="border-t border-sidebar-border p-2">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton size="lg" class="rounded-xl">
            <PersonAvatar :name="fullName" />
            <span class="grid min-w-0 flex-1 text-left leading-tight">
              <span class="truncate font-medium text-white">{{ fullName }}</span>
              <span class="truncate text-xs">
                {{ user.role === "VALIDATOR" ? "Validator" : "Requester" }}
              </span>
            </span>
            <ChevronsUpDown class="ml-auto" aria-hidden="true" />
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
