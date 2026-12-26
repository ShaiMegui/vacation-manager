import type { RequestStatus } from "@/api/types";
import { useStore } from "@/store";

/** Whether to offer approve and reject. The API enforces the same rule. */
export function useCanReview() {
  const store = useStore();
  return (request: { status: RequestStatus; userId: string | null }): boolean =>
    store.getters.isValidator && request.status === "PENDING" && request.userId !== store.state.user?.id;
}
