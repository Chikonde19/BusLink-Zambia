<script setup lang="ts">
import { Bus, MapPin, Wifi, Snowflake, BatteryCharging, BriefcaseBusiness } from 'lucide-vue-next'

const route = useRoute()
const from = computed(() => route.query.from || 'Ndola')
const to = computed(() => route.query.to || 'Lusaka')
const date = computed(() => route.query.date || '')
const passengers = computed(() => route.query.passengers || '1')
const activeFilter = ref('All buses')
const filters = ['All buses', 'Earliest', 'Cheapest', 'Business class']
const { data: tripsData, error: tripsError } = await useFetch<any[]>('/api/trips', { query: { from, to, date } })
function initials(name: string) { return name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase() }
function duration(start: string, end: string) {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const total = (eh * 60 + em - sh * 60 - sm + 1440) % 1440
  return `${Math.floor(total / 60)}h ${total % 60}m`
}
const visibleTrips = computed(() => {
  const matching = (tripsData.value || []).filter(trip => activeFilter.value !== 'Business class' || trip.amenities.includes('Business Class'))
  return activeFilter.value === 'Cheapest' ? [...matching].sort((a, b) => a.price - b.price) : activeFilter.value === 'Earliest' ? [...matching].sort((a, b) => a.departureTime.localeCompare(b.departureTime)) : matching
})
</script>

<template>
  <main class="bus-background min-h-screen px-4 py-6 sm:px-6 sm:py-10">
    <div class="mx-auto max-w-5xl">
      <header class="flex items-center justify-between"><NuxtLink to="/" class="flex items-center gap-2 font-black text-white"><Bus /> BusLink Zambia</NuxtLink><NuxtLink to="/login" class="bus-button rounded-lg px-4 py-2 font-bold">Login</NuxtLink></header>
      <section class="bus-card mt-7 p-5 sm:p-7">
        <NuxtLink to="/" class="text-sm font-bold text-orange-600 hover:underline">← Edit search</NuxtLink>
        <h1 class="mt-3 text-2xl font-black text-gray-900 sm:text-3xl">Buses from {{ from }} to {{ to }}</h1>
        <p class="mt-2 text-gray-500">{{ date || 'All dates' }} · {{ passengers }} {{ passengers === '1' ? 'passenger' : 'passengers' }} · {{ visibleTrips.length }} available trips</p>
        <div class="mt-5 flex flex-wrap gap-2"><button v-for="filter in filters" :key="filter" class="rounded-full border px-4 py-2 text-sm font-bold transition" :class="activeFilter === filter ? 'border-orange-500 bg-orange-500 text-white' : 'border-orange-200 bg-white text-orange-700 hover:bg-orange-50'" @click="activeFilter = filter">{{ filter }}</button></div>
      </section>

      <div v-if="tripsError" class="bus-card mt-5 p-6 text-red-700">Could not load bus trips. Please try again.</div>
      <div v-else-if="!visibleTrips.length" class="bus-card mt-5 p-8 text-center"><h2 class="text-xl font-black text-gray-900">No buses found</h2><p class="mt-2 text-gray-500">Try another route or date, or check back later.</p></div>
      <div v-else class="mt-5 space-y-4">
        <article v-for="trip in visibleTrips" :key="trip.id" class="bus-card p-5 sm:p-6">
          <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div class="flex items-center gap-3"><div class="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 font-black text-orange-600">{{ initials(trip.companyName) }}</div><div><h2 class="font-black text-gray-900">{{ trip.companyName }}</h2><p class="text-sm text-gray-500">Verified operator</p></div></div>
            <div class="flex items-center gap-4 sm:gap-7"><div><p class="text-xl font-black text-gray-900">{{ trip.departureTime }}</p><p class="text-xs text-gray-500">{{ trip.origin }}</p></div><div class="text-center text-xs text-gray-500">{{ duration(trip.departureTime, trip.arrivalTime) }}<div class="mt-1 h-px w-16 bg-orange-300 sm:w-24" /></div><div><p class="text-xl font-black text-gray-900">{{ trip.arrivalTime }}</p><p class="text-xs text-gray-500">{{ trip.destination }}</p></div></div>
            <div class="flex items-center justify-between gap-4 sm:block sm:text-right"><div><p class="text-2xl font-black text-orange-600">K{{ trip.price }}</p><p class="text-xs text-gray-500">per passenger</p></div><NuxtLink :to="{ path: '/booking', query: { ...route.query, trip: trip.id } }" class="bus-button rounded-lg px-5 py-2.5 font-bold">Select / Book</NuxtLink></div>
          </div>
          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gray-100 pt-4 text-sm text-gray-600"><span class="text-red-600">Only {{ trip.seatsLeft }} seats left</span><span v-for="amenity in trip.amenities" :key="amenity" class="flex items-center gap-1"><Wifi v-if="amenity === 'WiFi'" :size="16"/><Snowflake v-else-if="amenity === 'AC'" :size="16"/><BatteryCharging v-else-if="amenity === 'USB Charging'" :size="16"/><BriefcaseBusiness v-else :size="16"/>{{ amenity }}</span></div>
        </article>
      </div>
      <p class="mt-5 text-center text-sm text-white/80">Only active operators with available seats are shown.</p>
    </div>
  </main>
</template>
