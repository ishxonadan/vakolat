<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import authService from '@/service/auth.service';

const router = useRouter();

const email = ref('');
const password = ref('');
const checked = ref(false);
const showPassword = ref(false);
const submitting = ref(false);
const feedback = ref('');
const feedbackError = ref(false);

const showBranchPicker = ref(false);
const branchOptions = ref([]);
const selectedBranchId = ref('');
const dontAskAgain = ref(false);
const pendingLogin = ref(null);

const branchSelectOptions = computed(() =>
  (branchOptions.value || []).map((branch) => ({
    id: branch.id,
    label: [branch.name, [branch.city, branch.code, branch.memberIdPrefix].filter(Boolean).join(' · ')]
      .filter(Boolean)
      .join(' — '),
  })),
);

onMounted(() => {
  checked.value = localStorage.getItem('rememberMe') === 'true';
});

const enterCabinet = () => {
  localStorage.setItem('rememberMe', String(checked.value));
  router.push('/');
};

const login = async () => {
  feedback.value = '';
  feedbackError.value = false;
  submitting.value = true;
  feedback.value = "Ma'lumotlar tekshirilmoqda...";

  try {
    const result = await authService.login(email.value, password.value, checked.value);

    if (result.success && result.needsBranchPicker) {
      pendingLogin.value = {
        nickname: email.value,
        password: password.value,
        rememberMe: checked.value,
      };
      branchOptions.value = result.branches || [];
      selectedBranchId.value = branchOptions.value[0]?.id || '';
      dontAskAgain.value = false;
      showBranchPicker.value = true;
      feedback.value = 'Filialni tanlang';
      feedbackError.value = false;
      return;
    }

    if (result.success) {
      enterCabinet();
      return;
    }

    feedbackError.value = true;
    feedback.value = result.error || 'Login yoki parol noto‘g‘ri';
  } catch (error) {
    console.error('Login error:', error);
    feedbackError.value = true;
    feedback.value = 'Xatolik yuz berdi';
  } finally {
    submitting.value = false;
  }
};

const confirmBranch = async () => {
  if (!selectedBranchId.value) {
    feedbackError.value = true;
    feedback.value = 'Filial tanlang';
    return;
  }
  submitting.value = true;
  feedback.value = 'Filial tanlanmoqda...';
  feedbackError.value = false;
  try {
    const pending = pendingLogin.value || {};
    const result = await authService.selectBranch({
      nickname: pending.nickname || email.value,
      password: pending.password || password.value,
      rememberMe: pending.rememberMe ?? checked.value,
      branchId: selectedBranchId.value,
      skipBranchPrompt: dontAskAgain.value,
    });
    if (!result.success) {
      feedbackError.value = true;
      feedback.value = result.error || 'Filial tanlanmadi';
      return;
    }
    showBranchPicker.value = false;
    enterCabinet();
  } catch (error) {
    feedbackError.value = true;
    feedback.value = 'Filial tanlashda xatolik';
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div class="login-page">
    <header class="brand brand-outside">
      <img src="/logo.svg" alt="Vakolat" class="brand-logo" />
      <div class="brand-copy">
        <h1>Tizimga kirish</h1>
        <p>Tizimga kirish uchun ma'lumotlaringizni kiriting</p>
      </div>
    </header>

    <main class="login-card">
      <header class="brand brand-inside">
        <img src="/logo.svg" alt="Vakolat" class="brand-logo" />
        <div class="brand-copy">
          <h1>Tizimga kirish</h1>
          <p>Tizimga kirish uchun ma'lumotlaringizni kiriting</p>
        </div>
      </header>

      <form class="login-form" @submit.prevent="login">
        <label class="field">
          <span>Login</span>
          <div class="control">
            <i class="pi pi-user field-icon" aria-hidden="true"></i>
            <input
              v-model="email"
              type="text"
              name="login"
              autocomplete="username"
              placeholder="Login kiriting"
              required
            />
          </div>
        </label>

        <div class="field">
          <label for="password-input">Kalit so'z</label>
          <div class="control">
            <i class="pi pi-lock field-icon" aria-hidden="true"></i>
            <input
              id="password-input"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              placeholder="Kalit so'zni kiriting"
              required
            />
            <button
              type="button"
              class="toggle-password"
              :aria-label="showPassword ? 'Parolni yashirish' : 'Parolni ko\'rsatish'"
              @click="showPassword = !showPassword"
            >
              <i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <div class="form-row">
          <label class="remember">
            <input v-model="checked" type="checkbox" />
            <span>Eslab qol</span>
          </label>
          <a href="#" class="forgot" @click.prevent>Parol esdan chiqdimi?</a>
        </div>

        <button class="submit" type="submit" :disabled="submitting">
          <span>Kirish</span>
          <i class="pi pi-arrow-right" aria-hidden="true"></i>
        </button>

        <p v-if="feedback" class="feedback" :class="{ error: feedbackError }" role="status">
          {{ feedback }}
        </p>
      </form>
    </main>

    <div v-if="showBranchPicker" class="branch-modal" role="dialog" aria-modal="true" aria-label="Filial tanlash">
      <div class="branch-card">
        <h2>Filialni tanlang</h2>
        <p class="branch-hint">Qaysi filial kabinetiga kirmoqchisiz?</p>
        <label class="field branch-field">
          <span>Filial</span>
          <div class="control">
            <i class="pi pi-building field-icon" aria-hidden="true"></i>
            <select v-model="selectedBranchId" required>
              <option disabled value="">Filialni tanlang</option>
              <option v-for="opt in branchSelectOptions" :key="opt.id" :value="opt.id">
                {{ opt.label }}
              </option>
            </select>
          </div>
        </label>
        <label class="remember branch-skip">
          <input v-model="dontAskAgain" type="checkbox" />
          <span>Boshqa so'ralmasin</span>
        </label>
        <button class="submit" type="button" :disabled="submitting || !selectedBranchId" @click="confirmBranch">
          <span>Davom etish</span>
          <i class="pi pi-arrow-right" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </div>

  <footer class="login-footer">© 2026 O'zbekiston Milliy kutubxonasi</footer>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 32px 24px 80px;
  background: #f8f9ff;
  color: #0b1c30;
  font-family: Lato, sans-serif;
  position: relative;
}

.branch-modal {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(11, 28, 48, 0.45);
}

.branch-card {
  width: min(440px, 100%);
  background: #fff;
  border-radius: 24px;
  border: 1px solid #bec9c4;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.branch-card h2 {
  margin: 0;
  font-size: 1.25rem;
}

.branch-hint {
  margin: 0;
  color: #5a6b78;
  font-size: 0.95rem;
}

.branch-field {
  margin: 0;
}

.control select {
  width: 100%;
  min-height: 48px;
  padding: 12px 40px 12px 44px;
  border-radius: 12px;
  border: 1px solid #bec9c4;
  background: #fff;
  color: #0b1c30;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  appearance: none;
  cursor: pointer;
}

.control select:focus {
  outline: none;
  border-color: #005444;
  box-shadow: 0 0 0 3px rgba(0, 84, 68, 0.16);
}

.branch-field .control::after {
  content: '';
  position: absolute;
  right: 16px;
  top: 50%;
  width: 0.45rem;
  height: 0.45rem;
  border-right: 2px solid #5a6b78;
  border-bottom: 2px solid #5a6b78;
  transform: translateY(-60%) rotate(45deg);
  pointer-events: none;
}

.branch-skip {
  margin-top: 4px;
}

.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}

.brand-inside {
  display: none;
}

.brand-logo {
  width: 320px;
  height: 200px;
  object-fit: contain;
  margin: -36px 0 -28px;
}

.brand-copy {
  max-width: 280px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-copy h1 {
  margin: 0;
  font-size: 24px;
  line-height: 30px;
  font-weight: 700;
  letter-spacing: 0;
}

.brand-copy p {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: #3f4945;
}

.login-card {
  width: 100%;
  max-width: 440px;
  margin: auto;
  background: #fff;
  border: 1px solid #bec9c4;
  border-radius: 24px;
  padding: 24px;
  box-shadow: 0 1px 2px rgba(11, 28, 48, 0.06);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field span,
.field label {
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  letter-spacing: 0.1px;
}

.control {
  position: relative;
  display: flex;
  align-items: center;
}

.field-icon {
  position: absolute;
  left: 14px;
  color: #3f4945;
  font-size: 18px;
  pointer-events: none;
}

.control input {
  width: 100%;
  min-height: 48px;
  padding: 12px 48px 12px 44px;
  border-radius: 12px;
  border: 1px solid #bec9c4;
  background: #fff;
  color: #0b1c30;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
}

.control input::placeholder {
  color: #6f7975;
}

.control input:focus {
  outline: none;
  border-color: #005444;
  box-shadow: 0 0 0 3px rgba(0, 84, 68, 0.16);
}

.toggle-password {
  position: absolute;
  right: 6px;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: #3f4945;
  cursor: pointer;
}

.toggle-password:hover {
  background: #eff4ff;
  color: #0b1c30;
}

.toggle-password:focus-visible {
  outline: 2px solid #005444;
  outline-offset: 1px;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 4px;
}

.remember {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  cursor: pointer;
  user-select: none;
  font-size: 14px;
}

.remember input {
  width: 20px;
  height: 20px;
  accent-color: #005444;
}

.forgot {
  color: #005444;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  padding: 4px;
  border-radius: 6px;
}

.forgot:hover {
  color: #0f6e5b;
  text-decoration: underline;
}

.toggle-password .pi,
.submit .pi {
  font-size: 16px;
}

.submit {
  margin-top: 8px;
  width: 100%;
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 12px;
  background: #005444;
  color: #fff;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.submit:hover:not(:disabled) {
  background: #0f6e5b;
}

.submit:focus-visible {
  outline: 2px solid #005444;
  outline-offset: 2px;
}

.submit:active:not(:disabled) {
  transform: scale(0.99);
}

.submit:disabled {
  opacity: 0.7;
  cursor: wait;
}

.feedback {
  margin: 0;
  border-radius: 12px;
  background: #c9eade;
  color: #4d6a61;
  padding: 12px 16px;
  font-size: 12px;
  line-height: 18px;
}

.feedback.error {
  background: #ffdad6;
  color: #93000a;
}

.login-footer {
  position: relative;
  z-index: 1;
  margin-top: -56px;
  padding: 0 24px 24px;
  text-align: center;
  font-size: 12px;
  line-height: 18px;
  color: #3f4945;
}

@media (min-width: 768px) {
  .login-page {
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #eff4ff 0%, #f8f9ff 48%, #c9eade 100%);
  }

  .brand-outside {
    display: none;
  }

  .brand-inside {
    display: flex;
    gap: 8px;
    margin-bottom: 0;
  }

  .brand-inside .brand-logo {
    width: 210px;
    height: 72px;
    margin: 4px 0 0;
    object-fit: contain;
    object-view-box: inset(17% 0 25% 0);
  }

  .brand-copy h1 {
    font-size: 20px;
    line-height: 26px;
    letter-spacing: 0;
  }

  .login-card {
    margin: 0;
    padding: 12px 32px 28px;
    box-shadow: 0 8px 24px rgba(11, 28, 48, 0.08);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
}
</style>
