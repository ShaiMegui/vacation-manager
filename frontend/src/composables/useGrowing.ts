import { TransitionPresets, usePreferredReducedMotion, useTransition } from "@vueuse/core";
import { computed, onMounted, ref, watch } from "vue";

/** A number that climbs from 0 when it appears, then glides to each new value. */
export function useGrowing(value: () => number) {
  const target = ref(0);
  onMounted(() => watch(value, (next) => (target.value = next), { immediate: true }));

  const motion = usePreferredReducedMotion();
  return useTransition(target, {
    duration: 1100,
    transition: TransitionPresets.easeOutCubic,
    disabled: computed(() => motion.value === "reduce"),
  });
}
