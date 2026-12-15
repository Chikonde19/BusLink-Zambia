<script setup lang="ts">
import { Bus } from 'lucide-vue-next'

const form = reactive({ firstName: '', lastName: '', contact: '', password: '', confirmPassword: '', remember: true })
const error = ref('')
const loading = ref(false)

async function register() {
  error.value = ''
  if (form.password !== form.confirmPassword) {
    error.value = 'Passwords do not match.'
    return
  }
  loading.value = true
  try {
    await $fetch('/api/auth/register', { method: 'POST', body: { firstName: form.firstName, lastName: form.lastName, identifier: form.contact, password: form.password, rememberMe: form.remember } })
    await navigateTo('/dashboard')
  } catch (cause: any) {
    error.value = cause?.data?.statusMessage || 'Unable to create your account. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="bus-background flex min-h-screen items-center justify-center px-5 py-10">
    <form class="bus-card w-full max-w-xl p-6 sm:p-9" @submit.prevent="register">
      <NuxtLink to="/" class="mb-6 inline-flex items-center gap-2 font-black text-orange-600"><Bus /> BusLink Zambia</NuxtLink>
      <h1 class="text-3xl font-black text-gray-900">Create your account</h1><p class="mb-6 mt-2 text-gray-500">Sign up as a passenger to manage your trips.</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="text-sm font-bold text-gray-700">First name<input v-model.trim="form.firstName" class="bus-input mt-2" autocomplete="given-name" required></label>
        <label class="text-sm font-bold text-gray-700">Last name<input v-model.trim="form.lastName" class="bus-input mt-2" autocomplete="family-name" required></label>
      </div>
      <label class="mt-4 block text-sm font-bold text-gray-700">Email or phone number<input v-model.trim="form.contact" class="bus-input mt-2" placeholder="Email or +260 97 000 0000" required></label>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <label class="text-sm font-bold text-gray-700">Password<PasswordInput v-model="form.password" class="bus-input mt-2" minlength="10" autocomplete="new-password" required /></label>
        <label class="text-sm font-bold text-gray-700">Confirm password<PasswordInput v-model="form.confirmPassword" class="bus-input mt-2" minlength="10" autocomplete="new-password" required /></label>
      </div>
      <label class="mt-4 flex items-center gap-2 text-sm text-gray-600"><input v-model="form.remember" type="checkbox" class="accent-orange-500"> Remember me</label>
      <p v-if="error" class="mt-3 text-sm text-red-600">{{ error }}</p>
      <button class="bus-button mt-6 w-full rounded-xl py-3 font-bold disabled:opacity-60" type="submit" :disabled="loading">{{ loading ? 'Creating account…' : 'Sign Up' }}</button>
      <p class="mt-5 text-center text-sm text-gray-600">Already have an account? <NuxtLink to="/login" class="font-bold text-orange-600 hover:underline">Login</NuxtLink></p>
    </form>
  </main>
</template>
