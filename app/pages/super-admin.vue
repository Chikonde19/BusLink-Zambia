<script setup lang="ts">
import { Shield, LogOut, Building2, CalendarDays, CircleDollarSign } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { data: companies, refresh } = await useFetch<any[]>('/api/admin/companies')
const companyFormOpen = ref(false)
const companyError = ref('')
const newCompany = reactive({ name: '', contactName: '', phone: '', adminIdentifier: '', adminPassword: '' })
const adminFormCompany = ref('')
const busAdminError = ref('')
const busAdminSuccess = ref('')
const newBusAdmin = reactive({ firstName: '', lastName: '', identifier: '', password: '' })
const totalBookings = computed(() => (companies.value || []).reduce((sum, company) => sum + Number(company.totalBookings), 0))
async function setBlocked(company, blocked) {
  await $fetch(`/api/admin/companies/${company.id}`, { method: 'PATCH', body: { status: blocked ? 'suspended' : 'active' } })
  await refresh()
}
async function createCompany() {
  companyError.value = ''
  try {
    await $fetch('/api/admin/companies', { method: 'POST', body: newCompany })
    Object.assign(newCompany, { name: '', contactName: '', phone: '', adminIdentifier: '', adminPassword: '' })
    companyFormOpen.value = false
    await refresh()
  } catch (error: any) { companyError.value = error?.data?.statusMessage || 'Could not create company.' }
}
async function createBusAdmin(company) {
  busAdminError.value = ''
  busAdminSuccess.value = ''
  try {
    await $fetch(`/api/admin/companies/${company.id}/admins`, { method: 'POST', body: newBusAdmin })
    busAdminSuccess.value = `Bus Admin login created for ${company.name}.`
    Object.assign(newBusAdmin, { firstName: '', lastName: '', identifier: '', password: '' })
    adminFormCompany.value = ''
  } catch (error: any) { busAdminError.value = error?.data?.statusMessage || 'Could not create Bus Admin login.' }
}
function logout() { return $fetch('/api/auth/logout', { method: 'POST' }).finally(() => navigateTo('/')) }
</script>

<template>
  <main class="bus-background min-h-screen px-4 py-6 sm:px-6 sm:py-10">
    <div class="mx-auto max-w-7xl">
      <header class="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/15 p-5 text-white">
        <div class="flex items-center gap-3"><span class="rounded-xl bg-white p-3 text-orange-600"><Shield /></span><div><h1 class="text-xl font-black">Super Admin</h1><p class="text-sm text-white/80">BusLink Zambia operator management</p></div></div>
        <button class="font-bold" @click="logout"><LogOut class="mr-1 inline" :size="17" />Logout</button>
      </header>
      <section class="grid gap-4 sm:grid-cols-3">
        <div class="bus-card p-5"><p class="text-sm text-gray-500">Companies</p><p class="mt-2 text-3xl font-black text-gray-900">{{ companies?.length || 0 }}</p></div>
        <div class="bus-card p-5"><p class="flex items-center gap-2 text-sm text-gray-500"><CalendarDays :size="16" />Total bookings</p><p class="mt-2 text-3xl font-black text-gray-900">{{ totalBookings }}</p></div>
        <div class="bus-card p-5"><p class="flex items-center gap-2 text-sm text-gray-500"><CircleDollarSign :size="16" />Subscriptions owed</p><p class="mt-2 text-3xl font-black text-orange-600">K{{ (companies || []).reduce((sum, company) => sum + Number(company.amountOwed || 0), 0).toLocaleString() }}</p></div>
      </section>
      <section class="bus-card mt-5 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b p-5 sm:p-6"><div><h2 class="text-xl font-black text-gray-900">Bus companies</h2><p class="mt-1 text-sm text-gray-500">Subscription and access status. Passenger details are not shown.</p></div><button class="bus-button rounded-lg px-4 py-2 font-bold" @click="companyFormOpen = !companyFormOpen">{{ companyFormOpen ? 'Close' : 'Add company' }}</button></div>
        <form v-if="companyFormOpen" class="grid gap-3 border-b bg-orange-50/60 p-5 sm:grid-cols-2" @submit.prevent="createCompany"><input v-model="newCompany.name" class="bus-input" placeholder="Company name" required><input v-model="newCompany.contactName" class="bus-input" placeholder="Contact person" required><input v-model="newCompany.phone" class="bus-input" type="tel" placeholder="Company phone" required><input v-model="newCompany.adminIdentifier" class="bus-input" type="email" placeholder="Bus Admin email" required><div class="sm:col-span-2"><PasswordInput v-model="newCompany.adminPassword" class="bus-input" minlength="10" placeholder="Bus Admin password (10+ characters)" required /></div><p v-if="companyError" class="text-sm text-red-600 sm:col-span-2">{{ companyError }}</p><button class="bus-button rounded-xl py-3 font-bold sm:col-span-2">Create company and Bus Admin login</button></form>
        <div v-if="!companies?.length" class="p-6 text-gray-600">No companies have been added. Add a company and provision its Bus Admin login to start publishing trips.</div>
        <p v-if="busAdminSuccess" class="border-b bg-green-50 px-5 py-3 text-sm font-semibold text-green-800">{{ busAdminSuccess }}</p>
        <div class="divide-y">
          <article v-for="company in companies || []" :key="company.id" class="p-5 sm:p-6">
            <div class="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
              <div class="flex items-start gap-3"><span class="rounded-xl bg-orange-50 p-3 text-orange-600"><Building2 :size="20" /></span><div><h3 class="font-black text-gray-900">{{ company.name }}</h3><p class="mt-1 text-sm text-gray-500">{{ company.contactName }} · {{ company.phone }}</p><p class="mt-1 text-sm"><span class="font-bold capitalize" :class="company.subscriptionStatus === 'active' ? 'text-orange-600' : company.subscriptionStatus === 'overdue' ? 'text-red-600' : 'text-gray-500'">{{ company.subscriptionStatus }}</span> · {{ company.totalBookings }} bookings</p></div></div>
              <div class="text-sm text-gray-600"><p>Next payment: <strong>{{ company.nextPaymentDate || 'Not set' }}</strong></p><p class="mt-1">Amount owed: <strong>K{{ company.amountOwed }}</strong></p><p v-if="company.status === 'suspended'" class="mt-1 font-bold text-gray-500">Access blocked</p></div>
              <div class="flex flex-wrap gap-2"><button class="bus-button rounded-lg px-4 py-2 font-bold" @click="adminFormCompany = adminFormCompany === company.id ? '' : company.id">Add Bus Admin</button><button v-if="company.status === 'suspended'" class="bus-button rounded-lg px-4 py-2 font-bold" @click="setBlocked(company, false)">Unblock</button><button v-else class="rounded-lg border border-red-300 bg-white px-4 py-2 font-bold text-red-600 transition hover:bg-red-600 hover:text-white" @click="setBlocked(company, true)">Block</button></div>
            </div>
            <form v-if="adminFormCompany === company.id" class="mt-5 grid gap-3 rounded-xl bg-orange-50 p-4 sm:grid-cols-2" @submit.prevent="createBusAdmin(company)"><label class="text-sm font-bold text-gray-700">First name<input v-model="newBusAdmin.firstName" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700">Last name<input v-model="newBusAdmin.lastName" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700">Email or phone<input v-model="newBusAdmin.identifier" class="bus-input mt-2" required></label><label class="text-sm font-bold text-gray-700">Temporary password<PasswordInput v-model="newBusAdmin.password" class="bus-input mt-2" minlength="10" required /></label><p v-if="busAdminError" class="text-sm text-red-600 sm:col-span-2">{{ busAdminError }}</p><button class="bus-button rounded-xl py-3 font-bold sm:col-span-2">Create Bus Admin login for {{ company.name }}</button></form>
          </article>
        </div>
      </section>
    </div>
  </main>
</template>
