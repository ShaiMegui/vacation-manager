import { ref } from "vue";
import { toast } from "vue-sonner";
import { errorMessage } from "@/api/http";

/** Runs a change with its feedback: a busy flag while in flight, then a success or error toast. */
export function useAction() {
  const isRunning = ref(false);

  /** Resolves to true when the action succeeded. */
  async function run(action: () => Promise<unknown>, successMessage: string): Promise<boolean> {
    if (isRunning.value) return false;
    isRunning.value = true;
    try {
      await action();
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      isRunning.value = false;
    }
  }

  return { isRunning, run };
}
