<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

defineOptions({ inheritAttrs: false })

const password = defineModel<string>({ default: '' })
const visible = ref(false)
</script>

<template>
  <span class="relative block">
    <input v-bind="$attrs" v-model="password" :type="visible ? 'text' : 'password'" class="bus-input pr-12">
    <button
      class="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 transition hover:text-orange-600"
      type="button"
      :aria-label="visible ? 'Hide password' : 'Show password'"
      :aria-pressed="visible"
      :title="visible ? 'Hide password' : 'Show password'"
      @mousedown.prevent
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" :size="19" aria-hidden="true" />
      <Eye v-else :size="19" aria-hidden="true" />
    </button>
  </span>
</template>
