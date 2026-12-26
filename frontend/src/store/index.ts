import type { InjectionKey } from "vue";
import { createStore, type Store, useStore as useVuexStore } from "vuex";
import * as api from "@/api";
import type { User } from "@/api/types";

interface State {
  user: User | null;
  /** False until the first GET /me answers: only then do we know whether someone is signed in. */
  isSessionLoaded: boolean;
  /** Unread notifications, shown in the navigation. */
  unreadCount: number;
}

export const store = createStore<State>({
  strict: import.meta.env.DEV,
  state: { user: null, isSessionLoaded: false, unreadCount: 0 },
  getters: {
    isValidator: (state) => state.user?.role === "VALIDATOR",
  },
  mutations: {
    setUser(state, user: User | null) {
      state.user = user;
      state.isSessionLoaded = true;
      state.unreadCount = 0;
    },
    setUnreadCount(state, count: number) {
      state.unreadCount = count;
    },
  },
  actions: {
    /** The token is out of reach of scripts, so asking the API is the only way to know. */
    async loadSession({ commit }) {
      commit("setUser", await api.getMe().catch(() => null));
    },
    /** The badge is a hint: when it cannot be refreshed, it keeps its last value. */
    async loadUnreadCount({ commit }) {
      const notifications = await api.getNotifications().catch(() => undefined);
      if (notifications) commit("setUnreadCount", notifications.unreadCount);
    },
    async signIn({ commit }, { email, password }: { email: string; password: string }) {
      commit("setUser", await api.signIn(email, password));
    },
    async signOut({ commit }) {
      await api.signOut();
      commit("setUser", null);
    },
  },
});

export const storeKey: InjectionKey<Store<State>> = Symbol("store");
export const useStore = () => useVuexStore(storeKey);
