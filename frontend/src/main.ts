import { isAxiosError } from "axios";
import { createApp } from "vue";
import { http } from "@/api/http";
import App from "./App.vue";
import { router } from "./router";
import { store, storeKey } from "./store";
import "./style.css";

// The session ended while someone was working: sign in again, then come back to the same page.
http.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error) && error.response?.status === 401 && store.state.user) {
    store.commit("setUser", null);
    void router.push({ name: "login", query: { redirect: router.currentRoute.value.fullPath } });
  }
  return Promise.reject(error);
});

createApp(App).use(store, storeKey).use(router).mount("#app");
