<script setup>
import { ref, onMounted } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Checkbox from 'primevue/checkbox'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import apiService from '@/service/api.service'

const toast = useToast()
const rows = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref(null)

const form = ref({
  name: '',
  code: '',
  city: '',
  memberIdPrefix: 'AAA',
  memberIdNext: 1,
  isActive: true,
})

async function loadRows() {
  loading.value = true
  try {
    rows.value = await apiService.get('/branches')
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Xato',
      detail: error.message || 'Filiallar yuklanmadi',
      life: 3000,
    })
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = {
    name: '',
    code: '',
    city: '',
    memberIdPrefix: '',
    memberIdNext: 1,
    isActive: true,
  }
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row._id
  form.value = {
    name: row.name || '',
    code: row.code || '',
    city: row.city || '',
    memberIdPrefix: row.memberIdPrefix || '',
    memberIdNext: row.memberIdNext || 1,
    isActive: row.isActive !== false,
  }
  dialogVisible.value = true
}

async function save() {
  saving.value = true
  try {
    const payload = {
      name: form.value.name.trim(),
      code: form.value.code.trim().toUpperCase(),
      city: form.value.city.trim(),
      memberIdPrefix: String(form.value.memberIdPrefix || '')
        .trim()
        .toUpperCase(),
      memberIdNext: Number(form.value.memberIdNext) || 1,
      isActive: !!form.value.isActive,
    }
    if (!payload.name || !payload.code || payload.memberIdPrefix.length !== 3) {
      toast.add({
        severity: 'warn',
        summary: 'Tekshiruv',
        detail: "Nom, kod va 3 harfli ID prefiks majburiy",
        life: 3000,
      })
      return
    }
    if (editingId.value) {
      await apiService.put(`/branches/${editingId.value}`, payload)
    } else {
      await apiService.post('/branches', payload)
    }
    dialogVisible.value = false
    await loadRows()
    toast.add({ severity: 'success', summary: 'Saqlandi', life: 2000 })
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Xato',
      detail: error.message || 'Saqlashda xatolik',
      life: 3500,
    })
  } finally {
    saving.value = false
  }
}

onMounted(loadRows)
</script>

<template>
  <div class="p-4">
    <div class="mb-4 flex items-center justify-between gap-3 flex-wrap">
      <div>
        <h1 class="text-2xl font-semibold m-0">Filiallar</h1>
        <p class="m-0 text-sm text-surface-500">Har bir filial o‘z a’zolari, chiptalari va ID prefiksiga ega</p>
      </div>
      <Button label="Yangi filial" icon="pi pi-plus" @click="openCreate" />
    </div>

    <DataTable :value="rows" :loading="loading" dataKey="_id" stripedRows paginator :rows="20">
      <Column field="name" header="Nomi" />
      <Column field="code" header="Kod" style="width: 7rem" />
      <Column field="city" header="Shahar" />
      <Column field="memberIdPrefix" header="ID prefiks" style="width: 7rem" />
      <Column field="memberIdNext" header="Keyingi ID" style="width: 8rem" />
      <Column header="Holat" style="width: 7rem">
        <template #body="{ data }">
          <span>{{ data.isActive === false ? 'Nofaol' : 'Faol' }}</span>
        </template>
      </Column>
      <Column header="" style="width: 7rem">
        <template #body="{ data }">
          <Button icon="pi pi-pencil" text rounded @click="openEdit(data)" />
        </template>
      </Column>
    </DataTable>

    <Dialog
      v-model:visible="dialogVisible"
      modal
      :header="editingId ? 'Filialni tahrirlash' : 'Yangi filial'"
      :style="{ width: 'min(480px, 95vw)' }"
    >
      <div class="flex flex-col gap-3">
        <label class="flex flex-col gap-1">
          <span>Nomi</span>
          <InputText v-model="form.name" />
        </label>
        <label class="flex flex-col gap-1">
          <span>Kod</span>
          <InputText v-model="form.code" placeholder="NLU" />
        </label>
        <label class="flex flex-col gap-1">
          <span>Shahar</span>
          <InputText v-model="form.city" />
        </label>
        <label class="flex flex-col gap-1">
          <span>A’zo ID prefiksi (3 harf)</span>
          <InputText v-model="form.memberIdPrefix" maxlength="3" placeholder="AAA" />
        </label>
        <label class="flex flex-col gap-1">
          <span>ID qayerdan boshlansin</span>
          <InputNumber v-model="form.memberIdNext" :min="1" showButtons />
        </label>
        <label class="flex items-center gap-2">
          <Checkbox v-model="form.isActive" :binary="true" inputId="branchActive" />
          <span for="branchActive">Faol</span>
        </label>
      </div>
      <template #footer>
        <Button label="Bekor qilish" text @click="dialogVisible = false" />
        <Button label="Saqlash" :loading="saving" @click="save" />
      </template>
    </Dialog>
  </div>
</template>
