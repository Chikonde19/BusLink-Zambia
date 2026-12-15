<script setup lang="ts">
import { Bus, Check, CreditCard, Download, Smartphone } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { data: trips, error: tripError } = await useFetch<any[]>('/api/trips', { query: { id: route.query.trip } })
const trip = computed(() => trips.value?.[0])
const seats = computed(() => Array.from({ length: Math.min(Number(trip.value?.seatsTotal || 0), 100) }, (_, index) => `${String.fromCharCode(65 + Math.floor(index / 4))}${index % 4 + 1}`))
const { data: existingBookings } = await useFetch<any[]>('/api/bookings')
const taken = computed(() => (existingBookings.value || []).filter(booking => String(booking.tripId) === String(route.query.trip) && ['confirmed', 'pending'].includes(booking.status)).flatMap(booking => booking.seats))
const selected = ref([])
const method = ref('MTN MoMo')
const phone = ref('')
const paymentOpen = ref(false)
const reservation = ref<any>(null)
const error = ref('')
const maxPassengers = Number(route.query.passengers || 1)
const total = computed(() => selected.value.length * Number(trip.value?.price || 0) + (selected.value.length ? 10 : 0))

function toggleSeat(seat) {
  if (taken.value.includes(seat)) return
  if (!selected.value.includes(seat) && selected.value.length >= maxPassengers) return
  selected.value = selected.value.includes(seat) ? selected.value.filter(item => item !== seat) : [...selected.value, seat]
}

async function reserveSeats() {
  error.value = ''
  try {
    reservation.value = await $fetch('/api/bookings', { method: 'POST', body: { tripId: String(route.query.trip), seats: selected.value } })
    paymentOpen.value = false
  } catch (cause: any) {
    error.value = cause?.data?.statusMessage || 'Could not reserve those seats. Please select again.'
  }
}
</script>

<template>
  <main class="bus-background min-h-screen px-4 py-6 sm:px-6 sm:py-10">
    <div class="mx-auto max-w-5xl">
      <NuxtLink to="/results" class="font-bold text-white hover:text-orange-100">← Back to buses</NuxtLink>
      <h1 class="mt-5 text-3xl font-black text-white">Choose your seats</h1>
      <div v-if="reservation" class="bus-card mx-auto mt-7 max-w-lg p-7 text-center sm:p-10"><div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600"><Check /></div><h2 class="mt-4 text-2xl font-black text-gray-900">Seats reserved</h2><p class="mt-2 text-gray-600">Reservation #{{ reservation.id }} is held for 10 minutes. Payment is not completed yet.</p><p class="mt-5 font-bold text-gray-900">{{ trip?.origin }} → {{ trip?.destination }}</p><p class="mt-1 text-sm text-gray-500">Seats {{ reservation.seats.join(', ') }} · K{{ reservation.total }}</p><p class="mt-5 rounded-xl bg-orange-50 p-4 text-sm text-gray-600">Online payment is not connected yet. This reservation is not a paid ticket.</p><NuxtLink to="/dashboard" class="bus-button mt-6 inline-block rounded-xl px-5 py-3 font-bold">Go to dashboard</NuxtLink></div>
      <div v-else-if="tripError || !trip" class="bus-card mt-6 p-7 text-center"><h2 class="text-xl font-black text-gray-900">Trip unavailable</h2><p class="mt-2 text-gray-600">This trip may have sold out or been removed.</p><NuxtLink to="/results" class="bus-button mt-5 inline-block rounded-lg px-4 py-2 font-bold">Back to buses</NuxtLink></div>
      <div v-else class="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section class="bus-card p-5 sm:p-7"><div class="flex items-center gap-3"><div class="rounded-xl bg-orange-100 p-3 text-orange-600"><Bus /></div><div><h2 class="font-black text-gray-900">{{ trip.companyName }}</h2><p class="text-sm text-gray-500">{{ trip.origin }} → {{ trip.destination }} · {{ trip.departureTime }} – {{ trip.arrivalTime }}</p></div></div><p class="mt-7 text-center text-sm font-semibold text-gray-600">Front of bus</p><div class="mx-auto mt-3 max-w-sm rounded-t-[50%] border-x-2 border-t-2 border-orange-200 px-4 pb-5 pt-8"><div class="grid grid-cols-4 gap-3"> <button v-for="seat in seats" :key="seat" class="rounded-lg border py-3 text-sm font-bold transition" :disabled="taken.includes(seat)" :class="taken.includes(seat) ? 'cursor-not-allowed border-gray-300 bg-gray-200 text-gray-400' : selected.includes(seat) ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-300 bg-white text-orange-700 hover:bg-orange-50'" @click="toggleSeat(seat)">{{ seat }}</button></div></div><div class="mt-4 flex flex-wrap justify-center gap-5 text-xs text-gray-600"><span>⬜ Available</span><span class="text-orange-600">🟧 Selected</span><span class="text-gray-400">⬛ Taken</span></div></section>
        <section class="bus-card p-5 sm:p-7"><h2 class="text-xl font-black text-gray-900">Booking summary</h2><div class="mt-5 space-y-3 text-sm"><p class="flex justify-between"><span class="text-gray-500">Route</span><strong>{{ trip.origin }} → {{ trip.destination }}</strong></p><p class="flex justify-between"><span class="text-gray-500">Date</span><strong>{{ trip.travelDate }}</strong></p><p class="flex justify-between"><span class="text-gray-500">Company</span><strong>{{ trip.companyName }}</strong></p><p class="flex justify-between"><span class="text-gray-500">Seats</span><strong>{{ selected.length ? selected.join(', ') : 'Choose seats' }}</strong></p></div><div class="mt-5 border-t border-gray-100 pt-4 text-sm"><p class="flex justify-between"><span class="text-gray-500">Tickets ({{ selected.length }})</span><strong>K{{ selected.length * trip.price }}</strong></p><p class="mt-2 flex justify-between"><span class="text-gray-500">Booking fee</span><strong>K{{ selected.length ? 10 : 0 }}</strong></p><p class="mt-4 flex justify-between text-lg font-black text-orange-600"><span>Total</span><span>K{{ total }}</span></p></div><p v-if="error" class="mt-3 text-sm text-red-600">{{ error }}</p><button class="bus-button mt-6 w-full rounded-xl py-3 font-bold disabled:cursor-not-allowed disabled:opacity-50" :disabled="!selected.length" @click="paymentOpen = true">Continue</button></section>
      </div>
    </div>

    <div v-if="paymentOpen" class="fixed inset-0 z-20 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-5" @click.self="paymentOpen = false"><section class="bus-card w-full max-w-lg rounded-b-none p-6 sm:rounded-2xl"><div class="mx-auto mb-5 h-1 w-12 rounded-full bg-gray-300 sm:hidden"/><div class="flex items-start justify-between"><div><h2 class="text-2xl font-black text-gray-900">Reserve your seats</h2><p class="mt-1 text-sm text-gray-500">K{{ total }} · held for 10 minutes</p></div><button class="text-gray-500" aria-label="Close" @click="paymentOpen = false">✕</button></div><p class="mt-5 rounded-xl bg-orange-50 p-4 text-sm text-gray-700">Choose seats to hold them while you arrange payment. Online payment isn’t connected yet, so this will not charge you or create a paid ticket.</p><button class="bus-button mt-5 w-full rounded-xl py-3 font-bold" @click="reserveSeats">Reserve seats</button></section></div>
  </main>
</template>
