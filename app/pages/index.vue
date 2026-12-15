<script setup>
import { Bus, MapPin, Search, ShieldCheck, TicketCheck, CreditCard } from 'lucide-vue-next'

const journey = reactive({ from: '', to: '', date: '', passengers: '1' })
const today = new Date().toISOString().slice(0, 10)

function searchJourneys() {
  navigateTo({ path: '/results', query: journey })
}
</script>

<template>
  <main class="bus-background min-h-screen">
    <header class="px-5 text-white">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 py-4">
        <NuxtLink to="/" class="flex items-center gap-2 text-xl font-black"><Bus :size="26" /> BusLink <span class="font-medium">Zambia</span></NuxtLink>
        <nav class="order-3 flex w-full items-center justify-center gap-7 py-2 font-semibold md:order-none md:w-auto md:py-0">
          <NuxtLink to="/" class="hover:text-orange-100">Home</NuxtLink>
          <a href="#about" class="hover:text-orange-100">About Us</a>
          <a href="#contact" class="hover:text-orange-100">Contact Us</a>
        </nav>
        <div class="order-2 flex gap-2">
          <NuxtLink to="/login" class="bus-button rounded-lg px-4 py-2 font-bold">Login</NuxtLink>
          <NuxtLink to="/register" class="bus-button hidden rounded-lg px-4 py-2 font-bold sm:block">Sign Up</NuxtLink>
        </div>
      </div>
    </header>

    <section class="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:py-20 lg:grid-cols-[1fr_0.9fr]">
      <div class="text-white">
        <p class="mb-4 font-bold uppercase tracking-[.2em] text-orange-100">Explore Zambia, your way</p>
        <h1 class="max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">Book Your Bus Ticket In Minutes</h1>
        <p class="mt-5 max-w-xl text-lg leading-8 text-white/90">Compare prices from all major bus companies in Zambia and find the right ride for your journey.</p>
        <div class="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
          <span class="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><ShieldCheck :size="18" /> Verified operators</span>
          <span class="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><TicketCheck :size="18" /> Easy booking</span>
          <span class="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><CreditCard :size="18" /> Secure payments</span>
        </div>
      </div>

      <form class="bus-card p-5 sm:p-8" @submit.prevent="searchJourneys">
        <h2 class="text-2xl font-black text-gray-900">Where are you going?</h2>
        <p class="mb-6 mt-1 text-gray-500">Search buses across Zambia</p>
        <label class="mb-4 block text-sm font-bold text-gray-700">From
          <span class="relative mt-2 block"><MapPin class="absolute left-3 top-1/2 -translate-y-1/2 text-orange-500" :size="19" /><input v-model.trim="journey.from" class="bus-input pl-10" placeholder="Departure city" required></span>
        </label>
        <label class="mb-4 block text-sm font-bold text-gray-700">To
          <span class="relative mt-2 block"><MapPin class="absolute left-3 top-1/2 -translate-y-1/2 text-orange-500" :size="19" /><input v-model.trim="journey.to" class="bus-input pl-10" placeholder="Destination city" required></span>
        </label>
        <div class="mb-6 grid grid-cols-2 gap-3">
          <label class="block text-sm font-bold text-gray-700">Date<input v-model="journey.date" class="bus-input mt-2" type="date" :min="today" required></label>
          <label class="block text-sm font-bold text-gray-700">Passengers<select v-model="journey.passengers" class="bus-input mt-2"><option v-for="n in 6" :key="n" :value="String(n)">{{ n }} {{ n === 1 ? 'passenger' : 'passengers' }}</option></select></label>
        </div>
        <button class="bus-button flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold" type="submit"><Search :size="19" /> Search Buses</button>
      </form>
    </section>

    <section id="about" class="px-5 py-12 sm:py-16">
      <div class="bus-card mx-auto max-w-7xl p-7 sm:p-12">
        <p class="font-bold uppercase tracking-widest text-orange-600">About BusLink</p>
        <h2 class="mt-2 text-3xl font-black text-gray-900 sm:text-4xl">A better way to travel by bus</h2>
        <p class="mt-4 max-w-3xl leading-7 text-gray-600">BusLink Zambia brings trusted bus operators and passengers together. Compare journeys, see prices upfront, and plan your trip from one simple place.</p>
        <div class="mt-8 grid gap-4 sm:grid-cols-3">
          <div class="rounded-xl bg-orange-50 p-5"><ShieldCheck class="text-orange-500" /><h3 class="mt-3 font-bold text-gray-900">Verified operators</h3><p class="mt-1 text-sm text-gray-600">Travel with established bus companies.</p></div>
          <div class="rounded-xl bg-orange-50 p-5"><TicketCheck class="text-orange-500" /><h3 class="mt-3 font-bold text-gray-900">Simple booking</h3><p class="mt-1 text-sm text-gray-600">Find and select the trip that suits you.</p></div>
          <div class="rounded-xl bg-orange-50 p-5"><CreditCard class="text-orange-500" /><h3 class="mt-3 font-bold text-gray-900">Clear pricing</h3><p class="mt-1 text-sm text-gray-600">See the ticket price before you book.</p></div>
        </div>
      </div>
    </section>

    <section id="contact" class="px-5 py-12 sm:py-16">
      <div class="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2">
        <div class="text-white"><p class="font-bold uppercase tracking-widest text-orange-100">Get in touch</p><h2 class="mt-2 text-3xl font-black sm:text-4xl">We’re here to help</h2><p class="mt-4 max-w-md leading-7 text-white/90">Questions about a route or booking? Send us a message or reach our team in Ndola, Zambia.</p><div class="mt-6 space-y-3 font-semibold"><p>Phone / WhatsApp: +260 766 486 526</p><p>Email: sed0713@gmail.com</p><p>Location: Ndola, Zambia</p></div></div>
        <form class="bus-card space-y-4 p-6 sm:p-8" @submit.prevent="$event.target.reset(); alert('Thanks for contacting BusLink Zambia.')"><h3 class="text-xl font-black text-gray-900">Contact us</h3><input class="bus-input" name="name" placeholder="Your name" required><input class="bus-input" name="email" type="email" placeholder="Email address" required><textarea class="bus-input min-h-28" name="message" placeholder="How can we help?" required></textarea><button class="bus-button rounded-xl px-6 py-3 font-bold" type="submit">Send message</button></form>
      </div>
    </section>

    <footer class="bg-gray-950 px-5 py-8 text-white"><div class="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row"><span class="font-black">BusLink Zambia</span><span class="text-sm text-white/70">© {{ new Date().getFullYear() }} BusLink Zambia. Travel with confidence.</span></div></footer>
  </main>
</template>
