<script setup lang="ts">
import { Bus, Plus, Route, CalendarDays, ClipboardList, Wallet, LogOut, Trash2 } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const tab = ref('Overview')
const tabs = [{ name: 'Overview', icon: Bus }, { name: 'Buses', icon: Bus }, { name: 'Routes', icon: Route }, { name: 'Trips', icon: CalendarDays }, { name: 'Bookings', icon: ClipboardList }]
const { data: identity } = await useFetch<any>('/api/auth/me')
const { data: tripsData, refresh: refreshTrips } = await useFetch<any[]>('/api/company/trips')
const { data: bookingsData } = await useFetch<any[]>('/api/bookings')
const trips = computed(() => tripsData.value || [])
const bookings = computed(() => bookingsData.value || [])
const newTrip = reactive({ origin: '', destination: '', travelDate: '', departureTime: '', arrivalTime: '', price: '', busNumber: '', seatsTotal: '48', amenities: [] as string[] })
const tripError = ref('')
async function addTrip() {
  tripError.value = ''
  try {
    await $fetch('/api/company/trips', { method: 'POST', body: { ...newTrip, price: Number(newTrip.price), seatsTotal: Number(newTrip.seatsTotal) } })
    Object.assign(newTrip, { origin: '', destination: '', travelDate: '', departureTime: '', arrivalTime: '', price: '', busNumber: '', seatsTotal: '48', amenities: [] })
    await refreshTrips()
  } catch (error: any) { tripError.value = error?.data?.statusMessage || 'Could not save trip.' }
}
async function cancelTrip(id: string) {
  await $fetch(`/api/company/trips/${id}`, { method: 'PATCH', body: { status: 'cancelled' } })
  await refreshTrips()
}
function logout() { return $fetch('/api/auth/logout', { method: 'POST' }).finally(() => navigateTo('/')) }
</script>

<template>
  <main class="bus-background min-h-screen p-4 sm:p-6"><div class="mx-auto max-w-7xl"><header class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/15 px-5 py-4 text-white"><div><NuxtLink to="/" class="font-black">BusLink Zambia</NuxtLink><p class="text-sm text-white/80">Bus Admin · {{ identity?.user.companyName }}</p></div><div class="flex items-center gap-4"><NuxtLink to="/" class="font-semibold">Passenger Search</NuxtLink><button class="font-bold" @click="logout"><LogOut class="mr-1 inline" :size="17"/>Logout</button></div></header>
    <div class="grid gap-5 lg:grid-cols-[230px_1fr]"><aside class="bus-card p-4"><h1 class="px-3 py-2 text-lg font-black text-gray-900">Operator tools</h1><nav class="mt-3 flex gap-2 overflow-x-auto lg:flex-col"><button v-for="item in tabs" :key="item.name" class="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left font-bold" :class="tab === item.name ? 'bg-orange-500 text-white' : 'text-gray-700 hover:bg-orange-100'" @click="tab = item.name"><component :is="item.icon" :size="18"/>{{ item.name }}</button></nav></aside>
    <section class="space-y-5"><div class="grid gap-4 sm:grid-cols-3"><div class="bus-card p-5"><p class="text-sm text-gray-500">Active trips</p><p class="mt-2 text-3xl font-black text-gray-900">{{ trips.filter(trip => trip.status === 'active').length }}</p></div><div class="bus-card p-5"><p class="text-sm text-gray-500">Bookings</p><p class="mt-2 text-3xl font-black text-gray-900">{{ bookings.length }}</p></div><div class="bus-card p-5"><p class="flex items-center gap-2 text-sm text-gray-500"><Wallet :size="16"/> Ticket value reserved</p><p class="mt-2 text-3xl font-black text-orange-600">K{{ bookings.reduce((sum, booking) => sum + Number(booking.ticketTotal || 0), 0) }}</p></div></div>
      <section v-if="tab === 'Overview' || tab === 'Trips'" class="bus-card p-5 sm:p-7"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-xl font-black text-gray-900">{{ tab === 'Trips' ? 'Manage trips' : 'Your trips' }}</h2><p class="mt-1 text-sm text-gray-500">Create and manage your scheduled services.</p></div><button class="bus-button inline-flex items-center gap-2 rounded-lg px-4 py-2 font-bold" @click="tab = 'Trips'; document.getElementById('trip-form')?.scrollIntoView({ behavior: 'smooth' })"><Plus :size="17"/> Add trip</button></div><div class="mt-5 divide-y"><div v-for="trip in trips" :key="trip.id" class="flex flex-wrap items-center justify-between gap-4 py-4"><div><p class="font-black text-gray-900">{{ trip.origin }} → {{ trip.destination }} <span v-if="trip.status === 'cancelled'" class="ml-2 text-xs text-red-600">Cancelled</span></p><p class="mt-1 text-sm text-gray-500">{{ trip.travelDate }} · {{ trip.departureTime }}–{{ trip.arrivalTime }} · Bus {{ trip.busNumber }}</p></div><div class="flex items-center gap-4"><strong class="text-orange-600">K{{ trip.price }}</strong><button v-if="trip.status === 'active'" class="text-red-500" aria-label="Cancel trip" @click="cancelTrip(trip.id)"><Trash2 :size="18"/></button></div></div></div><form id="trip-form" class="mt-5 grid gap-3 border-t pt-5 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="addTrip"><input v-model="newTrip.origin" class="bus-input" placeholder="From" required><input v-model="newTrip.destination" class="bus-input" placeholder="To" required><input v-model="newTrip.travelDate" class="bus-input" type="date" required><input v-model="newTrip.departureTime" class="bus-input" type="time" required><input v-model="newTrip.arrivalTime" class="bus-input" type="time" required><input v-model="newTrip.price" class="bus-input" type="number" min="1" placeholder="Ticket price (K)" required><input v-model="newTrip.busNumber" class="bus-input" placeholder="Bus number" required><input v-model="newTrip.seatsTotal" class="bus-input" type="number" min="1" max="100" placeholder="Number of seats" required><label class="flex flex-wrap gap-3 text-sm text-gray-700"><span v-for="amenity in ['WiFi', 'AC', 'USB Charging']" :key="amenity" class="flex items-center gap-1"><input v-model="newTrip.amenities" type="checkbox" :value="amenity" class="accent-orange-500">{{ amenity }}</span></label><p v-if="tripError" class="text-sm text-red-600 sm:col-span-2 lg:col-span-3">{{ tripError }}</p><button class="bus-button rounded-xl py-3 font-bold sm:col-span-2 lg:col-span-3">Save trip</button></form></section>
      <section v-else-if="tab === 'Bookings'" class="bus-card p-6"><h2 class="text-xl font-black text-gray-900">Bookings</h2><div v-if="!bookings.length" class="mt-5 rounded-xl bg-orange-50 p-5 text-gray-600">No bookings yet.</div><div v-else class="mt-5 divide-y"><article v-for="booking in bookings" :key="booking.id" class="flex flex-wrap justify-between gap-3 py-4"><div><p class="font-bold text-gray-900">{{ booking.passengerFirstName }} {{ booking.passengerLastName }} · {{ booking.origin }} → {{ booking.destination }}</p><p class="mt-1 text-sm text-gray-500">{{ booking.travelDate }} · Seat {{ booking.seats.join(', ') }}</p></div><div class="text-right"><p class="font-black text-orange-600">K{{ booking.ticketTotal + booking.bookingFee }}</p><p class="text-sm text-gray-500">{{ booking.status }}</p></div></article></div></section>
      <section v-else class="bus-card p-6"><h2 class="text-xl font-black text-gray-900">{{ tab }}</h2><p class="mt-2 text-gray-600">Manage your company’s {{ tab.toLowerCase() }} here.</p><div class="mt-5 grid gap-3 sm:grid-cols-2"><div v-for="item in (tab === 'Buses' ? ['Add bus details and seat count when creating trips.'] : ['Routes are defined on each trip.'])" :key="item" class="rounded-xl bg-orange-50 p-4 font-semibold text-gray-800">{{ item }}</div></div></section>
    </section></div></div></main>
</template>
