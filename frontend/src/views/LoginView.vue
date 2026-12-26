<script setup lang="ts">
import { CalendarCheck, CircleAlert, Eye, EyeOff } from "@lucide/vue";
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { errorMessage } from "@/api/http";
import SeaScene from "@/components/SeaScene.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { SUNSET } from "@/lib/skies";
import { useStore } from "@/store";

const route = useRoute();
const router = useRouter();
const store = useStore();

const email = ref("");
const password = ref("");
const isPasswordVisible = ref(false);
const isSigningIn = ref(false);
const error = ref("");

async function signIn() {
  isSigningIn.value = true;
  error.value = "";
  try {
    await store.dispatch("signIn", { email: email.value, password: password.value });
    // The router only opens its own paths, so this cannot lead to another site.
    await router.push(typeof route.query.redirect === "string" ? route.query.redirect : "/");
  } catch (cause) {
    error.value = errorMessage(cause);
  } finally {
    isSigningIn.value = false;
  }
}
</script>

<template>
  <main class="relative isolate grid min-h-svh content-between gap-10 [--sea:27.5rem] lg:[--sea:24svh] lg:grid-cols-[1fr_30rem] lg:content-stretch">
    <SeaScene :sky="SUNSET" :sun="{ x: 44, y: 21 }" class="-z-10" />

    <div class="px-6 pt-8 text-white sm:px-10 lg:px-16 lg:pt-14">
      <p class="flex items-center gap-2.5 font-heading text-lg font-bold">
        <span class="flex size-9 items-center justify-center rounded-xl bg-sun text-sun-foreground">
          <CalendarCheck class="size-5" aria-hidden="true" />
        </span>
        Vacation manager
      </p>
      <h1 class="mt-10 max-w-2xl text-4xl leading-[1.02] font-bold tracking-tight text-balance sm:text-6xl lg:mt-[9svh] lg:text-7xl">
        Your next vacation starts here
      </h1>
      <p class="mt-5 max-w-md text-lg text-white/90 max-lg:hidden">Request time off, and see who is away.</p>
    </div>

    <div class="flex items-end lg:items-stretch lg:p-5">
      <form
        class="grid w-full content-center gap-5 rounded-t-3xl bg-card px-6 pt-8 pb-10 shadow-lifted sm:px-10 lg:rounded-3xl lg:px-12"
        @submit.prevent="signIn"
      >
        <div class="mb-2">
          <h2 class="text-3xl font-bold tracking-tight">Sign in</h2>
          <p class="mt-1.5 text-muted-foreground">Use your work email.</p>
        </div>

        <Alert v-if="error" variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <div class="grid gap-2">
          <Label for="email">Email</Label>
          <Input id="email" v-model="email" class="h-12 md:h-12" type="email" autocomplete="username" required autofocus />
        </div>

        <div class="grid gap-2">
          <Label for="password">Password</Label>
          <div class="relative">
            <Input
              id="password"
              v-model="password"
              :type="isPasswordVisible ? 'text' : 'password'"
              autocomplete="current-password"
              required
              class="h-12 pr-11 md:h-12"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              class="absolute inset-y-0 right-0 h-full text-muted-foreground"
              :aria-label="isPasswordVisible ? 'Hide password' : 'Show password'"
              @click="isPasswordVisible = !isPasswordVisible"
            >
              <component :is="isPasswordVisible ? EyeOff : Eye" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <Button type="submit" size="lg" class="mt-1 h-12 text-base" :disabled="isSigningIn">
          <Spinner v-if="isSigningIn" />
          Sign in
        </Button>
      </form>
    </div>
  </main>
</template>
