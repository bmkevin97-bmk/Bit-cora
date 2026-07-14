<template>
  <div class="app-root">
    <!-- DIÁLOGO CONFIRMAR CERRAR SESIÓN -->
    <div v-if="mostrarDialogo" class="modal-overlay" @click.self="cancelar">
      <div class="modal-box">
        <p class="modal-mensaje">¿Estás seguro de que deseas cerrar sesión?</p>
        <p class="modal-submensaje">Se cerrará tu sesión actual y deberás iniciar sesión nuevamente.</p>
        <div class="modal-actions">
          <button class="modal-btn modal-btn-si" @click="confirmar">Sí</button>
          <button class="modal-btn modal-btn-no" @click="cancelar">No</button>
        </div>
      </div>
    </div>

    <RouterView />

    <div v-if="route.path === '/'" class="app-footer">
      <button class="btn-cerrar-sesion" @click="mostrarDialogo = true">
        Cerrar Sesión
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from './composables/useAuth'

const route = useRoute()
const { logout } = useAuth()
const mostrarDialogo = ref(false)

function confirmar() {
  mostrarDialogo.value = false
  logout()
}

function cancelar() {
  mostrarDialogo.value = false
}
</script>

<style>
body {
  margin: 0;
  background: #9AC27C;
}
</style>

<style scoped>
.app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #9AC27C;
}

.app-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background: #ffffff;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding: 8px 0;
}

.footer-label {
  font-size: 11px;
  color: #000000;
  line-height: 1.25;
  margin-bottom: 6px;
}

.btn-cerrar-sesion {
  background: #000000;
  color: #ffffff;
  border: none;
  border-radius: 999px;
  padding: 8px 24px;
  font-size: 13px;
  cursor: pointer;
  display: inline-block;
  width: auto;
  line-height: 1.4;
  margin-right: 16px;
}

.btn-cerrar-sesion:hover {
  background: #333333;
}

/* Dialog styles */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(3px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-box {
  background: #1e1e1e;
  padding: 32px 36px;
  border-radius: 14px;
  text-align: center;
  color: white;
  min-width: 300px;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,255,255,0.08);
}

.modal-mensaje {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #fff;
}

.modal-submensaje {
  margin: 0 0 12px 0;
  font-size: 0.85rem;
  color: rgba(255,255,255,0.6);
  line-height: 1.4;
}

.modal-actions {
  display: flex;
  gap: 16px;
  margin-top: 8px;
}

.modal-btn {
  padding: 10px 32px;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
  min-width: 90px;
}

.modal-btn:active {
  transform: scale(0.97);
}

.modal-btn-si {
  background: #c0392b;
  color: white;
}

.modal-btn-si:hover {
  background: #e74c3c;
}

.modal-btn-no {
  background: #444;
  color: white;
}

.modal-btn-no:hover {
  background: #666;
}
</style>
