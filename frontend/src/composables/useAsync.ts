import { ref, shallowRef } from "vue";
import { errorMessage } from "@/api/http";

/** Loads data for a view and exposes its three states: loading, error and data. */
export function useAsync<T>(load: () => Promise<T>) {
  const data = shallowRef<T>();
  const error = ref("");
  const isLoading = ref(true);
  let latestCall = 0;

  async function reload(): Promise<void> {
    // When calls overlap, only the last one counts: a slow answer must not replace a newer one.
    const call = ++latestCall;
    isLoading.value = true;
    error.value = "";
    try {
      const result = await load();
      if (call === latestCall) data.value = result;
    } catch (cause) {
      if (call === latestCall) error.value = errorMessage(cause);
    } finally {
      if (call === latestCall) isLoading.value = false;
    }
  }

  void reload();
  return { data, error, isLoading, reload };
}
