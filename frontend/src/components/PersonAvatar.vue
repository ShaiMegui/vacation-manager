<script setup lang="ts">
import { computed } from "vue";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const props = defineProps<{ name: string }>();

const initials = computed(() =>
  props.name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join(""),
);

/** The same person always gets the same colour, dark enough for white initials whatever its hue. */
const colour = computed(() => {
  const sum = [...props.name].reduce((total, letter) => (total * 131 + letter.charCodeAt(0)) % 9973, 0);
  return `oklch(0.5 0.12 ${sum % 360})`;
});
</script>

<template>
  <Avatar aria-hidden="true">
    <AvatarFallback class="text-xs font-semibold text-white" :style="{ backgroundColor: colour }">
      {{ initials }}
    </AvatarFallback>
  </Avatar>
</template>
