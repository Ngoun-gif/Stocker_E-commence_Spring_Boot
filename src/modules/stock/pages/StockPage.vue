<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import Swal from "sweetalert2"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  FolderIcon,
} from "@heroicons/vue/24/outline"

import { fetchProducts } from "@/modules/product/service/productService"
import { setStock } from "@/modules/stock/service/stockService"
import type { Product } from "@/modules/product/types/product"

// ======================
// IMAGE HANDLER
// ======================

const backendBase = import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:8081/api"

// Convert backend path "/uploads/products/xxx.jpg" → full URL
function backendImage(path: string | null) {
  if (!path) return null

  // Already full url?
  if (path.startsWith("http://") || path.startsWith("https://")) return path

  return backendBase + path
}

// ------------------------------
// STATE
// ------------------------------
const products = ref<Product[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const searchQuery = ref("")
const currentPage = ref(1)
const itemsPerPage = ref(10)

const showEditModal = ref(false)
const editingProduct = ref<Product | null>(null)
const newQuantity = ref<number>(0)

// ------------------------------
// LOAD DATA (using products instead of stocks)
// ------------------------------
async function loadData() {
  loading.value = true
  error.value = null

  try {
    // Load all products (each already contains stockQuantity + outOfStock)
    const productList = await fetchProducts()

    // Process image URL
    products.value = productList.map(p => ({
      ...p,
      image: backendImage(p.image),
    }))
  } catch (err) {
    console.error("Failed to load products:", err)
    error.value = "Failed to load product list"
    Swal.fire("Error", "Failed to load stock data", "error")
  } finally {
    loading.value = false
  }
}

// ------------------------------
// SEARCH & PAGINATION
// ------------------------------
const filtered = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return products.value.filter(
      (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
  )
})

const totalPages = computed(() =>
    Math.ceil(filtered.value.length / itemsPerPage.value)
)

const paginated = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filtered.value.slice(start, start + itemsPerPage.value)
})

function nextPage() {
  if (currentPage.value < totalPages.value) currentPage.value++
}

function prevPage() {
  if (currentPage.value > 1) currentPage.value--
}

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) currentPage.value = page
}

// ------------------------------
// EDIT STOCK
// ------------------------------
function openEdit(product: Product) {
  editingProduct.value = product
  newQuantity.value = product.stockQuantity || 0
  showEditModal.value = true
}

function closeEdit() {
  showEditModal.value = false
  editingProduct.value = null
  newQuantity.value = 0
}

async function saveStock() {
  if (!editingProduct.value) return

  try {
    // Validate quantity
    if (newQuantity.value < 0) {
      Swal.fire("Error", "Quantity cannot be negative", "error")
      return
    }

    // Update stock via stock service
    await setStock(editingProduct.value.id, newQuantity.value)

    // Update local state
    const index = products.value.findIndex(
        (p) => p.id === editingProduct.value?.id
    )
    if (index !== -1) {
      products.value[index] = {
        ...products.value[index],
        stockQuantity: newQuantity.value,
        outOfStock: newQuantity.value === 0
      }
    }

    Swal.fire({
      icon: "success",
      title: "Stock updated",
      text: "Stock quantity has been updated successfully",
      timer: 1500,
      showConfirmButton: false,
    })
    closeEdit()
  } catch (err) {
    console.error("Update stock failed:", err)
    Swal.fire("Error", "Failed to update stock", "error")
  }
}

onMounted(loadData)
</script>

<template>
  <div class="p-4 space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold">Stock Management</h1>
      <p class="text-gray-500">Check stock levels & update inventory</p>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
      {{ error }}
    </div>

    <!-- Search -->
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
    <div class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Product
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Image
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Category
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Price
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Quantity
          </th>
          <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
            Actions
          </th>
        </tr>
        </thead>

        <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
        <!-- Loading -->
        <tr v-if="loading">
          <td colspan="6" class="p-6 text-center">
            <ArrowPathIcon class="animate-spin h-5 w-5 mx-auto" />
            <p class="mt-2 text-sm text-gray-500">Loading stock data...</p>
          </td>
        </tr>

        <!-- Empty -->
        <tr v-else-if="filtered.length === 0">
          <td colspan="6" class="p-6 text-center">
            <FolderIcon class="h-10 w-10 mx-auto opacity-40" />
            <p class="mt-2 text-gray-500 dark:text-gray-400">
              {{ searchQuery ? 'No products found matching your search' : 'No products available' }}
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
          <td class="px-6 py-4 whitespace-nowrap">
            <div>
              <p class="font-medium text-sm text-gray-900 dark:text-gray-100">{{ product.title }}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate max-w-xs">
                {{ product.description || 'No description' }}
              </p>
            </div>
          </td>

          <!-- Product Image -->
          <td class="px-6 py-4 whitespace-nowrap">
            <img
                v-if="product.image"
                :src="product.image"
                :alt="product.title"
                class="h-12 w-12 object-cover rounded border"
            />
            <span v-else class="text-gray-400 text-sm">No image</span>
          </td>

          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
            {{ product.category || 'Uncategorized' }}
          </td>

          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
            ${{ product.price.toFixed(2) }}
          </td>

          <!-- Quantity Badge -->
          <td class="px-6 py-4 whitespace-nowrap">
              <span
                  class="px-3 py-1 rounded-full text-xs font-semibold"
                  :class="(product.stockQuantity || 0) > 10
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-200'
                    : (product.stockQuantity || 0) > 0
                    ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-200'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-200'"
              >
                {{ product.stockQuantity || 0 }}
                <span class="ml-1">
                  {{ (product.stockQuantity || 0) > 10 ? '✓' : (product.stockQuantity || 0) > 0 ? '⚠' : '✗' }}
                </span>
              </span>
          </td>

          <!-- Actions -->
          <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
            <Button
                size="sm"
                @click="openEdit(product)"
                class="bg-yellow-100 hover:bg-yellow-200 text-yellow-700 dark:bg-yellow-900/30 dark:hover:bg-yellow-800/50 dark:text-yellow-200 transition-colors duration-200"
            >
              Update Stock
            </Button>
          </td>
        </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div
          v-if="!loading && filtered.length > 0"
          class="bg-white dark:bg-gray-900 px-4 py-3 border-t border-gray-200 dark:border-gray-700"
      >
        <div class="flex items-center justify-between">
          <div class="text-sm text-gray-700 dark:text-gray-300">
            Showing
            {{ (currentPage - 1) * itemsPerPage + 1 }}
            to
            {{ Math.min(currentPage * itemsPerPage, filtered.length) }}
            of
            {{ filtered.length }}
            results
          </div>
          <div class="flex items-center space-x-2">
            <Button
                variant="outline"
                size="sm"
                @click="prevPage"
                :disabled="currentPage === 1"
            >
              Previous
            </Button>
            <div class="flex items-center space-x-1">
              <button
                  v-for="page in totalPages"
                  :key="page"
                  @click="goToPage(page)"
                  class="px-3 py-1 text-sm rounded-md transition-colors duration-200"
                  :class="page === currentPage
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'"
              >
                {{ page }}
              </button>
            </div>
            <Button
                variant="outline"
                size="sm"
                @click="nextPage"
                :disabled="currentPage === totalPages"
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>

    <!-- EDIT MODAL -->
    <div
        v-if="showEditModal"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        @click.self="closeEdit"
    >
      <div class="bg-white dark:bg-gray-800 rounded-lg p-6 w-96 max-w-full shadow-lg">
        <h2 class="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Update Stock</h2>

        <div class="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p class="font-medium text-gray-900 dark:text-gray-100">{{ editingProduct?.title }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Category: {{ editingProduct?.category }}
          </p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Current stock: <span class="font-semibold">{{ editingProduct?.stockQuantity || 0 }}</span>
          </p>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            Status:
            <span :class="(editingProduct?.stockQuantity || 0) > 0 ? 'text-green-600' : 'text-red-600'">
              {{ (editingProduct?.stockQuantity || 0) > 0 ? 'In Stock' : 'Out of Stock' }}
            </span>
          </p>
        </div>

        <div class="space-y-4">
          <div>
            <Label for="stock-quantity" class="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              New Quantity
            </Label>
            <Input
                id="stock-quantity"
                type="number"
                v-model.number="newQuantity"
                min="0"
                class="w-full"
            />
            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Enter the new stock quantity (0 = out of stock)
            </p>
          </div>
        </div>

        <div class="mt-6 flex justify-end space-x-2">
          <Button variant="outline" @click="closeEdit">Cancel</Button>
          <Button
              @click="saveStock"
              :disabled="newQuantity < 0"
              class="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Update Stock
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped></style>