import { createRouter, createWebHistory } from 'vue-router'

import LoginPage from '@/modules/auth/view/LoginPage.vue'
import RegisterPage from '@/modules/auth/view/RegisterPage.vue'
import MasterSection from '@/layouts/MasterSection.vue'
import Dashboard from '@/modules/dashboard/components/Dashboard.vue'
import User from '@/modules/users/components/User.vue'
import Role from '@/modules/roles/views/RolePage.vue'
import  Category from "@/modules/category/pages/CategoryPage.vue";
import Product from "@/modules/product/pages/ProductPage.vue";
import Stock from "@/modules/stock/pages/StockPage.vue";
import StockImport from "@/modules/stock/pages/StockImportPage.vue";
import ProductDetail from "@/modules/product/pages/ProductDetailPage.vue";





const routes = [
  {
    path: '/login',
    component: LoginPage,
    meta: { guest: true }
  },
  {
    path: '/register',
    component: RegisterPage,
    meta: { guest: true }
  },
  {
    path: '/',
    component: MasterSection,
    meta: { requiresAuth: true },
    children: [
      { path: '', component: Dashboard },
      { path: 'dashboard', component: Dashboard },
      { path: 'role', component: Role },
      { path: 'user', component: User },
      { path: 'category', component : Category},
      { path : 'product', component : Product},
      { path : 'stock', component : Stock},
      { path : 'stock_import', component : StockImport},
      { path : 'product_detail', component : ProductDetail},
    ]
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem('access_token')

  if (to.meta.guest && token) {
    return next('/dashboard')
  }

  if (to.meta.requiresAuth && !token) {
    return next('/login')
  }

  next()
})

export default router
