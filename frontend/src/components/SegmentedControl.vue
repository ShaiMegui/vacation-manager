<script setup lang="ts" generic="T extends string | number | undefined">
import { useResizeObserver } from "@vueuse/core";
import { nextTick, reactive, useTemplateRef, watch } from "vue";

/** A few choices side by side. The thumb slides under the chosen one. */
defineProps<{ options: { value: T; label: string; count?: number }[]; label: string }>();
const model = defineModel<T>({ required: true });

const track = useTemplateRef("track");
const thumb = reactive({ left: 0, width: 0 });

async function moveThumb() {
  await nextTick();
  const chosen = track.value?.querySelector<HTMLElement>("[aria-pressed=true]");
  if (!chosen) return;
  thumb.left = chosen.offsetLeft;
  thumb.width = chosen.offsetWidth;
  chosen.scrollIntoView({ block: "nearest", inline: "nearest" });
}
watch(model, moveThumb);
useResizeObserver(track, moveThumb);
</script>

<template>
  <div class="max-w-full overflow-x-auto rounded-xl bg-card p-1 shadow-panel [scrollbar-width:none]">
    <div ref="track" role="group" :aria-label="label" class="relative flex w-max min-w-full">
      <span
        class="absolute inset-y-0 left-0 rounded-lg bg-primary transition-[translate,width] duration-300 ease-out motion-reduce:transition-none"
        :style="{ translate: `${thumb.left}px`, width: `${thumb.width}px` }"
        aria-hidden="true"
      />
      <button
        v-for="option in options"
        :key="String(option.value)"
        type="button"
        :aria-pressed="model === option.value"
        class="relative h-10 flex-1 shrink-0 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 aria-pressed:text-primary-foreground md:h-8"
        @click="model = option.value"
      >
        {{ option.label }}
        <span v-if="option.count !== undefined" class="ml-1 tabular-nums opacity-70">{{ option.count }}</span>
      </button>
    </div>
  </div>
</template>
