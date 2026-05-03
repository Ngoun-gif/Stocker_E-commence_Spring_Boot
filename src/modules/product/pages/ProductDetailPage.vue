<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import Swal from "sweetalert2"

import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  FolderIcon,
} from "@heroicons/vue/24/outline"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import {
  fetchProducts,
} from "@/modules/product/service/productService"

import { fetchCategories } from "@/modules/category/service/categoryService"
import type { Category } from "@/modules/category/types/category"
import type { ProductDetail } from "@/modules/product/types/productDetail"

// ======================
// IMAGE HANDLER
// ======================

const backendBase = import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:8081/api"

function backendImage(path: string | null) {
  if (!path) return null
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return backendBase + path
}

// ==========================
// STATE
// ==========================

const products = ref<ProductDetail[]>([])
const categories = ref<Category[]>([])

const loading = ref(true)
const error = ref<string | null>(null)

const searchQuery = ref("")
const currentPage = ref(1)
const itemsPerPage = ref(10)

// ==========================
// COMPUTED
// ==========================

const filtered = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return products.value
      .filter((p) => p.title.toLowerCase().includes(q))
      .sort((a, b) => a.id - b.id)
})

const paginated = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filtered.value.slice(start, start + itemsPerPage.value)
})

const totalPages = computed(() =>
    Math.ceil(filtered.value.length / itemsPerPage.value)
)

// ==========================
// API LOAD
// ==========================

async function loadData() {
  loading.value = true
  error.value = null
  try {
    const [productList, categoryList] = await Promise.all([
      fetchProducts(),
      fetchCategories(),
    ])

    products.value = productList.map(product => ({
      ...product,
      image: backendImage(product.image),
    }))

    categories.value = categoryList
  } catch (err) {
    console.error("Failed to load data:", err)
    error.value = "Failed to load products or categories."
    Swal.fire("Error", "Failed to load data", "error")
  } finally {
    loading.value = false
  }
}

// ==========================
// PAGINATION
// ==========================

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
  }
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

// ==========================
// STOCK STATUS BADGE
// ==========================

function getStockStatus(stockQuantity: number, outOfStock: boolean) {
  if (outOfStock) {
    return { text: "Out of Stock", class: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" }
  }
  if (stockQuantity === 0) {
    return { text: "No Stock", class: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" }
  }
  if (stockQuantity <= 10) {
    return { text: `Low Stock (${stockQuantity})`, class: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300" }
  }
  return { text: `In Stock (${stockQuantity})`, class: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" }
}

onMounted(() => loadData())
</script>

<template>
  <div class="p-3 space-y-6">
    <div>
      <h1 class="text-2xl font-bold">Product Detail</h1>
      <p class="text-gray-500">View all products</p>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
      {{ error }}
    </div>

    <!-- Search Only -->
    <div class="flex justify-between items-center">
      <div class="relative w-72">
        <Input
            v-model="searchQuery"
            placeholder="Search products..."
            @input="currentPage = 1"
            class="pl-10"
        />
        <MagnifyingGlassIcon class="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
      </div>
    </div>

    <!-- Table -->
    <div
        class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700"
    >
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Title</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Price</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stock</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Image</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
        </tr>
        </thead>

        <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
        <!-- Loading -->
        <tr v-if="loading">
          <td colspan="7" class="p-6 text-center">
            <ArrowPathIcon class="animate-spin h-5 w-5 mx-auto" />
            <p class="mt-2 text-sm text-gray-500">Loading products...</p>
          </td>
        </tr>

        <!-- Empty -->
        <tr v-else-if="filtered.length === 0">
          <td colspan="7" class="p-6 text-center">
            <FolderIcon class="h-10 w-10 mx-auto opacity-40" />
            <p class="mt-2 text-gray-500 dark:text-gray-400">
              {{ searchQuery ? 'No products found' : 'No products available' }}
            </p>
          </td>
        </tr>

        <!-- Rows -->
        <tr
            v-else
            v-for="(product, index) in paginated"
            :key="product.id"
            class="hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <td class="px-6 py-4">{{ index + 1 + (currentPage - 1) * itemsPerPage }}</td>
          <td class="px-6 py-4">{{ product.title }}</td>
          <td class="px-6 py-4">${{ product.price.toFixed(2) }}</td>
          <td class="px-6 py-4">
              <span
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  :class="getStockStatus(product.stockQuantity, product.outOfStock).class"
              >
                {{ getStockStatus(product.stockQuantity, product.outOfStock).text }}
              </span>
          </td>
          <td class="px-6 py-4 truncate max-w-xs" :title="product.description">
            {{ product.description }}
          </td>
          <td class="px-6 py-4">
            <img
                v-if="product.image"
                :src="product.image"
                class="h-10 w-10 object-cover rounded"
            />
            <span v-else class="text-gray-400 text-sm">No image</span>
          </td>
          <td class="px-6 py-4">{{ product.category }}</td>
        </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div
          v-if="!loading && filtered.length > 0"
          class="bg-white dark:bg-gray-900 px-4 py-3 border-t border-gray-200 dark:border-gray-700"
      >
        <div class="flex items-center justify-between">
          <div class="text-sm">
            Showing
            {{ (currentPage - 1) * itemsPerPage + 1 }}
            to
            {{ Math.min(currentPage * itemsPerPage, filtered.length) }}
            of
            {{ filtered.length }}
            results
          </div>

          <div class="flex items-center space-x-2">
            <Button variant="outline" size="sm" @click="prevPage" :disabled="currentPage === 1">
              Previous
            </Button>

            <div class="flex items-center space-x-1">
              <button
                  v-for="page in totalPages"
                  :key="page"
                  @click="goToPage(page)"
                  class="px-3 py-1 rounded text-sm"
                  :class="page === currentPage
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'"
              >
                {{ page }}
              </button>
            </div>

            <Button variant="outline" size="sm" @click="nextPage" :disabled="currentPage === totalPages">
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
