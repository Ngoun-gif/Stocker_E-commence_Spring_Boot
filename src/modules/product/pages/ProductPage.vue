<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import Swal from "sweetalert2"

import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  FolderIcon,
} from "@heroicons/vue/24/outline"
import {
  SquarePen,
  Trash2,
  PackagePlus,
  Upload,
  X,
} from "lucide-vue-next"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImage,
} from "@/modules/product/service/productService"

import { fetchCategories } from "@/modules/category/service/categoryService"
import type { Category } from "@/modules/category/types/category"
import type { Product, ProductReq } from "@/modules/product/types/product"

// ======================
// IMAGE HANDLER — FIXED
// ======================

const backendBase = import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:8081/"

function backendImage(path: string | null) {
  if (!path) return null
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  return backendBase + path
}



// ==========================
// STATE
// ==========================

const products = ref<Product[]>([])
const categories = ref<Category[]>([])

const loading = ref(true)
const error = ref<string | null>(null)

const searchQuery = ref("")
const currentPage = ref(1)
const itemsPerPage = ref(10)

const showCreateModal = ref(false)
const showEditModal = ref(false)
const currentEditing = ref<Product | null>(null)

// Image upload states
const uploadingImage = ref(false)
const selectedImage = ref<File | null>(null)
const imagePreview = ref<string | null>(null)

// Product form states
const creating = ref<ProductReq>({
  title: "",
  description: "",
  price: 0,
  image: null,
  categoryId: null,
})

const editing = ref<ProductReq>({
  title: "",
  description: "",
  price: 0,
  image: null,
  categoryId: null,
})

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
    Math.ceil(filtered.value.length / itemsPerPage.value),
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

    // Process product images to ensure full URLs
    products.value = productList.map(product => ({
      ...product,
      image: backendImage(product.image)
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
// MODALS
// ==========================

function openCreateModal() {
  creating.value = {
    title: "",
    price: 0,
    description: "",
    image: null,
    categoryId: null,
  }
  selectedImage.value = null
  imagePreview.value = null
  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
  resetImageState()
}

function openEditModal(product: Product) {
  currentEditing.value = product

  // Find matching category by name
  const cat = categories.value.find((c) => c.name === product.category) || null

  editing.value = {
    title: product.title,
    price: product.price,
    description: product.description,
    image: product.image,
    categoryId: cat ? cat.id : null,
  }

  imagePreview.value = product.image || null
  selectedImage.value = null
  showEditModal.value = true
}

function closeEditModal() {
  showEditModal.value = false
  currentEditing.value = null
  resetImageState()
}

function resetImageState() {
  selectedImage.value = null
  imagePreview.value = null
  // Reset file inputs
  const fileInputs = document.querySelectorAll('input[type="file"]') as NodeListOf<HTMLInputElement>
  fileInputs.forEach(input => {
    input.value = ""
  })
}

// ==========================
// IMAGE UPLOAD
// ==========================

function handleImageSelect(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (!file) return

  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
  if (!allowedTypes.includes(file.type)) {
    Swal.fire(
        "Error",
        "Please select a valid image file (PNG, JPG, JPEG, WEBP)",
        "error",
    )
    target.value = ""
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    Swal.fire("Error", "Image size should be less than 5MB", "error")
    target.value = ""
    return
  }

  selectedImage.value = file
  imagePreview.value = URL.createObjectURL(file)
}

function removeImage() {
  selectedImage.value = null
  imagePreview.value = null

  // Clear the file input
  const activeModal = showCreateModal.value ? "create" : "edit"
  const inputId = activeModal === "create" ? "image-upload" : "image-upload-edit"
  const input = document.getElementById(inputId) as HTMLInputElement
  if (input) input.value = ""
}

async function uploadSelectedImage(): Promise<string | null> {
  if (!selectedImage.value) return null

  try {
    uploadingImage.value = true
    const imageUrl = await uploadImage(selectedImage.value)
    return imageUrl
  } catch (error) {
    console.error("Image upload failed:", error)
    Swal.fire("Error", "Failed to upload image", "error")
    return null
  } finally {
    uploadingImage.value = false
  }
}

// ==========================
// FORM VALIDATION
// ==========================

function validateProductForm(product: ProductReq): boolean {
  if (!product.title?.trim()) {
    Swal.fire("Error", "Please enter a product title", "error")
    return false
  }

  if (!product.price || product.price <= 0) {
    Swal.fire("Error", "Please enter a valid price", "error")
    return false
  }

  if (!product.categoryId) {
    Swal.fire("Error", "Please select a category", "error")
    return false
  }

  return true
}

// ==========================
// CRUD HANDLERS
// ==========================

async function handleCreate() {
  try {
    if (!validateProductForm(creating.value)) return

    let imageUrl = creating.value.image
    if (selectedImage.value) {
      imageUrl = await uploadSelectedImage()
      if (!imageUrl) return
    }

    const payload: ProductReq = {
      title: creating.value.title.trim(),
      description: creating.value.description?.trim() || "",
      price: Number(creating.value.price),
      image: imageUrl,
      categoryId: creating.value.categoryId,
    }

    const created = await createProduct(payload)
    // Ensure the new product has proper image URL
    products.value.unshift({
      ...created,
      image: backendImage(created.image)
    })

    Swal.fire({
      icon: "success",
      title: "Product created",
      timer: 1500,
      showConfirmButton: false,
    })

    closeCreateModal()
    currentPage.value = 1
  } catch (err) {
    console.error("Create product failed:", err)
    Swal.fire("Error", "Failed to create product", "error")
  }
}

async function handleUpdate() {
  if (!currentEditing.value) return

  try {
    if (!validateProductForm(editing.value)) return

    let imageUrl = editing.value.image
    if (selectedImage.value) {
      imageUrl = await uploadSelectedImage()
      if (!imageUrl) return
    }

    const payload: ProductReq = {
      title: editing.value.title.trim(),
      description: editing.value.description?.trim() || "",
      price: Number(editing.value.price),
      image: imageUrl,
      categoryId: editing.value.categoryId,
    }

    const updated = await updateProduct(currentEditing.value.id, payload)

    const index = products.value.findIndex(
        (p) => p.id === currentEditing.value?.id,
    )
    if (index !== -1) {
      products.value.splice(index, 1, {
        ...updated,
        image: backendImage(updated.image)
      })
    }

    Swal.fire({
      icon: "success",
      title: "Product updated",
      timer: 1500,
      showConfirmButton: false,
    })

    closeEditModal()
  } catch (err) {
    console.error("Update product failed:", err)
    Swal.fire("Error", "Failed to update product", "error")
  }
}

async function confirmDelete(product: Product) {
  const confirmRes = await Swal.fire({
    title: "Delete product?",
    text: `Product "${product.title}" will be removed. This action cannot be undone.`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#d33",
    cancelButtonColor: "#3085d6",
    confirmButtonText: "Yes, delete it!",
  })

  if (!confirmRes.isConfirmed) return

  try {
    await deleteProduct(product.id)
    products.value = products.value.filter((p) => p.id !== product.id)

    Swal.fire("Deleted!", "Product has been removed.", "success")

    if (paginated.value.length === 0 && currentPage.value > 1) {
      currentPage.value--
    }
  } catch (err) {
    console.error("Delete product failed:", err)
    Swal.fire("Error", "Failed to delete product", "error")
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

onMounted(() => loadData())
</script>

<template>
  <div class="p-3 space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold">Product Management</h1>
      <p class="text-gray-500">Manage products</p>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
      {{ error }}
    </div>

    <!-- Search + New -->
    <div class="flex justify-between items-center">
      <div class="relative w-72">
        <Input
            v-model="searchQuery"
            placeholder="Search products..."
            @input="currentPage = 1"
            class="pl-10"
        />
        <MagnifyingGlassIcon
            class="h-5 w-5 text-gray-400 absolute left-3 top-2.5"
        />
      </div>

      <Button @click="openCreateModal">
        <PackagePlus class="w-4 h-4 mr-2" />
        New Product
      </Button>
    </div>

    <!-- Table -->
    <div
        class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700"
    >
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            ID
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Title
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Price
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Description
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Image
          </th>
          <th
              class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Category
          </th>
          <th
              class="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            Actions
          </th>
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
              {{ searchQuery ? 'No products found matching your search' : 'No products found' }}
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
          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            {{ index + 1 + (currentPage - 1) * itemsPerPage }}
          </td>
          <td
              class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100"
          >
            {{ product.title }}
          </td>
          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            ${{ product.price.toFixed(2) }}
          </td>
          <td
              class="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 max-w-xs truncate"
              :title="product.description"
          >
            {{ product.description || 'No description' }}
          </td>
          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            <img
                v-if="product.image"
                :src="product.image"
                :alt="product.title"
                class="h-10 w-10 object-cover rounded"
            />
            <span v-else class="text-gray-400 text-sm">No image</span>
          </td>
          <td
              class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
          >
            {{ product.category || 'Uncategorized' }}
          </td>
          <td
              class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2"
          >
            <button
                @click="openEditModal(product)"
                class="inline-flex items-center px-3 py-1 rounded-md bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-200 dark:hover:bg-yellow-800/50 transition-colors duration-200"
            >
              <SquarePen class="h-4 w-4 mr-1" />
              Edit
            </button>
            <button
                @click="confirmDelete(product)"
                class="inline-flex items-center px-3 py-1 rounded-md bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800/50 transition-colors duration-200"
            >
              <Trash2 class="h-4 w-4 mr-1" />
              Delete
            </button>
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

    <!-- CREATE MODAL -->
    <Dialog :open="showCreateModal" @update:open="(val) => !val && closeCreateModal()">
      <DialogContent class="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Product</DialogTitle>
          <DialogDescription>
            Add a new product with title, price, category and optional image.
          </DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="create-title" class="text-right">Title</Label>
            <Input id="create-title" v-model="creating.title" class="col-span-3" />
          </div>

          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="create-price" class="text-right">Price</Label>
            <Input id="create-price" v-model="creating.price" type="number" min="0" step="0.01" class="col-span-3" />
          </div>

          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="create-description" class="text-right">Description</Label>
            <Input id="create-description" v-model="creating.description" class="col-span-3" />
          </div>

          <!-- Image Upload -->
          <div class="grid grid-cols-4 items-start gap-4">
            <Label class="text-right pt-2">Image</Label>
            <div class="col-span-3 space-y-4">
              <div v-if="imagePreview" class="flex items-center space-x-4">
                <img
                    :src="imagePreview"
                    alt="Preview"
                    class="h-20 w-20 object-cover rounded border"
                />
                <Button
                    @click="removeImage"
                    variant="outline"
                    size="sm"
                    class="text-red-600"
                >
                  <X class="h-4 w-4 mr-1" />
                  Remove
                </Button>
              </div>

              <div class="flex items-center space-x-4">
                <Label
                    for="image-upload"
                    class="cursor-pointer border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
                >
                  <Upload class="h-6 w-6 mx-auto mb-2 text-gray-400" />
                  <p class="text-sm text-gray-600 dark:text-gray-400">
                    Click to upload image
                  </p>
                  <p class="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    PNG, JPG, JPEG, WEBP up to 5MB
                  </p>
                </Label>
                <Input
                    id="image-upload"
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    @change="handleImageSelect"
                    class="hidden"
                />
              </div>
            </div>
          </div>

          <!-- Category Select -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="create-category" class="text-right">Category</Label>
            <div class="col-span-3">
              <Select
                  v-model="creating.categoryId"
              >
                <SelectTrigger id="create-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Categories</SelectLabel>
                    <SelectItem
                        v-for="cat in categories"
                        :key="cat.id"
                        :value="cat.id"
                    >
                      {{ cat.name }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="closeCreateModal">Cancel</Button>
          <Button @click="handleCreate" :disabled="uploadingImage">
            <ArrowPathIcon
                v-if="uploadingImage"
                class="animate-spin h-4 w-4 mr-2"
            />
            {{ uploadingImage ? "Uploading..." : "Create" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- EDIT MODAL -->
    <Dialog :open="showEditModal" @update:open="(val) => !val && closeEditModal()">
      <DialogContent class="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>
            Update product details or change its image and category.
          </DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="edit-title" class="text-right">Title</Label>
            <Input id="edit-title" v-model="editing.title" class="col-span-3" />
          </div>

          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="edit-price" class="text-right">Price</Label>
            <Input id="edit-price" v-model="editing.price" type="number" min="0" step="0.01" class="col-span-3" />
          </div>

          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="edit-description" class="text-right">Description</Label>
            <Input id="edit-description" v-model="editing.description" class="col-span-3" />
          </div>

          <!-- Image Upload -->
          <div class="grid grid-cols-4 items-start gap-4">
            <Label class="text-right pt-2">Image</Label>
            <div class="col-span-3 space-y-4">
              <div v-if="imagePreview" class="flex items-center space-x-4">
                <img
                    :src="imagePreview"
                    alt="Preview"
                    class="h-20 w-20 object-cover rounded border"
                />
                <Button
                    @click="removeImage"
                    variant="outline"
                    size="sm"
                    class="text-red-600"
                >
                  <X class="h-4 w-4 mr-1" />
                  Remove
                </Button>
              </div>

              <div class="flex items-center space-x-4">
                <Label
                    for="image-upload-edit"
                    class="cursor-pointer border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
                >
                  <Upload class="h-6 w-6 mx-auto mb-2 text-gray-400" />
                  <p class="text-sm text-gray-600 dark:text-gray-400">
                    {{ imagePreview ? "Change image" : "Upload image" }}
                  </p>
                  <p class="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    PNG, JPG, JPEG, WEBP up to 5MB
                  </p>
                </Label>
                <Input
                    id="image-upload-edit"
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    @change="handleImageSelect"
                    class="hidden"
                />
              </div>
            </div>
          </div>

          <!-- Category Select -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="edit-category" class="text-right">Category</Label>
            <div class="col-span-3">
              <Select
                  v-model="editing.categoryId"
              >
                <SelectTrigger id="edit-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Categories</SelectLabel>
                    <SelectItem
                        v-for="cat in categories"
                        :key="cat.id"
                        :value="cat.id"
                    >
                      {{ cat.name }}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="closeEditModal">Cancel</Button>
          <Button @click="handleUpdate" :disabled="uploadingImage">
            <ArrowPathIcon
                v-if="uploadingImage"
                class="animate-spin h-4 w-4 mr-2"
            />
            {{ uploadingImage ? "Uploading..." : "Save" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
</style>