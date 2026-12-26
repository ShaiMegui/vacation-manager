<script setup lang="ts">
import { CalendarCheck, CircleAlert, Eye, EyeOff } from "@lucide/vue";
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { errorMessage } from "@/api/http";
import LoginPreview from "@/components/LoginPreview.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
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
  <main class="grid min-h-svh lg:grid-cols-2">
    <div class="flex flex-col px-6 py-8 sm:px-10">
      <p class="flex items-center gap-2.5 font-semibold">
        <span class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CalendarCheck class="size-4.5" aria-hidden="true" />
        </span>
        Vacation manager
      </p>

      <form class="m-auto grid w-full max-w-sm gap-5 py-12" @submit.prevent="signIn">
        <div class="mb-2">
          <h1 class="text-3xl font-semibold tracking-tight">Sign in</h1>
          <p class="mt-2 text-muted-foreground">Request time off and see who is away.</p>
        </div>

        <Alert v-if="error" variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <div class="grid gap-2">
          <Label for="email">Email</Label>
          <Input id="email" v-model="email" type="email" autocomplete="username" required autofocus />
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
              class="pr-11"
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

        <Button type="submit" size="lg" :disabled="isSigningIn">
          <Spinner v-if="isSigningIn" />
          Sign in
        </Button>
      </form>
    </div>

    <div class="hidden items-center justify-center border-l bg-muted p-12 lg:flex">
      <LoginPreview />
    </div>
  </main>
</template>
