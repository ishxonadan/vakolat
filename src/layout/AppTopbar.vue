<script setup>
import { useLayout } from '@/layout/composables/layout';
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import authService from '@/service/auth.service';
import apiService from '@/service/api.service';

const { onMenuToggle, toggleDarkMode, isDarkTheme } = useLayout();
const currentUser = ref(null);
const router = useRouter();
const route = useRoute();
const isNazorat = computed(() => route.path === '/nazorat' || route.path.startsWith('/nazorat/'));
const topbarLogo = computed(() => {
  if (isNazorat.value) return isDarkTheme.value ? '/nazorat-logo-night.svg' : '/nazorat-logo.svg';
  return isDarkTheme.value ? '/logo_dark-crop.svg' : '/logo-crop.svg';
});
const isImpersonating = ref(false);
const originalUser = ref(null);
const availableBranches = ref([]);
const activeBranch = ref(null);
const switchingBranch = ref(false);
const showBranchMenu = ref(false);

const activeBranchLabel = computed(() => {
  const b = activeBranch.value;
  if (!b) return 'Filial';
  return b.name || b.code || 'Filial';
});

const canSwitchBranch = computed(() => (availableBranches.value?.length || 0) > 1);

const checkImpersonation = () => {
  const impersonating = localStorage.getItem('isImpersonating') === 'true';
  isImpersonating.value = impersonating;

  if (impersonating) {
    const original = localStorage.getItem('originalUser');
    if (original) {
      originalUser.value = JSON.parse(original);
    }
  }
};

/** Familiya Ism — `/api/me` yoki token maydonlari */
const displayFullName = computed(() => {
  const u = currentUser.value;
  if (!u) return '';
  const fn = (u.firstname && String(u.firstname).trim()) || '';
  const ln = (u.lastname && String(u.lastname).trim()) || '';
  const both = `${fn} ${ln}`.trim();
  if (both) return both;
  return (u.nickname && String(u.nickname).trim()) || 'Foydalanuvchi';
});

/** Lavozim: katalog yoki eski matn; admin/rais uchun qisqa lavl */
const displayPosition = computed(() => {
  const u = currentUser.value;
  if (!u) return '';
  const sp = u.staffPosition && typeof u.staffPosition === 'object' ? u.staffPosition.name : null;
  if (sp) return sp;
  if (u.position && String(u.position).trim()) return String(u.position).trim();
  if (u.level === 'rais') return 'Tizim rahbari';
  if (u.level === 'admin') return 'Administrator';
  return '';
});

const userInitials = computed(() => {
  const u = currentUser.value;
  if (!u) return '?';
  const fn = (u.firstname && u.firstname[0]) || '';
  const ln = (u.lastname && u.lastname[0]) || '';
  const both = `${fn}${ln}`.toUpperCase();
  if (both.length >= 1) return both.slice(0, 2);
  const nick = (u.nickname && u.nickname[0]) || '?';
  return String(nick).toUpperCase();
});

async function loadBranches() {
  availableBranches.value = authService.getAvailableBranches() || [];
  activeBranch.value = authService.getActiveBranch();
  try {
    const data = await apiService.get('/auth/branches');
    if (Array.isArray(data.branches)) {
      availableBranches.value = data.branches;
      authService.setAvailableBranches(data.branches);
    }
    if (data.activeBranchId) {
      const found = availableBranches.value.find((b) => b.id === data.activeBranchId);
      if (found) {
        activeBranch.value = found;
        authService.setActiveBranch(found);
      }
    }
  } catch {
    // keep localStorage values
  }
}

async function switchToBranch(branch) {
  if (!branch?.id || switchingBranch.value) return;
  if (activeBranch.value?.id === branch.id) {
    showBranchMenu.value = false;
    return;
  }
  switchingBranch.value = true;
  try {
    const result = await authService.switchBranch(branch.id);
    if (!result.success) {
      console.error(result.error);
      return;
    }
    activeBranch.value = result.activeBranch || branch;
    showBranchMenu.value = false;
    window.location.reload();
  } finally {
    switchingBranch.value = false;
  }
}

onMounted(async () => {
  try {
    if (!authService.getToken()) {
      currentUser.value = null;
      return;
    }
    currentUser.value = await apiService.get('/me');
  } catch {
    const u = authService.getUser();
    currentUser.value = u
      ? {
          firstname: u.firstname,
          lastname: u.lastname,
          nickname: u.nickname,
          level: u.level,
        }
      : null;
  }
  checkImpersonation();
  await loadBranches();
});

const logout = () => {
  authService.logout();
  router.push('/auth/login');
};

const returnToAdmin = () => {
  const original = originalUser.value;
  if (!original) return;
  try {
    localStorage.setItem('token', original.token);
    if (original.user) {
      localStorage.setItem('user', typeof original.user === 'string' ? original.user : JSON.stringify(original.user));
    }
    if (Array.isArray(original.permissions)) {
      localStorage.setItem('permissions', JSON.stringify(original.permissions));
    }
    localStorage.removeItem('isImpersonating');
    localStorage.removeItem('originalUser');
    window.location.href = '/xodimlar';
  } catch (error) {
    console.error('Error returning to admin account:', error);
  }
};
</script>

<template>
  <div class="layout-topbar">
    <div class="layout-topbar-logo-container">
      <button v-if="!isNazorat" class="layout-menu-button layout-topbar-action" @click="onMenuToggle">
        <i class="pi pi-bars"></i>
      </button>
      <router-link :to="isNazorat ? '/nazorat' : '/'" class="layout-topbar-logo" :aria-label="isNazorat ? 'Nazorat' : 'Vakolat bosh sahifa'">
        <img :src="topbarLogo" :alt="isNazorat ? 'Nazorat' : 'Vakolat'" />
      </router-link>
    </div>

    <nav class="layout-topbar-switcher" aria-label="Bo'lim">
      <router-link to="/" class="layout-topbar-switch" :class="{ 'is-on': !isNazorat }">
        <svg class="layout-topbar-switch-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </svg>
        Vakolat
      </router-link>
      <router-link to="/nazorat" class="layout-topbar-switch" :class="{ 'is-on': isNazorat }">
        <svg class="layout-topbar-switch-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M9 2.5h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z" />
          <path d="m9 14 2 2 4-4" />
        </svg>
        Nazorat
      </router-link>
    </nav>

    <div class="layout-topbar-actions">
      <div v-if="!isNazorat && activeBranch" class="branch-switcher relative">
        <button
          type="button"
          class="branch-switcher-btn"
          :disabled="switchingBranch"
          :title="activeBranchLabel"
          @click="canSwitchBranch ? (showBranchMenu = !showBranchMenu) : null"
        >
          <i class="pi pi-building" aria-hidden="true"></i>
          <span class="branch-switcher-label">{{ activeBranchLabel }}</span>
          <i v-if="canSwitchBranch" class="pi pi-chevron-down text-xs" aria-hidden="true"></i>
        </button>
        <div v-if="showBranchMenu && canSwitchBranch" class="branch-switcher-menu">
          <button
            v-for="branch in availableBranches"
            :key="branch.id"
            type="button"
            class="branch-switcher-item"
            :class="{ 'is-active': branch.id === activeBranch?.id }"
            @click="switchToBranch(branch)"
          >
            <strong>{{ branch.name }}</strong>
            <small>{{ [branch.city, branch.code].filter(Boolean).join(' · ') }}</small>
          </button>
        </div>
      </div>

      <button type="button" class="layout-topbar-action" @click="toggleDarkMode" title="Mavzu">
        <i :class="['pi', { 'pi-moon': isDarkTheme, 'pi-sun': !isDarkTheme }]"></i>
      </button>

      <button
        class="layout-topbar-menu-button layout-topbar-action"
        v-styleclass="{ selector: '@next', enterFromClass: 'hidden', enterActiveClass: 'animate-scalein', leaveToClass: 'hidden', leaveActiveClass: 'animate-fadeout', hideOnOutsideClick: true }"
      >
        <i class="pi pi-ellipsis-v"></i>
      </button>

      <div class="layout-topbar-menu hidden lg:block">
        <div class="layout-topbar-menu-content flex flex-row flex-wrap items-center">
          <button
            v-if="isImpersonating"
            @click="returnToAdmin"
            type="button"
            class="mr-3 shrink-0 rounded-full bg-orange-500 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-orange-600 flex items-center gap-2"
            title="Admin hisobiga qaytish"
          >
            <i class="pi pi-arrow-left text-sm"></i>
            <span class="hidden xl:inline">Adminga qaytish</span>
          </button>

          <div v-if="currentUser" class="topbar-user-cluster flex items-center gap-3 min-w-0">
            <div
              class="topbar-user-avatar hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[13px] font-medium"
              aria-hidden="true"
            >
              {{ userInitials }}
            </div>
            <div class="topbar-user-meta flex min-w-0 flex-col text-left leading-tight">
              <span class="truncate text-[13px] font-medium leading-tight">
                {{ displayFullName }}
              </span>
              <span
                v-if="displayPosition"
                class="truncate text-[11px] font-medium leading-tight text-[var(--cabinet-muted)]"
              >
                {{ displayPosition }}
              </span>
              <span
                v-else-if="currentUser.nickname"
                class="truncate text-[11px] font-medium leading-tight text-[var(--cabinet-muted)]"
              >
                @{{ currentUser.nickname }}
              </span>
              <span
                v-if="isImpersonating"
                class="mt-0.5 text-[0.65rem] font-medium text-orange-700 dark:text-orange-400"
              >
                Vaqtinchalik kirish
              </span>
            </div>
            <button
              @click="logout"
              type="button"
              class="layout-topbar-action shrink-0"
              title="Chiqish"
            >
              <i class="pi pi-sign-out"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.branch-switcher-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  max-width: 220px;
  padding: 0.4rem 0.7rem;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--cabinet-ink, #0b1c30) 12%, transparent);
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 80%, transparent);
  color: var(--cabinet-ink, #0b1c30);
  font-size: 0.8rem;
  cursor: pointer;
}

.branch-switcher-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.branch-switcher-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 30;
  min-width: 220px;
  max-width: 320px;
  padding: 0.35rem;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #d7e0e8;
  box-shadow: 0 8px 24px rgba(11, 28, 48, 0.12);
}

.branch-switcher-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 0.55rem 0.7rem;
  border: 0;
  border-radius: 8px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.branch-switcher-item:hover,
.branch-switcher-item.is-active {
  background: color-mix(in srgb, var(--cabinet-mint, #c9eade) 55%, transparent);
}

.branch-switcher-item small {
  color: #5a6b78;
}

.topbar-user-cluster {
  padding: 4px 4px 4px 12px;
  margin-left: 4px;
  border-radius: var(--cabinet-radius, 16px);
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 70%, transparent);
  color: var(--cabinet-ink, #0b1c30);
}

.topbar-user-avatar {
  background: var(--cabinet-mint, #c9eade);
  color: var(--cabinet-primary, #005444);
}

@media (max-width: 991px) {
  .topbar-user-cluster {
    padding: 0;
    margin-left: 0;
    background: none;
  }
}
</style>
