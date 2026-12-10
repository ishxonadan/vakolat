<script setup>
import { ref, onMounted, watch } from "vue"
import { useRouter } from "vue-router"
import { useToast } from "primevue/usetoast"
import authService from "@/service/auth.service"
import apiService from "@/service/api.service"
import { paymentTransactionTypeLabel } from "@/utils/paymentLabels"
import { pageSize, ROWS_PER_PAGE_OPTIONS } from "@/service/pagination.service"

const toast = useToast()
const router = useRouter()
const loading = ref(false)
const items = ref([])
const total = ref(0)
const page = ref(1)
const search = ref("")
const sortField = ref("balance")
const sortOrder = ref(-1)

const showTopupDialog = ref(false)
const showSpendDialog = ref(false)
const showHistoryDialog = ref(false)
const selectedUserNo = ref("")
const amount = ref(null)
const comment = ref("")
const quickUserNo = ref("")
const historyLoading = ref(false)
const historyItems = ref([])
const overviewLoading = ref(false)
const overview = ref({
  overallMoneyInBalances: 0,
  overallSpending: 0,
  spendingThisMonth: 0,
  spendingThisYear: 0,
})

const canTopup = authService.hasPermission("payment_topup_user")
const canSpend = authService.hasPermission("payment_withdraw_user")
const canProvideService = authService.hasPermission("payment_provide_service")
const canViewOverview = authService.hasPermission("payment_view_overview_stats")
const canViewUserTransactions = authService.hasPermission("payment_view_transactions")
const canQuickSearch = authService.hasAnyPermission([
  "payment_list_accounts",
  "payment_topup_user",
  "payment_withdraw_user",
])

const formatMoney = (value) => `${Math.trunc(Number(value || 0)).toLocaleString("en-US")} so'm`
const normalizeUserNoInput = (value) => {
  const raw = String(value || "").trim().toUpperCase()
  if (/^\d{9}$/.test(raw)) return `AAA${raw}`
  return raw
}
const statCards = [
  {
    key: "overallMoneyInBalances",
    title: "Balanslarda pul",
    subtitle: "Hozirgi qoldiq",
    icon: "account_balance_wallet",
    tone: "tone-green",
  },
  {
    key: "overallSpending",
    title: "Umumiy xarajat",
    subtitle: "Barcha davr",
    icon: "south",
    tone: "tone-blue",
  },
  {
    key: "spendingThisMonth",
    title: "Shu oy xarajat",
    subtitle: "Oy boshidan",
    icon: "calendar_today",
    tone: "tone-sand",
  },
  {
    key: "spendingThisYear",
    title: "Yillik xarajat",
    subtitle: "1-yanvardan",
    icon: "monitoring",
    tone: "tone-rose",
  },
]

const formatHistoryComment = (tx) => {
  const comment = String(tx?.comment || "").trim()
  if (!comment) {
    if (tx?.direction === "out") return "Yechish amaliyoti"
    if (tx?.direction === "in") return "To'ldirish amaliyoti"
    return "-"
  }

  const lower = comment.toLowerCase()
  if (lower.includes("migrated topup")) return "(mig) Hisob to'ldirildi"
  if (lower.includes("migrated movement")) {
    if (tx?.direction === "out") return "(mig) Xarajat/yechish operatsiyasi"
    return "(mig) Kirim operatsiyasi"
  }
  return comment.replace(/^Migratsiya:/i, "(mig)")
}

const loadBalances = async () => {
  try {
    loading.value = true
    const data = await apiService.get("/members/payment/accounts", {
      params: {
        page: page.value,
        limit: pageSize.value,
        search: search.value || undefined,
        sortField: sortField.value,
        sortOrder: sortOrder.value,
      },
    })
    items.value = data.items || []
    total.value = data.total || 0
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    loading.value = false
  }
}

const loadOverview = async () => {
  try {
    overviewLoading.value = true
    const data = await apiService.get("/members/payment/accounts/overview")
    overview.value = {
      overallMoneyInBalances: Number(data?.overallMoneyInBalances || 0),
      overallSpending: Number(data?.overallSpending || 0),
      spendingThisMonth: Number(data?.spendingThisMonth || 0),
      spendingThisYear: Number(data?.spendingThisYear || 0),
    }
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    overviewLoading.value = false
  }
}

const onPage = (event) => {
  if (event.rows != null && event.rows !== pageSize.value) {
    pageSize.value = event.rows
    return
  }
  page.value = event.page + 1
  loadBalances()
}

watch(pageSize, () => {
  page.value = 1
  loadBalances()
})

const onSort = (event) => {
  sortField.value = event.sortField || "balance"
  sortOrder.value = event.sortOrder || -1
  page.value = 1
  loadBalances()
}

const openAction = (type, userNo) => {
  selectedUserNo.value = String(userNo || "").trim()
  if (!selectedUserNo.value) {
    toast.add({ severity: "warn", summary: "Ogohlantirish", detail: "ID karta raqami kiriting", life: 2500 })
    return
  }
  amount.value = null
  comment.value = ""
  showTopupDialog.value = type === "topup"
  showSpendDialog.value = type === "spend"
}

const submitAction = async (endpoint) => {
  try {
    await apiService.post(endpoint, {
      userNo: selectedUserNo.value,
      amount: Number(amount.value),
      comment: comment.value,
    })
    showTopupDialog.value = false
    showSpendDialog.value = false
    await loadBalances()
    toast.add({ severity: "success", summary: "Muvaffaqiyat", detail: "Amal bajarildi", life: 2500 })
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  }
}

const openHistory = async (userNo) => {
  try {
    selectedUserNo.value = userNo
    showHistoryDialog.value = true
    historyLoading.value = true
    historyItems.value = []
    const data = await apiService.get("/members/payment/transactions", {
      params: {
        userNo,
        limit: 100,
      },
    })
    historyItems.value = data.items || []
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    historyLoading.value = false
  }
}

const openServiceProvision = async (userNo) => {
  const normalized = String(userNo || "").trim().toUpperCase()
  if (!normalized) {
    toast.add({ severity: "warn", summary: "Ogohlantirish", detail: "ID karta raqami topilmadi", life: 2500 })
    return
  }
  await router.push({ path: "/payment/service-provision", query: { userNo: normalized } })
}

const searchFromQuickInput = async () => {
  search.value = normalizeUserNoInput(quickUserNo.value)
  quickUserNo.value = search.value
  page.value = 1
  await loadBalances()
}

onMounted(async () => {
  const tasks = [loadBalances()]
  if (canViewOverview) tasks.push(loadOverview())
  await Promise.all(tasks)
})
</script>

<template>
  <div class="balances-page">
    <section v-if="canViewOverview" class="bal-overview">
      <h2>Umumiy ko'rsatkichlar</h2>
      <p>Pullik modul bo'yicha jamlanma — balanslar va xarajat dinamikasi.</p>
      <div class="bal-stats">
        <article v-for="card in statCards" :key="card.key" class="bal-stat" :class="card.tone">
          <div class="bal-stat-top">
            <div>
              <h3>{{ card.title }}</h3>
              <p>{{ card.subtitle }}</p>
            </div>
            <div class="bal-stat-icon" aria-hidden="true">
              <span class="material-symbols-outlined">{{ card.icon }}</span>
            </div>
          </div>
          <div class="bal-stat-value">
            <span v-if="overviewLoading">…</span>
            <span v-else>{{ formatMoney(overview[card.key]) }}</span>
          </div>
        </article>
      </div>
    </section>

    <section class="bal-panel">
      <header class="bal-panel-head">
        <h1>Foydalanuvchi balanslari</h1>
        <p>Foydalanuvchi hisoblarini boshqarish, to'ldirish va xizmat ko'rsatish</p>
      </header>

      <div class="bal-toolbar" v-if="canQuickSearch || canTopup || canSpend">
        <label class="bal-search">
          <span class="material-symbols-outlined">search</span>
          <InputText
            v-model="quickUserNo"
            name="vakolat-payment-balances-user-no"
            placeholder="ID karta raqami kiriting (balans bo'lmasa ham)"
            autocomplete="off"
            autocapitalize="characters"
            autocorrect="off"
            spellcheck="false"
            data-lpignore="true"
            data-1p-ignore
            @keyup.enter="searchFromQuickInput"
          />
        </label>
        <Button class="bal-btn bal-btn-search" @click="searchFromQuickInput">
          <span class="material-symbols-outlined">search</span>
          Qidirish
        </Button>
        <Button v-if="canTopup" class="bal-btn bal-btn-topup" @click="openAction('topup', quickUserNo)">
          <span class="material-symbols-outlined">add</span>
          To'ldirish
        </Button>
        <Button v-if="canSpend" class="bal-btn bal-btn-spend" @click="openAction('spend', quickUserNo)">
          <span class="material-symbols-outlined">remove</span>
          Yechish
        </Button>
      </div>

      <DataTable
        :value="items"
        :loading="loading"
        :rows="pageSize"
        :rowsPerPageOptions="ROWS_PER_PAGE_OPTIONS"
        :totalRecords="total"
        :paginator="true"
        :lazy="true"
        :first="(page - 1) * pageSize"
        :sortField="sortField"
        :sortOrder="sortOrder"
        @page="onPage"
        @sort="onSort"
        class="bal-table"
        tableStyle="width: 100%"
      >
        <Column field="userNo" header="ID karta raqami" sortable />
        <Column header="F.I.Sh">
          <template #body="slotProps">
            {{ slotProps.data.member?.USER_NAME || "—" }}
          </template>
        </Column>
        <Column field="balance" header="Balans" sortable headerClass="bal-col" bodyClass="bal-col">
          <template #body="slotProps">
            {{ formatMoney(slotProps.data.balance) }}
          </template>
        </Column>
        <Column header="Amallar" headerClass="bal-actions" bodyClass="bal-actions">
          <template #body="slotProps">
            <div class="bal-row-actions">
              <Button
                v-if="canProvideService"
                class="bal-pill bal-pill-service"
                @click="openServiceProvision(slotProps.data.userNo)"
              >
                <span class="material-symbols-outlined">play_arrow</span>
                Xizmat ko'rsatish
              </Button>
              <Button
                v-if="canTopup"
                class="bal-pill bal-pill-topup"
                @click="openAction('topup', slotProps.data.userNo)"
              >
                <span class="material-symbols-outlined">add</span>
                To'ldirish
              </Button>
              <Button
                v-if="canSpend"
                class="bal-pill bal-pill-spend"
                @click="openAction('spend', slotProps.data.userNo)"
              >
                <span class="material-symbols-outlined">remove</span>
                Yechish
              </Button>
              <Button
                v-if="canViewUserTransactions"
                class="bal-pill bal-pill-history"
                @click="openHistory(slotProps.data.userNo)"
              >
                <span class="material-symbols-outlined">schedule</span>
                Tarix
              </Button>
            </div>
          </template>
        </Column>
      </DataTable>
    </section>

    <Dialog v-model:visible="showHistoryDialog" modal :header="`Balans tarixi: ${selectedUserNo}`" :style="{ width: '760px' }">
      <DataTable :value="historyItems" :loading="historyLoading" responsiveLayout="scroll">
        <Column field="createdAt" header="Sana">
          <template #body="slotProps">
            {{ new Date(slotProps.data.createdAt).toLocaleString() }}
          </template>
        </Column>
        <Column field="type" header="Amal turi">
          <template #body="slotProps">
            <Tag
              :severity="slotProps.data.direction === 'out' ? 'danger' : 'success'"
              :value="paymentTransactionTypeLabel(slotProps.data.type)"
            />
          </template>
        </Column>
        <Column field="amount" header="Miqdor" />
        <Column field="comment" header="Izoh">
          <template #body="slotProps">
            {{ formatHistoryComment(slotProps.data) }}
          </template>
        </Column>
        <Column header="Xodim">
          <template #body="slotProps">
            <span v-if="slotProps.data.createdBy">
              {{ slotProps.data.createdBy.nickname }}
            </span>
            <span v-else>-</span>
          </template>
        </Column>
      </DataTable>
    </Dialog>

    <Dialog v-model:visible="showTopupDialog" modal header="Balansni to'ldirish" :style="{ width: '420px' }">
      <div class="flex flex-col gap-3">
        <div class="text-sm">ID karta raqami: <b>{{ selectedUserNo }}</b></div>
        <InputNumber v-model="amount" :min="0" placeholder="Miqdor" />
        <InputText v-model="comment" placeholder="Izoh" />
      </div>
      <template #footer>
        <Button label="Bekor qilish" severity="secondary" @click="showTopupDialog = false" />
        <Button label="Saqlash" @click="submitAction('/members/payment/topup')" />
      </template>
    </Dialog>

    <Dialog v-model:visible="showSpendDialog" modal header="Balansdan yechish" :style="{ width: '420px' }">
      <div class="flex flex-col gap-3">
        <div class="text-sm">ID karta raqami: <b>{{ selectedUserNo }}</b></div>
        <InputNumber v-model="amount" :min="0" placeholder="Miqdor" />
        <InputText v-model="comment" placeholder="Izoh" />
      </div>
      <template #footer>
        <Button label="Bekor qilish" severity="secondary" @click="showSpendDialog = false" />
        <Button label="Saqlash" severity="danger" @click="submitAction('/members/payment/spend')" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.balances-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
  font-family: 'Commissioner', 'Lato', sans-serif;
  color: var(--cabinet-ink, #0b1c30);
}

.bal-overview h2,
.bal-panel-head h1 {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
}

.bal-overview h2 {
  font-size: 22px;
  line-height: 28px;
}

.bal-overview > p,
.bal-panel-head p {
  margin: 4px 0 0;
  color: var(--cabinet-muted, #3f4945);
  font-size: 13px;
  line-height: 18px;
}

.bal-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.bal-stat {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  padding: 1rem 1rem 0.9rem;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.bal-stat-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.bal-stat h3 {
  margin: 0;
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
}

.bal-stat-top p {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--cabinet-muted, #5c6b7a);
}

.bal-stat-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  flex: 0 0 auto;
}

.bal-stat-icon .material-symbols-outlined {
  font-size: 20px;
}

.bal-stat-value {
  min-height: 42px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border-radius: 12px;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 22px;
  line-height: 28px;
  font-weight: 600;
  letter-spacing: -0.03em;
}

.tone-green {
  background: #e7f6ee;
}
.tone-green .bal-stat-icon {
  background: #b7e4c7;
  color: #0f6e4c;
}
.tone-green .bal-stat-value {
  background: #d8f3e4;
  color: #0b3d2e;
}

.tone-blue .bal-stat-icon {
  background: #e7eefc;
  color: #2563eb;
}
.tone-blue .bal-stat-value {
  background: #f3f6fb;
}

.tone-sand {
  background: #fbf6f1;
}
.tone-sand .bal-stat-icon {
  background: #f3e0d4;
  color: #c2410c;
}
.tone-sand .bal-stat-value {
  background: #f6ebe3;
}

.tone-rose {
  background: #fdf2f2;
}
.tone-rose .bal-stat-icon {
  background: #f8d4d4;
  color: #e11d48;
}
.tone-rose .bal-stat-value {
  background: #fbe4e4;
}

.bal-panel {
  padding: 1.25rem 1.25rem 0.5rem;
  border-radius: 22px;
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.bal-panel-head h1 {
  font-size: 20px;
  line-height: 26px;
}

.bal-toolbar {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin: 1rem 0 0.75rem;
}

.bal-search {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 42px;
  padding: 0 0.9rem;
  border-radius: 12px;
  background: #f4f7fb;
}

.bal-search .material-symbols-outlined,
.bal-btn .material-symbols-outlined,
.bal-pill .material-symbols-outlined {
  font-size: 18px;
  line-height: 1;
}

.bal-search .material-symbols-outlined {
  color: var(--cabinet-muted, #5c6b7a);
}

.bal-search :deep(.p-inputtext) {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  padding: 0.4rem 0;
}

.bal-btn.p-button,
.bal-pill.p-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  box-shadow: none;
  white-space: nowrap;
}

.bal-btn.p-button {
  min-height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  font-weight: 600;
}

.bal-btn-search.p-button {
  background: #fff;
  color: var(--cabinet-ink, #0b1c30);
  border: 1px solid #d7dee8;
}

.bal-btn-topup.p-button {
  background: #005444;
  color: #fff;
}

.bal-btn-spend.p-button {
  background: #fff;
  color: #e11d48;
  border: 1px solid #f3b4c0;
}

.bal-pill.p-button {
  min-height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
}

.bal-pill-service.p-button {
  background: #1e293b;
  color: #fff;
}

.bal-pill-topup.p-button {
  background: #d8f3e4;
  color: #0f6e4c;
}

.bal-pill-spend.p-button {
  background: #fde8ea;
  color: #e11d48;
}

.bal-pill-history.p-button {
  background: #f3f5f8;
  color: #334155;
}

.bal-row-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.4rem;
}

:deep(.bal-table .p-datatable-thead > tr > th) {
  padding: 0.85rem 1rem;
  border: 0;
  background: transparent;
  color: var(--cabinet-muted, #5c6b7a);
  font-size: 13px;
  font-weight: 600;
  text-align: left;
}

:deep(.bal-table .p-datatable-tbody > tr > td) {
  padding: 0.85rem 1rem;
  border: 0;
  border-top: 1px solid #eef2f6;
  color: var(--cabinet-ink, #0b1c30);
  font-size: 14px;
  vertical-align: middle;
}

:deep(.bal-table .p-datatable-tbody > tr:nth-child(even)) {
  background: #f8fafc;
}

:deep(.bal-table th.bal-col) {
  background: #d8f3e4;
  color: #0f6e4c;
  border-radius: 10px;
}

:deep(.bal-table td.bal-col) {
  font-weight: 600;
  text-align: center;
}

:deep(.bal-table th.bal-actions),
:deep(.bal-table td.bal-actions) {
  text-align: right;
}

:deep(.bal-table .p-datatable-column-header-content) {
  justify-content: flex-start;
}

:deep(.bal-table th.bal-col .p-datatable-column-header-content),
:deep(.bal-table th.bal-actions .p-datatable-column-header-content) {
  justify-content: center;
}

:deep(.bal-table th.bal-actions .p-datatable-column-header-content) {
  justify-content: flex-end;
}

@media (max-width: 1100px) {
  .bal-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bal-toolbar {
    flex-wrap: wrap;
  }
}

@media (max-width: 700px) {
  .bal-stats {
    grid-template-columns: 1fr;
  }
}
</style>

