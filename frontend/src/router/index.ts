import { createRouter, createWebHistory } from "vue-router";
import type { Role } from "@/api/types";
import AppLayout from "@/layouts/AppLayout.vue";
import { store } from "@/store";
import LoginView from "@/views/LoginView.vue";

declare module "vue-router" {
  interface RouteMeta {
    title?: string;
    /** Reachable without being signed in. */
    isPublic?: boolean;
    /** Reserved to one role. The API enforces it too: this only spares a useless screen. */
    role?: Role;
  }
}

const home = () => ({ name: store.getters.isValidator ? "all-requests" : "my-vacations" });

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
  routes: [
    { path: "/login", name: "login", component: LoginView, meta: { title: "Sign in", isPublic: true } },
    {
      path: "/",
      component: AppLayout,
      children: [
        { path: "", redirect: home },
        {
          path: "my-vacations",
          name: "my-vacations",
          component: () => import("@/views/MyVacationsView.vue"),
          meta: { title: "My vacations" },
        },
        {
          path: "my-vacations/new",
          name: "new-request",
          component: () => import("@/views/RequestFormView.vue"),
          meta: { title: "Request vacation" },
        },
        {
          path: "calendar",
          name: "calendar",
          component: () => import("@/views/CalendarView.vue"),
          meta: { title: "Team calendar" },
        },
        {
          path: "notifications",
          name: "notifications",
          component: () => import("@/views/NotificationsView.vue"),
          meta: { title: "Notifications" },
        },
        {
          path: "requests",
          name: "all-requests",
          component: () => import("@/views/AllRequestsView.vue"),
          meta: { title: "All requests", role: "VALIDATOR" },
        },
        {
          path: "requests/:id",
          name: "request",
          component: () => import("@/views/RequestDetailView.vue"),
          props: true,
          meta: { title: "Vacation request" },
        },
        {
          path: "requests/:id/edit",
          name: "edit-request",
          component: () => import("@/views/RequestFormView.vue"),
          props: true,
          meta: { title: "Edit request" },
        },
        {
          path: ":path(.*)*",
          name: "not-found",
          component: () => import("@/views/NotFoundView.vue"),
          meta: { title: "Page not found" },
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  if (!store.state.isSessionLoaded) await store.dispatch("loadSession");
  const { user } = store.state;

  if (!user && !to.meta.isPublic) {
    return { name: "login", query: to.fullPath === "/" ? {} : { redirect: to.fullPath } };
  }
  if (user && to.name === "login") return home();
  if (to.meta.role && user?.role !== to.meta.role) return home();
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | Vacation manager` : "Vacation manager";
});
