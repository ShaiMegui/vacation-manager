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
</script>

<template>
  <Avatar aria-hidden="true">
    <AvatarFallback class="text-xs font-medium text-foreground">{{ initials }}</AvatarFallback>
  </Avatar>
</template>
