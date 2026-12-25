import type { InjectionKey } from "vue";
import { createStore, type Store, useStore as useVuexStore } from "vuex";
import * as api from "@/api";
import type { User } from "@/api/types";

interface State {
  user: User | null;
  /** False until the first GET /me answers: only then do we know whether someone is signed in. */
  isSessionLoaded: boolean;
}

export const store = createStore<State>({
  strict: import.meta.env.DEV,
  state: { user: null, isSessionLoaded: false },
  getters: {
    isValidator: (state) => state.user?.role === "VALIDATOR",
  },
  mutations: {
    setUser(state, user: User | null) {
      state.user = user;
      state.isSessionLoaded = true;
    },
  },
  actions: {
    /** The token is out of reach of scripts, so asking the API is the only way to know. */
    async loadSession({ commit }) {
      commit("setUser", await api.getMe().catch(() => null));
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
