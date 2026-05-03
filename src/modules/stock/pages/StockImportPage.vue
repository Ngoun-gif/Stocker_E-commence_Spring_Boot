<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import Swal from "sweetalert2"

import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  FolderIcon,
} from "@heroicons/vue/24/outline"
import { PackagePlus } from "lucide-vue-next"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  fetchImportProducts,
  fetchImportHistory,
  createStockImport,
} from "@/modules/stock/service/stockImportService"

import type {
  StockImport,
  StockImportReq,
} from "@/modules/stock/types/stockImport"
import type { Product } from "@/modules/product/types/product"

// ------------------------------
// ENV + IMAGE HELPER
// ------------------------------
const BACKEND_BASE_URL =
    import.meta.env.VITE_BACKEND_BASE_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    ""

function backendImage(path: string | null | undefined): string | null {
  if (!path) return null
  if (path.startsWith("http")) return path
  if (path.startsWith("/uploads/")) return `${BACKEND_BASE_URL}${path}`
  return path
}

// ------------------------------
// STATE
// ------------------------------
const products = ref<Product[]>([])
const imports = ref<StockImport[]>([])

const loading = ref(false)
const error = ref<string | null>(null)

const searchQuery = ref("")
const currentPage = ref(1)
const itemsPerPage = ref(10)

const form = ref<StockImportReq>({
  productId: null,
  quantity: null,
  remark: "",
})

// ------------------------------
// COMPUTED
// ------------------------------
const filteredImports = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return imports.value

  return imports.value.filter((imp) => {
    const name = imp.product?.title?.toLowerCase() || ""
    const remark = imp.remark?.toLowerCase() || ""
    return name.includes(q) || remark.includes(q)
  })
})

const paginatedImports = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filteredImports.value.slice(start, start + itemsPerPage.value)
})

const totalPages = computed(() =>
    Math.max(1, Math.ceil(filteredImports.value.length / itemsPerPage.value) || 1)
)

// ------------------------------
// HELPERS
// ------------------------------
function formatDate(value: string): string {
  if (!value) return "-"
  return new Date(value).toLocaleString()
}

function productLabel(p: Product): string {
  return `${p.title} (ID: ${p.id})`
}

// ------------------------------
// LOAD DATA
// ------------------------------
async function loadData() {
  try {
    loading.value = true
    error.value = null

    const [productList, importList] = await Promise.all([
      fetchImportProducts(),
      fetchImportHistory(),
    ])

    products.value = productList

    imports.value = importList.map((imp) => ({
      ...imp,
      product: {
        ...imp.product,
        image: backendImage(imp.product.image),
      },
    }))
  } catch (err) {
    console.error("Failed to load import data:", err)
    error.value = "Failed to load import data"
    Swal.fire("Error", "Failed to load product import data", "error")
  } finally {
    loading.value = false
  }
}

// ------------------------------
// IMPORT HANDLER
// ------------------------------
async function handleImport() {
  if (!form.value.productId) {
    Swal.fire("Error", "Please select a product", "error")
    return
  }

  if (form.value.quantity == null || form.value.quantity <= 0) {
    Swal.fire("Error", "Quantity must be greater than 0", "error")
    return
  }

  try {
    loading.value = true

    const payload: StockImportReq = {
      productId: form.value.productId,
      quantity: Number(form.value.quantity),
      remark: form.value.remark || "",
    }

    const created = await createStockImport(payload)

    const mapped: StockImport = {
      ...created,
      product: {
        ...created.product,
        image: backendImage(created.product.image),
      },
    }

    // Put newest on top
    imports.value.unshift(mapped)

    Swal.fire({
      icon: "success",
      title: "Stock imported",
      timer: 1500,
      showConfirmButton: false,
    })

    // Reset form
    form.value = { productId: null, quantity: null, remark: "" }
  } catch (err) {
    console.error("Failed to import stock:", err)
    Swal.fire("Error", "Failed to import stock", "error")
  } finally {
    loading.value = false
  }
}

// ------------------------------
// PAGINATION
// ------------------------------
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

onMounted(() => loadData())
</script>

<template>
  <div class="p-3 space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold">Product Import</h1>
      <p class="text-gray-500">
        Import stock for products and view import history
      </p>
    </div>

    <!-- IMPORT FORM CARD -->
    <div
        class="bg-white dark:bg-gray-900 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6 space-y-4"
    >
      <div class="flex items-center justify-between mb-2">
        <h2 class="text-lg font-semibold">New Stock Import</h2>
      </div>

      <div class="grid gap-4 md:grid-cols-3">
        <!-- Product -->
        <div class="space-y-2 md:col-span-1">
          <Label>Product</Label>
          <Select
              :model-value="form.productId ? String(form.productId) : ''"
              @update:model-value="
              (val) => (form.productId = val ? Number(val) : null)
            "
          >
            <SelectTrigger>
              <SelectValue placeholder="Select product" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Products</SelectLabel>
                <SelectItem
                    v-for="p in products"
                    :key="p.id"
                    :value="String(p.id)"
                >
                  {{ productLabel(p) }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <!-- Quantity -->
        <div class="space-y-2">
          <Label>Quantity</Label>
          <Input
              v-model="form.quantity"
              type="number"
              min="1"
              placeholder="Enter quantity"
          />
        </div>

        <!-- Remark -->
        <div class="space-y-2 md:col-span-1">
          <Label>Remark</Label>
          <Input
              v-model="form.remark"
              type="text"
              placeholder="Optional note"
          />
        </div>
      </div>

      <div class="flex justify-end">
        <Button
            @click="handleImport"
            :disabled="loading"
            class="mt-2 flex items-center"
        >
          <ArrowPathIcon
              v-if="loading"
              class="animate-spin h-4 w-4 mr-2"
          />
          <PackagePlus v-else class="h-4 w-4 mr-2" />
          {{ loading ? "Processing..." : "Import Stock" }}
        </Button>
      </div>
    </div>

    <!-- HISTORY HEADER -->
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold">Import History</h2>

      <div class="relative w-72">
        <Input
            v-model="searchQuery"
            placeholder="Search by product or remark..."
            @input="currentPage = 1"
            class="pl-10"
        />
        <MagnifyingGlassIcon
            class="h-5 w-5 text-gray-400 absolute left-3 top-2.5"
        />
      </div>
    </div>

    <!-- HISTORY TABLE -->
    <div
        class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700"
    >
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            #
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Product
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Quantity
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Remark
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Date
          </th>
        </tr>
        </thead>

        <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
        <!-- Loading -->
        <tr v-if="loading && !imports.length">
          <td colspan="5" class="p-6 text-center">
            <ArrowPathIcon class="animate-spin h-5 w-5 mx-auto" />
          </td>
        </tr>

        <!-- Empty -->
        <tr v-else-if="filteredImports.length === 0">
          <td colspan="5" class="p-6 text-center">
            <FolderIcon class="h-10 w-10 mx-auto opacity-40" />
            <p class="mt-2 text-gray-500 dark:text-gray-400">
              No import history found
            </p>
          </td>
        </tr>

        <!-- Rows -->
        <tr
            v-else
            v-for="(imp, index) in paginatedImports"
            :key="imp.id"
            class="hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            {{ index + 1 + (currentPage - 1) * itemsPerPage }}
          </td>

          <td class="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div class="flex items-center space-x-3">
              <img
                  v-if="imp.product?.image"
                  :src="imp.product.image"
                  :alt="imp.product.title"
                  class="h-10 w-10 object-cover rounded"
              />
              <div>
                <div class="font-medium">
                  {{ imp.product?.title || "Unknown product" }}
                </div>
                <div class="text-xs text-gray-500">
                  ID: {{ imp.product?.id }}
                  <span v-if="imp.product?.category">
                      • {{ imp.product.category.name }}
                    </span>
                </div>
              </div>
            </div>
          </td>

          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            {{ imp.quantity }}
          </td>

          <td class="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            {{ imp.remark || "-" }}
          </td>

          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            {{ formatDate(imp.createdAt) }}
          </td>
        </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div
          v-if="filteredImports.length > 0"
          class="bg-white dark:bg-gray-900 px-4 py-3 border-t border-gray-200 dark:border-gray-700"
      >
        <div class="flex items-center justify-between">
          <div class="text-sm text-gray-700 dark:text-gray-300">
            Showing
            {{ (currentPage - 1) * itemsPerPage + 1 }}
            to
            {{
              Math.min(currentPage * itemsPerPage, filteredImports.length)
            }}
            of
            {{ filteredImports.length }}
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
                  :class="
                  page === currentPage
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                "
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
  </div>
</template>

<style scoped>
</style>
