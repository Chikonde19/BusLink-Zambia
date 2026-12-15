<script setup lang="ts">
import { Bus } from 'lucide-vue-next'

const form = reactive({ identifier: '', password: '', rememberMe: true })
const error = ref('')
const loading = ref(false)

async function login() {
  error.value = ''
  loading.value = true
  try {
    const response = await $fetch<{ user: { role: string } }>('/api/auth/login', { method: 'POST', body: form })
    const destination = response.user.role === 'company_admin' ? '/company-admin' : response.user.role === 'super_admin' ? '/super-admin' : '/dashboard'
    await navigateTo(destination)
  } catch (cause: any) {
    error.value = cause?.data?.statusMessage || 'Unable to log in. Check your details and try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="bus-background flex min-h-screen items-center justify-center px-5 py-10">
    <form class="bus-card w-full max-w-md p-6 sm:p-9" @submit.prevent="login">
      <NuxtLink to="/" class="mb-7 inline-flex items-center gap-2 font-black text-orange-600"><Bus /> BusLink Zambia</NuxtLink>
      <h1 class="text-3xl font-black text-gray-900">Welcome back</h1><p class="mb-7 mt-2 text-gray-500">Log in with your email or phone. We’ll open the dashboard for your account.</p>
      <label class="mb-4 block text-sm font-bold text-gray-700">Email or phone number<input v-model.trim="form.identifier" class="bus-input mt-2" autocomplete="username" placeholder="Email or +260 phone number" required></label>
      <label class="block text-sm font-bold text-gray-700">Password<PasswordInput v-model="form.password" class="bus-input mt-2" autocomplete="current-password" placeholder="Your password" required /></label>
      <label class="mt-4 flex items-center gap-2 text-sm text-gray-600"><input v-model="form.rememberMe" type="checkbox" class="accent-orange-500"> Keep me logged in</label>
      <div class="mt-3 text-right"><a href="mailto:support@buslink.co.zm?subject=Password%20reset" class="text-sm font-semibold text-orange-600 hover:underline">Need help resetting your password?</a></div>
      <p v-if="error" class="mt-3 text-sm text-red-600">{{ error }}</p>
      <button class="bus-button mt-6 w-full rounded-xl py-3 font-bold disabled:opacity-60" type="submit" :disabled="loading">{{ loading ? 'Logging in…' : 'Login' }}</button>
      <p class="mt-6 text-center text-sm text-gray-600">Don’t have an account? <NuxtLink to="/register" class="font-bold text-orange-600 hover:underline">Sign up</NuxtLink></p>
    </form>
  </main>
</template>
