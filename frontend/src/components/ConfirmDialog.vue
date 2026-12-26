<script setup lang="ts">
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

defineProps<{ title: string; description: string; confirmLabel: string; dismissLabel: string; isBusy?: boolean }>();
defineEmits<{ confirm: [] }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogTrigger as-child><slot /></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ title }}</AlertDialogTitle>
        <AlertDialogDescription>{{ description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" :disabled="isBusy" @click="open = false">{{ dismissLabel }}</Button>
        <!-- Not an AlertDialogAction: it would close before the server answers. -->
        <Button variant="destructive" :disabled="isBusy" @click="$emit('confirm')">
          <Spinner v-if="isBusy" />
          {{ confirmLabel }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
