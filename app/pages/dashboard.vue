<script setup lang="ts">
import { Bus, House, Ticket, History, UserRound, LogOut, Search, Download } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const active = ref('Home')
const menu = [{ name: 'Home', icon: House }, { name: 'Tickets', icon: Ticket }, { name: 'History', icon: History }, { name: 'Profile', icon: UserRound }]
const { data: profileData, refresh: refreshProfile } = await useFetch<any>('/api/profile')
const { data: bookingData, refresh: refreshBookings } = await useFetch<any[]>('/api/bookings')
const bookings = computed(() => bookingData.value || [])
const upcoming = computed(() => bookings.value.find(booking => booking.status === 'confirmed'))
const profile = reactive({ firstName: '', lastName: '', identifier: '', route: '', notifications: true })
watch(profileData, value => {
  if (!value) return
  Object.assign(profile, { firstName: value.user.firstName, lastName: value.user.lastName, identifier: value.user.identifier, route: value.preferredRoute, notifications: value.notificationsEnabled })
}, { immediate: true })
const search = reactive({ from: '', to: '', date: '', passengers: '1' })
const profileError = ref('')
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const passwordMessage = ref('')

async function saveProfile() {
  profileError.value = ''
  try {
    await $fetch('/api/profile', { method: 'PATCH', body: { firstName: profile.firstName, lastName: profile.lastName, identifier: profile.identifier, preferredRoute: profile.route, notificationsEnabled: profile.notifications } })
    await refreshProfile()
  } catch (error: any) { profileError.value = error?.data?.statusMessage || 'Unable to save profile.' }
}

async function changePassword() {
  passwordMessage.value = ''
  if (passwordForm.newPassword !== passwordForm.confirmPassword) { passwordMessage.value = 'New passwords do not match.'; return }
  try {
    await $fetch('/api/auth/password/change', { method: 'POST', body: passwordForm })
    Object.assign(passwordForm, { currentPassword: '', newPassword: '', confirmPassword: '' })
    passwordMessage.value = 'Password updated. Other active sessions have been signed out.'
  } catch (error: any) { passwordMessage.value = error?.data?.statusMessage || 'Unable to change password.' }
}

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/')
}
</script>

<template>
  <main class="bus-background min-h-screen p-4 sm:p-6">
    <div class="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[240px_1fr]">
      <aside class="bus-card p-4 lg:min-h-[calc(100vh-3rem)]">
        <NuxtLink to="/" class="flex items-center gap-2 px-3 py-3 font-black text-orange-600"><Bus /> BusLink</NuxtLink>
        <nav class="mt-5 flex gap-2 overflow-x-auto lg:flex-col">
          <button v-for="item in menu" :key="item.name" class="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left font-bold transition" :class="active === item.name ? 'bg-orange-500 text-white' : 'text-gray-700 hover:bg-orange-100'" @click="active = item.name"><component :is="item.icon" :size="19" />{{ item.name }}</button>
          <button class="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 font-bold text-gray-700 hover:bg-orange-100" @click="logout"><LogOut :size="19" />Logout</button>
        </nav>
      </aside>

      <section class="min-w-0">
        <header class="mb-5 flex items-center justify-between rounded-2xl bg-white/15 px-5 py-4 text-white"><div><p class="text-sm text-white/80">Passenger dashboard</p><h1 class="text-xl font-black">{{ active }}</h1></div><div class="font-semibold">Contact Us <span class="mx-3">·</span><NuxtLink to="/" class="hover:underline">Search Buses</NuxtLink></div></header>

        <div v-if="active === 'Home'" class="space-y-5">
          <section class="bus-card p-6"><p class="text-gray-500">Welcome back,</p><h2 class="text-2xl font-black text-gray-900">{{ profile.firstName }} {{ profile.lastName }}</h2><form class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" @submit.prevent="navigateTo({ path: '/results', query: search })"><input v-model="search.from" class="bus-input" placeholder="From" required><input v-model="search.to" class="bus-input" placeholder="To" required><input v-model="search.date" class="bus-input" type="date" required><button class="bus-button rounded-xl px-4 py-3 font-bold"><Search class="mr-1 inline" :size="17" /> Book a new trip</button></form></section>
          <section class="bus-card p-6"><div class="flex items-center justify-between"><h2 class="text-xl font-black text-gray-900">Upcoming trip</h2><button class="text-sm font-bold text-orange-600" @click="active = 'Tickets'">View bookings</button></div><div v-if="upcoming" class="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-orange-50 p-5"><div><p class="font-black text-gray-900">{{ upcoming.origin }} → {{ upcoming.destination }}</p><p class="mt-1 text-sm text-gray-600">{{ upcoming.travelDate }} · {{ upcoming.departureTime }} · {{ upcoming.companyName }}</p></div><span class="rounded-full bg-white px-4 py-2 font-bold text-orange-600">Seat {{ upcoming.seats.join(', ') }}</span></div><p v-else class="mt-4 rounded-xl bg-orange-50 p-5 text-gray-600">No confirmed upcoming trips yet. Search for a bus to get started.</p></section>
        </div>

        <section v-else-if="active === 'Tickets'" class="bus-card p-6"><h2 class="text-xl font-black text-gray-900">Your bookings</h2><p v-if="!bookings.length" class="mt-4 rounded-xl bg-orange-50 p-5 text-gray-600">Your bookings will appear here.</p><div v-else class="mt-5 divide-y"><article v-for="booking in bookings" :key="booking.id" class="py-5"><div class="flex flex-wrap justify-between gap-3"><div><p class="text-xl font-black text-gray-900">{{ booking.origin }} → {{ booking.destination }}</p><p class="mt-1 text-sm text-gray-500">{{ booking.travelDate }} · {{ booking.departureTime }} · {{ booking.companyName }}</p></div><strong class="text-xl text-orange-600">K{{ Number(booking.ticketTotal) + Number(booking.bookingFee) }}</strong></div><div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><span class="font-bold text-gray-700">Seats {{ booking.seats.join(', ') }} · <span class="capitalize">{{ booking.status }}</span></span><button v-if="booking.status === 'confirmed'" class="bus-button inline-flex items-center gap-2 rounded-lg px-4 py-2 font-bold" @click="window.print?.()"><Download :size="17" /> Download</button><NuxtLink v-else-if="booking.status === 'pending'" to="/dashboard" class="text-sm font-bold text-orange-600">Payment required</NuxtLink></div></article></div></section>

        <section v-else-if="active === 'History'" class="bus-card overflow-x-auto p-6"><h2 class="text-xl font-black text-gray-900">Trip history</h2><table class="mt-5 w-full min-w-[600px] text-left text-sm"><thead class="text-gray-500"><tr><th class="py-3">Date</th><th>Route</th><th>Company</th><th>Price</th><th>Status</th></tr></thead><tbody><tr v-for="booking in bookings" :key="booking.id" class="border-t text-gray-700"><td class="py-4">{{ booking.travelDate }}</td><td>{{ booking.origin }} → {{ booking.destination }}</td><td>{{ booking.companyName }}</td><td>K{{ Number(booking.ticketTotal) + Number(booking.bookingFee) }}</td><td class="font-bold capitalize">{{ booking.status }}</td></tr><tr v-if="!bookings.length"><td class="py-4 text-gray-500" colspan="5">No trips in your history.</td></tr></tbody></table></section>

        <div v-else class="space-y-5">
          <form class="bus-card p-6" @submit.prevent="saveProfile"><h2 class="text-xl font-black text-gray-900">Your profile</h2><div class="mt-5 grid gap-4 sm:grid-cols-2"><label class="text-sm font-bold text-gray-700">First name<input v-model="profile.firstName" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700">Last name<input v-model="profile.lastName" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700 sm:col-span-2">Email or phone number<input v-model="profile.identifier" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700 sm:col-span-2">Preferred route<input v-model="profile.route" class="bus-input mt-2"></label></div><label class="mt-4 flex items-center gap-2 text-sm text-gray-600"><input v-model="profile.notifications" type="checkbox" class="accent-orange-500"> Receive trip notifications</label><p v-if="profileError" class="mt-3 text-sm text-red-600">{{ profileError }}</p><button class="bus-button mt-6 rounded-xl px-6 py-3 font-bold">Save profile</button></form>
          <form class="bus-card p-6" @submit.prevent="changePassword"><h2 class="text-xl font-black text-gray-900">Change password</h2><div class="mt-5 grid gap-4 sm:grid-cols-3"><PasswordInput v-model="passwordForm.currentPassword" placeholder="Current password" required /><PasswordInput v-model="passwordForm.newPassword" minlength="10" placeholder="New password (10+ characters)" required /><PasswordInput v-model="passwordForm.confirmPassword" minlength="10" placeholder="Confirm new password" required /></div><p v-if="passwordMessage" class="mt-3 text-sm text-gray-600">{{ passwordMessage }}</p><button class="bus-button mt-5 rounded-xl px-6 py-3 font-bold">Update password</button></form>
        </div>
      </section>
    </div>
  </main>
</template>
