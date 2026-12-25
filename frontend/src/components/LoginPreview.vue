<script setup lang="ts">
/** Decorative: a small team calendar, in the colours used inside the app. */
const weeks = [
  { days: ["3", "4", "5", "6", "7", "8", "9"], bars: [{ name: "Maya", from: 1, span: 3, approved: true }] },
  {
    days: ["10", "11", "12", "13", "14", "15", "16"],
    bars: [
      { name: "Daniel", from: 2, span: 4, approved: true },
      { name: "Noa", from: 4, span: 2, approved: false },
    ],
  },
  { days: ["17", "18", "19", "20", "21", "22", "23"], bars: [{ name: "Tamar", from: 1, span: 5, approved: true }] },
  { days: ["24", "25", "26", "27", "28", "29", "30"], bars: [{ name: "Yossi", from: 3, span: 3, approved: false }] },
];
</script>

<template>
  <div aria-hidden="true" class="w-full max-w-lg rounded-2xl border bg-background p-6 shadow-xl shadow-black/5 select-none">
    <p class="mb-5 font-semibold">January 2027</p>
    <div class="grid grid-cols-7 pb-2 text-xs text-muted-foreground">
      <span v-for="day in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="day" class="px-2">{{ day }}</span>
    </div>
    <div v-for="week in weeks" :key="week.days[0]" class="border-t pt-2 pb-3">
      <div class="grid grid-cols-7 text-xs">
        <span v-for="(day, index) in week.days" :key="day" class="px-2" :class="{ 'text-muted-foreground/60': index > 4 }">
          {{ day }}
        </span>
      </div>
      <div class="mt-2 grid h-13 grid-cols-7 content-start gap-y-1">
        <span
          v-for="bar in week.bars"
          :key="bar.name"
          class="mx-0.5 truncate rounded-md border px-2 py-0.5 text-xs font-medium"
          :class="
            bar.approved
              ? 'border-transparent bg-approved-soft text-approved'
              : 'border-dashed border-pending/50 bg-pending-soft text-pending'
          "
          :style="{ gridColumn: `${bar.from} / span ${bar.span}` }"
        >
          {{ bar.name }}
        </span>
      </div>
    </div>
  </div>
</template>
