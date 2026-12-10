<script setup>
import { ref, onMounted } from "vue"
import { useToast } from "primevue/usetoast"
import InputSwitch from "primevue/inputswitch"
import apiService from "@/service/api.service"

const toast = useToast()
const loadingDepartments = ref(false)
const departments = ref([])
const togglingId = ref(null)

const showDepartmentDialog = ref(false)
const departmentForm = ref({ _id: null, name: "", code: "", isActive: true })

const loadDepartments = async () => {
  try {
    loadingDepartments.value = true
    departments.value = await apiService.get("/members/payment/departments")
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    loadingDepartments.value = false
  }
}

const saveDepartment = async () => {
  try {
    if (departmentForm.value._id) {
      await apiService.put(`/members/payment/departments/${departmentForm.value._id}`, departmentForm.value)
    } else {
      await apiService.post("/members/payment/departments", departmentForm.value)
    }
    showDepartmentDialog.value = false
    await loadDepartments()
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  }
}

const removeDepartment = async (row) => {
  try {
    await apiService.delete(`/members/payment/departments/${row._id}`)
    await loadDepartments()
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  }
}

const openNewDepartment = () => {
  departmentForm.value = { _id: null, name: "", code: "", isActive: true }
  showDepartmentDialog.value = true
}

const openEditDepartment = (row) => {
  departmentForm.value = { ...row, isActive: row.isActive !== false }
  showDepartmentDialog.value = true
}

const isHallOn = (row) => row.isActive !== false

const toggleHall = async (row) => {
  const previous = row.isActive
  const nextValue = !isHallOn(row)
  row.isActive = nextValue
  try {
    togglingId.value = row._id
    await apiService.put(`/members/payment/departments/${row._id}`, { isActive: nextValue })
    toast.add({
      severity: "success",
      summary: nextValue ? "Zal faol" : "Zal nofaol",
      life: 1600,
    })
  } catch (error) {
    row.isActive = previous
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    togglingId.value = null
  }
}

onMounted(async () => {
  await loadDepartments()
})
</script>

<template>
  <div class="card">
    <h1 class="text-xl font-semibold mb-4">Zallar</h1>
    <div class="flex justify-between items-center mb-3">
      <h2 class="text-lg font-semibold">Zallar ro'yxati</h2>
      <Button label="Yangi zal" icon="pi pi-plus" @click="openNewDepartment" />
    </div>
    <DataTable
      :value="departments"
      :loading="loadingDepartments"
      :rowClass="(row) => (isHallOn(row) ? '' : 'zal-row-off')"
      responsiveLayout="scroll"
    >
      <Column field="name" header="Nomi" />
      <Column field="code" header="Kodi" />
      <Column field="isActive" header="Holat" style="width: 11rem">
        <template #body="{ data }">
          <label class="zal-status">
            <InputSwitch
              :modelValue="isHallOn(data)"
              :disabled="togglingId === data._id"
              @update:modelValue="toggleHall(data)"
            />
            <span :class="isHallOn(data) ? 'is-on' : 'is-off'">
              {{ isHallOn(data) ? "Faol" : "Nofaol" }}
            </span>
          </label>
        </template>
      </Column>
      <Column header="Amallar">
        <template #body="slotProps">
          <div class="flex gap-2">
            <Button icon="pi pi-pencil" severity="info" size="small" @click="openEditDepartment(slotProps.data)" />
            <Button icon="pi pi-trash" severity="danger" size="small" @click="removeDepartment(slotProps.data)" />
          </div>
        </template>
      </Column>
    </DataTable>

    <Dialog v-model:visible="showDepartmentDialog" modal header="Zal" :style="{ width: '450px' }">
      <div class="flex flex-col gap-3">
        <InputText v-model="departmentForm.name" placeholder="Nomi" />
        <InputText v-model="departmentForm.code" placeholder="Kodi" />
        <div class="flex items-center gap-2">
          <Checkbox v-model="departmentForm.isActive" inputId="department-active" binary />
          <label for="department-active">Faol</label>
        </div>
      </div>
      <template #footer>
        <Button label="Bekor qilish" severity="secondary" @click="showDepartmentDialog = false" />
        <Button label="Saqlash" @click="saveDepartment" />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.zal-status {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  cursor: pointer;
  user-select: none;
}

.zal-status span {
  font-size: 13px;
  font-weight: 600;
  min-width: 3.5rem;
}

.zal-status .is-on {
  color: #0f6e4c;
}

.zal-status .is-off {
  color: #94a3b8;
}

:deep(.zal-row-off) {
  color: #94a3b8;
}
</style>
