<template>
  <span class="sun block size-14 rounded-full" />
</template>

<style scoped>
.sun {
  background: radial-gradient(circle at 40% 35%, #fff, var(--sky-sun) 62%);
  box-shadow:
    0 0 48px 18px color-mix(in srgb, var(--sky-sun) 60%, transparent),
    0 0 130px 70px color-mix(in srgb, var(--sky-horizon) 38%, transparent);
}
</style>
