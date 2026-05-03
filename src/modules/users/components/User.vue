<script setup lang="ts">
import { useAuthStore } from "@/modules/auth/store/auth"
const auth = useAuthStore()

import { ref, computed, onMounted } from 'vue'
import Swal from 'sweetalert2'

import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  FolderIcon
} from '@heroicons/vue/24/outline'
import {
  SquarePen,
  Trash2,
  UserPlus,
  Eye,
  EyeOff,
} from 'lucide-vue-next'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Checkbox } from "@/components/ui/checkbox"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import {
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
  uploadUserImage,
} from '@/modules/users/service/userService'

import type { User } from "@/modules/users/types/user"

// Icons
const SquarePenIcon = SquarePen
const Trash2Icon = Trash2
const UserPlusIcon = UserPlus
const EyeIcon = Eye
const EyeOffIcon = EyeOff

// =======================
// TYPES
// =======================
interface CreateUserPayload {
  username: string
  email: string
  firstname: string
  lastname: string
  phone: string
  password?: string
  active: boolean
  roles: string[]
  image?: string | null
}

interface EditUserPayload {
  username: string
  email: string
  firstname: string
  lastname: string
  phone: string
  active: boolean
  roles: string[]
  image?: string | null
}

// =======================
// IMAGE HELPER
// =======================
const backendBase = import.meta.env.VITE_BACKEND_BASE_URL?.replace(/\/$/, '') || "http://localhost:8081"

function backendImage(path?: string | null) {
  if (!path) return null
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  // Ensure path starts with slash
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${backendBase}${normalizedPath}`
}

// =======================
// STATE
// =======================
const users = ref<User[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(10)

const showCreateModal = ref(false)
const showEditModal = ref(false)
const currentEditingUser = ref<User | null>(null)

const showPassword = ref(false)

// =======================
// IMAGE UPLOAD STATE
// =======================
const selectedImage = ref<File | null>(null)
const imagePreview = ref<string | null>(null)
const uploadingImage = ref(false)

// CLEANUP IMAGE STATE
function resetImageState() {
  selectedImage.value = null
  imagePreview.value = null
}

// =======================
// NEW USER (CREATE)
// =======================
const newUser = ref<CreateUserPayload>({
  username: '',
  email: '',
  firstname: '',
  lastname: '',
  phone: '',
  password: '',
  active: true,
  roles: ['CUSTOMER'], // Keep as array for consistency
  image: null,
})

// =======================
// EDIT USER (UPDATE)
// =======================
const editingUser = ref<EditUserPayload>({
  username: '',
  email: '',
  firstname: '',
  lastname: '',
  phone: '',
  active: true,
  roles: ['CUSTOMER'],
  image: null,
})

// =======================
// FORM VALIDATION
// =======================
function validateUserForm(user: CreateUserPayload | EditUserPayload, isCreate: boolean = false): boolean {
  if (!user.username.trim()) {
    Swal.fire('Error', 'Username is required', 'error')
    return false
  }
  if (!user.email.trim()) {
    Swal.fire('Error', 'Email is required', 'error')
    return false
  }
  if (!user.firstname.trim()) {
    Swal.fire('Error', 'First name is required', 'error')
    return false
  }
  if (!user.lastname.trim()) {
    Swal.fire('Error', 'Last name is required', 'error')
    return false
  }
  if (isCreate && !user.password) {
    Swal.fire('Error', 'Password is required for new users', 'error')
    return false
  }
  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(user.email)) {
    Swal.fire('Error', 'Please enter a valid email address', 'error')
    return false
  }
  return true
}

// =======================
// FILTERED USERS
// =======================
const filteredUsers = computed(() => {
  const q = searchQuery.value.toLowerCase()

  const filtered = users.value.filter(user => {
    const roles = Array.isArray(user.roles) ? user.roles.join(" ") : ""

    return (
        user.username.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.firstname.toLowerCase().includes(q) ||
        user.lastname.toLowerCase().includes(q) ||
        user.phone?.toLowerCase().includes(q) ||
        roles.toLowerCase().includes(q) ||
        user.id.toString().includes(q)
    )
  })

  return filtered.sort((a, b) => a.id - b.id)
})

// Pagination
const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filteredUsers.value.slice(start, start + itemsPerPage.value)
})

const totalPages = computed(() => {
  return Math.ceil(filteredUsers.value.length / itemsPerPage.value)
})

// =======================
// LOAD USERS
// =======================
async function loadUsers() {
  loading.value = true
  error.value = null
  try {
    const res = await fetchUsers()
    // attach full image URLs
    users.value = res.map(u => ({
      ...u,
      image: backendImage(u.image),
    }))
  } catch (err) {
    console.error(err)
    error.value = "Failed to load users."
  } finally {
    loading.value = false
  }
}

// =======================
// IMAGE HANDLERS
// =======================
function handleImageSelect(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
  if (!allowedTypes.includes(file.type)) {
    Swal.fire("Error", "Please select PNG, JPG, JPEG or WEBP image", "error")
    ;(e.target as HTMLInputElement).value = ""
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    Swal.fire("Error", "Image size should be less than 5MB", "error")
    ;(e.target as HTMLInputElement).value = ""
    return
  }

  selectedImage.value = file
  imagePreview.value = URL.createObjectURL(file)
}

function removeImage() {
  selectedImage.value = null
  imagePreview.value = null
}

// Upload avatar and return URL (or null)
async function uploadSelectedAvatar(): Promise<string | null> {
  if (!selectedImage.value) return null

  try {
    uploadingImage.value = true
    const url = await uploadUserImage(selectedImage.value)
    return backendImage(url)
  } catch (e) {
    console.error("Avatar upload failed:", e)
    Swal.fire("Error", "Failed to upload avatar", "error")
    return null
  } finally {
    uploadingImage.value = false
  }
}

// =======================
// CREATE MODAL
// =======================
function openCreateModal() {
  newUser.value = {
    username: '',
    email: '',
    firstname: '',
    lastname: '',
    phone: '',
    password: '',
    active: true,
    roles: ['CUSTOMER'],
    image: null,
  }
  resetImageState()
  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
  resetImageState()
}

// =======================
// EDIT MODAL
// =======================
function openEditModal(user: User) {
  currentEditingUser.value = user

  editingUser.value = {
    username: user.username,
    email: user.email,
    firstname: user.firstname,
    lastname: user.lastname,
    phone: user.phone,
    active: user.active,
    roles: user.roles.length > 0 ? [...user.roles] : ['CUSTOMER'],
    image: user.image ?? null,
  }

  imagePreview.value = user.image ?? null
  selectedImage.value = null

  showEditModal.value = true
}

function closeEditModal() {
  showEditModal.value = false
  currentEditingUser.value = null
  resetImageState()
}

// =======================
// CREATE USER ACTION
// =======================
async function handleCreate() {
  // Validate form
  if (!validateUserForm(newUser.value, true)) return

  try {
    let avatarUrl: string | null = null

    if (selectedImage.value) {
      avatarUrl = await uploadSelectedAvatar()
      if (!avatarUrl) return // upload failed
    }

    const payload: Partial<User> = {
      username: newUser.value.username.trim(),
      email: newUser.value.email.trim(),
      firstname: newUser.value.firstname.trim(),
      lastname: newUser.value.lastname.trim(),
      phone: newUser.value.phone.trim(),
      active: newUser.value.active,
      image: avatarUrl,
      roles: newUser.value.roles,
      password: newUser.value.password,
    }

    const created = await createUser(payload)
    // Ensure avatar URL processed
    users.value.unshift({
      ...created,
      image: backendImage(created.image),
    })

    Swal.fire({
      position: 'top-end',
      icon: 'success',
      title: 'User created',
      timer: 1500,
      showConfirmButton: false
    })

    closeCreateModal()
    currentPage.value = 1
  } catch (err: any) {
    console.error(err)
    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: err.response?.data?.message || 'Failed to create user'
    })
  }
}

// =======================
// UPDATE USER
// =======================
async function handleUpdate() {
  if (!currentEditingUser.value) return

  // Validate form
  if (!validateUserForm(editingUser.value, false)) return

  try {
    let avatarUrl: string | null = editingUser.value.image ?? null

    if (selectedImage.value) {
      avatarUrl = await uploadSelectedAvatar()
      if (!avatarUrl) return
    }

    const payload: Partial<User> = {
      username: editingUser.value.username.trim(),
      email: editingUser.value.email.trim(),
      firstname: editingUser.value.firstname.trim(),
      lastname: editingUser.value.lastname.trim(),
      phone: editingUser.value.phone.trim(),
      active: editingUser.value.active,
      image: avatarUrl,
      roles: editingUser.value.roles,
    }

    const updated = await updateUser(currentEditingUser.value.id, payload)

    const index = users.value.findIndex(u => u.id === currentEditingUser.value?.id)
    if (index !== -1) {
      users.value.splice(index, 1, {
        ...updated,
        image: backendImage(updated.image),
      })
    }

    Swal.fire({
      icon: 'success',
      title: 'User updated',
      timer: 1500,
      showConfirmButton: false
    })

    closeEditModal()

  } catch (err: any) {
    console.error(err)
    Swal.fire({
      icon: 'error',
      title: 'Error updating user',
      text: err.response?.data?.message || 'Failed to update user'
    })
  }
}

// =======================
// DELETE
// =======================
async function confirmDelete(user: User) {
  // 🚫 Prevent deleting yourself
  if (user.id === auth.user?.id) {
    await Swal.fire({
      icon: "warning",
      title: "Not Allowed",
      text: "You cannot delete your own account while logged in.",
      showConfirmButton: true
    })
    return
  }

  const confirm = await Swal.fire({
    title: "Delete user?",
    text: `User ${user.username} will be removed.`,
    icon: "warning",
    showCancelButton: true
  })

  if (confirm.isConfirmed) {
    try {
      await deleteUser(user.id)
      users.value = users.value.filter(u => u.id !== user.id)

      Swal.fire("Deleted!", "User removed.", "success")

      if (paginatedUsers.value.length === 0 && currentPage.value > 1) {
        currentPage.value--
      }

    } catch (err: any) {
      console.error(err)
      Swal.fire("Error", err.response?.data?.message || "Failed to delete user", "error")
    }
  }
}

// =======================
// Pagination Actions
// =======================
function nextPage() {
  if (currentPage.value < totalPages.value) currentPage.value++
}

function prevPage() {
  if (currentPage.value > 1) currentPage.value--
}

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) currentPage.value = page
}

onMounted(() => loadUsers())
</script>

<template>
  <div class="p-3 space-y-6">
    <!-- Header Section -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-800 dark:text-gray-100">User Management</h1>
      <p class="text-gray-600 dark:text-gray-400 mt-1">Manage system users</p>
    </div>

    <!-- Search and Add User -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
      <div class="relative flex-1 md:max-w-md">
        <input
            v-model="searchQuery"
            type="text"
            placeholder="Search users..."
            class="border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 w-full pl-10 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            @input="currentPage = 1"
        />
        <MagnifyingGlassIcon class="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
      </div>

      <button
          @click="openCreateModal"
          class="flex items-center space-x-1 bg-gray-900 dark:bg-gray-700 hover:bg-gray-800 dark:hover:bg-gray-600 text-white px-4 py-2 rounded-md transition-colors duration-200"
      >
        <UserPlusIcon class="w-5 h-5" />
        <span>New User</span>
      </button>
    </div>

    <!-- User Table -->
    <div class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">#</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Avatar</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">USERNAME</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">NAME</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">EMAIL</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">PHONE</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">STATUS</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ROLES</th>
          <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ACTIONS</th>
        </tr>
        </thead>

        <tbody class="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
        <!-- Loading -->
        <tr v-if="loading">
          <td colspan="9" class="px-6 py-4 text-center">
            <div class="inline-flex items-center justify-center space-x-2">
              <ArrowPathIcon class="animate-spin h-5 w-5 text-gray-500 dark:text-gray-400" />
              <span class="text-gray-600 dark:text-gray-300">Loading users...</span>
            </div>
          </td>
        </tr>

        <!-- Error -->
        <tr v-else-if="error">
          <td colspan="9" class="px-6 py-4 text-center">
            <div class="inline-flex items-center px-4 py-2 bg-red-50 dark:bg-red-900/30 rounded-lg text-red-600 dark:text-red-300">
              <ExclamationTriangleIcon class="h-5 w-5 mr-2" />
              {{ error }}
            </div>
          </td>
        </tr>

        <!-- Empty -->
        <tr v-else-if="filteredUsers.length === 0">
          <td colspan="9" class="px-6 py-4 text-center">
            <div class="flex flex-col items-center justify-center space-y-2 text-gray-500 dark:text-gray-400">
              <FolderIcon class="h-12 w-12 opacity-40" />
              <p class="text-lg">No users found</p>
              <p v-if="searchQuery" class="text-sm">No results for "{{ searchQuery }}"</p>
            </div>
          </td>
        </tr>

        <!-- User Rows -->
        <tr
            v-for="(user, index) in paginatedUsers"
            :key="user.id"
            class="hover:bg-gray-50 dark:hover:bg-gray-800/50"
        >
          <td class="px-6 py-4 text-sm">
            {{ index + 1 + (currentPage - 1) * itemsPerPage }}
          </td>

          <!-- Avatar -->
          <td class="px-6 py-4 whitespace-nowrap">
            <img
                v-if="user.image"
                :src="user.image"
                :alt="user.username"
                class="h-10 w-10 rounded-full object-cover border"
            />
            <div
                v-else
                class="h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-500 dark:text-gray-300"
            >
              N/A
            </div>
          </td>

          <td class="px-6 py-4 text-sm">{{ user.username }}</td>
          <td class="px-6 py-4 text-sm">{{ user.firstname }} {{ user.lastname }}</td>
          <td class="px-6 py-4 text-sm">{{ user.email }}</td>
          <td class="px-6 py-4 text-sm">{{ user.phone || "-" }}</td>

          <td class="px-6 py-4">
              <span
                  :class="{
                  'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200': user.active,
                  'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200': !user.active
                }"
                  class="px-2 py-1 rounded-full text-xs font-medium"
              >
                {{ user.active ? "Active" : "Inactive" }}
              </span>
          </td>

          <!-- ROLES -->
          <td class="px-6 py-4 text-sm">
            <template v-if="user.roles && user.roles.length">
                <span
                    v-for="role in user.roles"
                    :key="role"
                    class="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200 rounded-full text-xs font-medium mr-1"
                >
                  {{ role }}
                </span>
            </template>
            <span v-else class="text-gray-500 dark:text-gray-400 text-xs">No roles</span>
          </td>

          <!-- Action Buttons -->
          <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
            <button
                @click="openEditModal(user)"
                class="inline-flex items-center px-3 py-1 rounded-md bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-200 dark:hover:bg-yellow-800/50 transition-colors duration-200"
            >
              <SquarePenIcon class="h-4 w-4 mr-1" />
              Edit
            </button>

            <button
                @click="() => confirmDelete(user)"
                :disabled="user.id === auth.user?.id"
                :class="[
                  'inline-flex items-center px-3 py-1 rounded-md transition-colors duration-200',
                  user.id === auth.user?.id
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed opacity-50'
                    : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800/50'
                ]"
            >
              <Trash2Icon class="h-4 w-4 mr-1" />
              Delete
            </button>
          </td>
        </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div class="bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 sm:px-6">
        <div class="flex-1 flex justify-between sm:hidden">
          <button @click="prevPage" :disabled="currentPage===1" class="btn-page">Previous</button>
          <button @click="nextPage" :disabled="currentPage===totalPages" class="btn-page">Next</button>
        </div>

        <div class="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <p class="text-sm text-gray-700 dark:text-gray-300">
            Showing
            <span class="font-medium">{{ (currentPage - 1) * itemsPerPage + 1 }}</span>
            to
            <span class="font-medium">{{ Math.min(currentPage * itemsPerPage, filteredUsers.length) }}</span>
            of
            <span class="font-medium">{{ filteredUsers.length }}</span>
            results
          </p>

          <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
            <button @click="prevPage" :disabled="currentPage===1" class="btn-nav">&lt;</button>

            <button
                v-for="page in totalPages"
                :key="page"
                @click="goToPage(page)"
                :class="{
                'bg-blue-50 dark:bg-blue-900/30 border-blue-500 dark:border-blue-600 text-blue-600 dark:text-blue-200 z-10': currentPage === page,
                'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-300': currentPage !== page
              }"
                class="relative inline-flex items-center px-4 py-2 border text-sm font-medium"
            >
              {{ page }}
            </button>

            <button @click="nextPage" :disabled="currentPage===totalPages" class="btn-nav">&gt;</button>
          </nav>
        </div>
      </div>
    </div>

    <!-- ============================
         CREATE USER MODAL
    ============================ -->
    <Dialog :open="showCreateModal" @update:open="val => val || closeCreateModal()">
      <DialogContent class="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>Add a new user to the system</DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-4">

          <!-- Username -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="username" class="text-right">Username</Label>
            <Input id="username" v-model="newUser.username" class="col-span-3" required />
          </div>

          <!-- Firstname -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="firstname" class="text-right">First Name</Label>
            <Input id="firstname" v-model="newUser.firstname" class="col-span-3" required />
          </div>

          <!-- Lastname -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="lastname" class="text-right">Last Name</Label>
            <Input id="lastname" v-model="newUser.lastname" class="col-span-3" required />
          </div>

          <!-- Phone -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="phone" class="text-right">Phone</Label>
            <Input id="phone" v-model="newUser.phone" class="col-span-3" />
          </div>

          <!-- Email -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="email" class="text-right">Email</Label>
            <Input id="email" v-model="newUser.email" type="email" class="col-span-3" required />
          </div>

          <!-- Password -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="password" class="text-right">Password</Label>
            <div class="col-span-3 relative">
              <Input
                  id="password"
                  v-model="newUser.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="w-full pr-10"
                  required
              />
              <button
                  class="absolute inset-y-0 right-0 pr-3 flex items-center"
                  type="button"
                  @click="showPassword = !showPassword"
              >
                <component :is="showPassword ? EyeOffIcon : EyeIcon" class="h-5 w-5 text-gray-400" />
              </button>
            </div>
          </div>

          <!-- Avatar Upload -->
          <div class="grid grid-cols-4 items-start gap-4">
            <Label class="text-right pt-2">Avatar</Label>
            <div class="col-span-3 space-y-3">
              <div v-if="imagePreview" class="flex items-center space-x-4">
                <img
                    :src="imagePreview"
                    alt="Preview"
                    class="h-16 w-16 rounded-full object-cover border"
                />
                <Button variant="outline" size="sm" @click="removeImage">
                  Remove
                </Button>
              </div>

              <Input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  @change="handleImageSelect"
              />
              <p class="text-xs text-gray-500">
                PNG, JPG, JPEG, WEBP • Max 5MB
              </p>
            </div>
          </div>

          <!-- ACTIVE (checkbox) -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Active</Label>

            <Label
                class="col-span-3 hover:bg-accent/50 flex items-start gap-3 rounded-lg border p-3
                has-[[aria-checked=true]]:border-blue-600
                has-[[aria-checked=true]]:bg-blue-50
                dark:has-[[aria-checked=true]]:border-blue-900
                dark:has-[[aria-checked=true]]:bg-blue-950"
            >
              <Checkbox
                  v-model:checked="newUser.active"
                  class="data-[state=checked]:border-blue-600
                  data-[state=checked]:bg-blue-600
                  data-[state=checked]:text-white
                  dark:data-[state=checked]:border-blue-700
                  dark:data-[state=checked]:bg-blue-700"
              />

              <div class="grid gap-1.5 font-normal">
                <p class="text-sm leading-none font-medium">Active user</p>
                <p class="text-muted-foreground text-sm">
                  Enable or disable this user account.
                </p>
              </div>
            </Label>
          </div>

          <!-- ROLE -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Role</Label>

            <Select v-model="newUser.roles[0]">
              <SelectTrigger class="col-span-3">
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>

              <SelectContent>
                <SelectGroup>
                  <SelectLabel>User Role</SelectLabel>

                  <SelectItem value="CUSTOMER">CUSTOMER</SelectItem>
                  <SelectItem value="STAFF">STAFF</SelectItem>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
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

    <!-- ============================
         EDIT USER MODAL
    ============================ -->
    <Dialog :open="showEditModal" @update:open="val => val || closeEditModal()">
      <DialogContent class="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>Update user info</DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 py-4">

          <!-- Username -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Username</Label>
            <Input v-model="editingUser.username" class="col-span-3" required />
          </div>

          <!-- First Name -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">First Name</Label>
            <Input v-model="editingUser.firstname" class="col-span-3" required />
          </div>

          <!-- Last Name -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Last Name</Label>
            <Input v-model="editingUser.lastname" class="col-span-3" required />
          </div>

          <!-- Phone -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Phone</Label>
            <Input v-model="editingUser.phone" class="col-span-3" />
          </div>

          <!-- Email -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Email</Label>
            <Input v-model="editingUser.email" type="email" class="col-span-3" required />
          </div>

          <!-- Avatar Upload -->
          <div class="grid grid-cols-4 items-start gap-4">
            <Label class="text-right pt-2">Avatar</Label>
            <div class="col-span-3 space-y-3">
              <div v-if="imagePreview" class="flex items-center space-x-4">
                <img
                    :src="imagePreview"
                    alt="Preview"
                    class="h-16 w-16 rounded-full object-cover border"
                />
                <Button variant="outline" size="sm" @click="removeImage">
                  Remove
                </Button>
              </div>
              <Input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  @change="handleImageSelect"
              />
              <p class="text-xs text-gray-500">
                PNG, JPG, JPEG, WEBP • Max 5MB
              </p>
            </div>
          </div>

          <!-- ACTIVE -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Active</Label>

            <Label
                class="col-span-3 hover:bg-accent/50 flex items-start gap-3 rounded-lg border p-3
                has-[[aria-checked=true]]:border-blue-600
                has-[[aria-checked=true]]:bg-blue-50
                dark:has-[[aria-checked=true]]:border-blue-900
                dark:has-[[aria-checked=true]]:bg-blue-950"
            >
              <Checkbox
                  v-model:checked="editingUser.active"
                  class="data-[state=checked]:border-blue-600
                  data-[state=checked]:bg-blue-600
                  data-[state=checked]:text-white
                  dark:data-[state=checked]:border-blue-700
                  dark:data-[state=checked]:bg-blue-700"
              />

              <div class="grid gap-1.5 font-normal">
                <p class="text-sm leading-none font-medium">Active user</p>
                <p class="text-muted-foreground text-sm">
                  Enable or disable this user account.
                </p>
              </div>
            </Label>
          </div>

          <!-- ROLE -->
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Role</Label>

            <Select v-model="editingUser.roles[0]">
              <SelectTrigger class="col-span-3">
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>

              <SelectContent>
                <SelectGroup>
                  <SelectLabel>User Roles</SelectLabel>

                  <SelectItem value="CUSTOMER">CUSTOMER</SelectItem>
                  <SelectItem value="STAFF">STAFF</SelectItem>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="closeEditModal">Cancel</Button>
          <Button @click="handleUpdate" :disabled="uploadingImage">
            <ArrowPathIcon
                v-if="uploadingImage"
                class="animate-spin h-4 w-4 mr-2"
            />
            {{ uploadingImage ? "Uploading..." : "Save Changes" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>