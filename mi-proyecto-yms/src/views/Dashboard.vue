<template>
  <div class="dashboard-vehicular">
    <Bitacora />
  </div>
</template>

<script setup lang="ts">
import Bitacora from '../components/bitacora/bitacora.vue'
</script>

<style scoped>
.dashboard-vehicular {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
}
</style>
