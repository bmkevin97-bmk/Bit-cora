<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { login, loading, error, clearError } = useAuth()

const form = reactive({
  email: '',
  password: ''
})

const errors = reactive({
  email: '',
  password: ''
})

function validateEmail(email: string): string {
  if (!email.trim()) return 'El usuario es obligatorio.'
  return ''
}

function validatePassword(password: string): string {
  if (!password) return 'La contraseña es obligatoria.'
  return ''
}

function validateForm(): boolean {
  errors.email = validateEmail(form.email)
  errors.password = validatePassword(form.password)
  return !errors.email && !errors.password
}

async function handleSubmit(): Promise<void> {
  clearError()
  if (!validateForm()) return

  const ok = await login({ email: form.email, password: form.password })
  if (ok) router.replace('/')
}
</script>

<template>
  <div class="login-wrapper">
    <form class="login-card" @submit.prevent="handleSubmit" novalidate>
      <h1 class="login-title">Iniciar Sesión</h1>

      <div class="field">
        <label for="email"></label>
        <input
          id="email"
          v-model="form.email"
          type="text"
          autocomplete="username"
          placeholder="Usuario"
          :class="{ 'input-error': errors.email }"
          @input="errors.email = ''"
        />
        <p v-if="errors.email" class="error-msg">{{ errors.email }}</p>
      </div>

      <div class="field">
        <label for="password"></label>
        <input
          id="password"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          placeholder="Contraseña"
          :class="{ 'input-error': errors.password }"
          @input="errors.password = ''"
        />
        <p v-if="errors.password" class="error-msg">{{ errors.password }}</p>
      </div>

      <p v-if="error" class="error-msg error-api">{{ error }}</p>

      <button type="submit" class="btn-submit" :disabled="loading">
        <span v-if="loading" class="spinner"></span>
        <span v-if="loading">Ingresando...</span>
        <span v-else>Ingresar</span>
      </button>
        <!--<p class="login-hint">
        Test: <strong>icab</strong> / <strong>icab8</strong>
      </p>-->
    </form>
  </div>
</template>

<style scoped>
.login-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100svh;
  padding: 24px;
  box-sizing: border-box;
  background: linear-gradient(#9AC27C);
}

.login-card {
  background: #ffffff;
  border: 1px solid #c8e6c9;
  border-radius: 12px;
  padding: 40px 32px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.15);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.login-title {
  font-size: 28px;
  margin: 0 0 8px;
  text-align: center;
  color: #2e7d32;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}

.field label {
  font-size: 14px;
  font-weight: 500;
  color: #2e7d32;
}

.field input {
  padding: 10px 14px;
  border: 2px solid #c8e6c9;
  border-radius: 8px;
  font-size: 15px;
  font-family: var(--sans);
  background: #ffffff;
  color: #333;
  outline: none;
  transition: border-color 0.2s;
}

.field input:focus {
  border-color: #4CD137;
}

.field input.input-error {
  border-color: #e53e3e;
}

.error-msg {
  color: #e53e3e;
  font-size: 13px;
  margin: 0;
}

.error-api {
  text-align: center;
  padding: 8px 12px;
  background: rgba(229, 62, 62, 0.08);
  border-radius: 6px;
}

.btn-submit {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  background: #4CD137;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  font-family: var(--sans);
  cursor: pointer;
  transition: opacity 0.2s;
}

.btn-submit:hover:not(:disabled) {
  opacity: 0.85;
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.login-hint {
  text-align: center;
  font-size: 13px;
  color: #6d8363;
  margin: 0;
}
</style>
