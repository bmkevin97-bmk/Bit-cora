import { createRouter, createWebHistory } from 'vue-router'
import { authService } from '../services/authService'
import Bitacora from '../components/bitacora/bitacora.vue'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: Dashboard
  },
  { path: '/', name: 'menu', component: Bitacora },
  { path: '/entrada', name: 'entrada', component: Bitacora },
  { path: '/salida', name: 'salida', component: Bitacora },
  { path: '/bitacora', name: 'bitacora', component: Bitacora },
  { path: '/reporte', name: 'reporte', component: Bitacora },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

export const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, _from, next) => {
  const isAuthenticated = authService.isAuthenticated()

  if (to.name !== 'login' && !isAuthenticated) {
    next({ name: 'login' })
  } else {
    next()
  }
})
