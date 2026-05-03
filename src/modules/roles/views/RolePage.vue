<script setup lang="ts">

import { ref, computed, onMounted } from "vue"
import Swal from "sweetalert2"

// Icons
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,

  FolderIcon
} from "@heroicons/vue/24/outline"
import { SquarePen, Trash2, UserPlus } from "lucide-vue-next"

const SquarePenIcon = SquarePen
const Trash2Icon = Trash2


// UI
import {
  Dialog,
  DialogContent,

  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// API
import {
  fetchRoles as apiFetchRoles,
  createRole,
  updateRole,
  deleteRole,
} from "@/modules/roles/service/roleService"

import type { Role } from "@/modules/roles/types/role"

// ==========================
// STATE
// ==========================

const roles = ref<Role[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const searchQuery = ref("")
const currentPage = ref(1)
const itemsPerPage = ref(10)

const showCreateModal = ref(false)
const showEditModal = ref(false)

const currentEditingRole = ref<Role | null>(null)



// ==========================
// FILTERING
// ==========================

const filteredRoles = computed(() => {
  const q = searchQuery.value.toLowerCase()

  return roles.value
      .filter(r => r.name.toLowerCase().includes(q))
      .sort((a, b) => a.id - b.id)
})

// ==========================
// PAGINATION
// ==========================

const paginatedRoles = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  return filteredRoles.value.slice(start, start + itemsPerPage.value)
})

const totalPages = computed(() =>
    Math.ceil(filteredRoles.value.length / itemsPerPage.value)
)

// ==========================
// LOAD ROLES
// ==========================

async function loadRoles() {
  loading.value = true
  try {
    roles.value = await apiFetchRoles()
  } catch (err) {
    error.value = "Failed to load roles."
  } finally {
    loading.value = false
  }
}

// ==========================
// CREATE MODAL
// ==========================

function openCreateModal() {
  newRole.value = { name: "" }
  showCreateModal.value = true
}

function closeCreateModal() {
  showCreateModal.value = false
}

async function handleCreate() {
  try {
    const created = await createRole({ name: newRole.value.name })

    roles.value.unshift(created)

    Swal.fire({
      icon: "success",
      title: "Role created",
      timer: 1500,
      showConfirmButton: false,
    })

    closeCreateModal()
    currentPage.value = 1
  } catch (err) {
    Swal.fire("Error", "Failed to create role", "error")
  }
}

// ==========================
// EDIT MODAL
// ==========================

function openEditModal(role: Role) {
  currentEditingRole.value = role

  editingRole.value = {
    name: role.name,
  }

  showEditModal.value = true
}

function closeEditModal() {
  showEditModal.value = false
  currentEditingRole.value = null
}

async function handleUpdate() {
  if (!currentEditingRole.value) return

  try {
    const updated = await updateRole(currentEditingRole.value.id, {
      name: editingRole.value.name,
    })

    const index = roles.value.findIndex(r => r.id === currentEditingRole.value?.id)
    if (index !== -1) roles.value.splice(index, 1, updated)

    Swal.fire({
      icon: "success",
      title: "Role updated",
      timer: 1500,
      showConfirmButton: false,
    })

    closeEditModal()
  } catch (err) {
    Swal.fire("Error", "Failed to update role", "error")
  }
}

// ==========================
// DELETE ROLE
// ==========================

async function confirmDelete(role: Role) {
  // Prevent deleting ADMIN role if you want → optional
  if (role.name === "ADMIN") {
    Swal.fire("Denied", "You cannot delete the ADMIN role.", "warning")
    return
  }

  const confirm = await Swal.fire({
    title: "Delete role?",
    text: `Role "${role.name}" will be removed.`,
    icon: "warning",
    showCancelButton: true,
  })

  if (!confirm.isConfirmed) return

  try {
    await deleteRole(role.id)

    roles.value = roles.value.filter(r => r.id !== role.id)

    Swal.fire("Deleted!", "Role removed.", "success")

    if (paginatedRoles.value.length === 0 && currentPage.value > 1)
      currentPage.value--
  } catch (err) {
    Swal.fire("Error", "Failed to delete role", "error")
  }
}

// ==========================
// Pagination Buttons
// ==========================

// Pagination Actions
function nextPage() {
  if (currentPage.value < totalPages.value) currentPage.value++
}

function prevPage() {
  if (currentPage.value > 1) currentPage.value--
}

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) currentPage.value = page
}

onMounted(() => loadRoles())
</script>

<!-- ==========================
  TEMPLATE
=========================== -->

<template>
  <div class="p-3 space-y-6">
    <!-- Header -->
    <div>
      <h1 class="text-2xl font-bold">Role Management</h1>
      <p class="text-gray-500">Manage system roles</p>
    </div>

    <!-- Search + Add -->
    <div class="flex justify-between items-center">
      <div class="relative w-72">
        <Input
            v-model="searchQuery"
            placeholder="Search role..."
            @input="currentPage = 1"
            class="pl-10"
        />
        <MagnifyingGlassIcon class="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
      </div>

      <Button @click="openCreateModal">
        <UserPlus class="w-4 h-4 mr-2" />
        New Role
      </Button>
    </div>

    <!-- TABLE -->
    <div class="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
      <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead class="bg-gray-50 dark:bg-gray-800">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">NAME</th>
          <th class="px-6 py-3 text-right text-xs font-medium  text-gray-500 dark:text-gray-300 uppercase tracking-wider">ACTIONS</th>
        </tr>
        </thead>

        <tbody class="divide-y divide-gray-200 dark:divide-gray-700">

        <tr v-if="loading">
          <td colspan="3" class="p-6 text-center">
            <ArrowPathIcon class="animate-spin h-5 w-5 mx-auto" />
          </td>
        </tr>

        <tr v-else-if="filteredRoles.length === 0">
          <td colspan="3" class="p-6 text-center">
            <FolderIcon class="h-10 w-10 mx-auto opacity-40" />
            <p>No roles found</p>
          </td>
        </tr>

        <tr
            v-for="(role, index) in paginatedRoles"
            :key="role.id"
            class="hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <td class="px-6 py-3">
            {{ index + 1 + (currentPage - 1) * itemsPerPage }}
          </td>
          <td class="px-6 py-3">
            {{ role.name }}
          </td>

          <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
            <button
                @click="openEditModal(role)"
                class="inline-flex items-center px-3 py-1 rounded-md bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-200 dark:hover:bg-yellow-800/50 transition-colors duration-200"
            >
              <SquarePenIcon class="h-4 w-4 mr-1" />
              Edit
            </button>

            <button
                @click="confirmDelete(role)"
                class="inline-flex items-center px-3 py-1 rounded-md bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800/50 transition-colors duration-200"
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

        <div class="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <p class="text-sm text-gray-700 dark:text-gray-300">
            Showing
            <span class="font-medium">{{ (currentPage - 1) * itemsPerPage + 1 }}</span>
            to
            <span class="font-medium">{{ Math.min(currentPage * itemsPerPage, filteredRoles.length) }}</span>
            of
            <span class="font-medium">{{ filteredRoles.length }}</span>
            results
          </p>

          <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
            <button @click="prevPage" :disabled="currentPage===1" class="btn-nav">&lt;</button>

            <button
                v-for="page in totalPages"
                :key="page"
                @click="goToPage(page)"
                :class="{
            'bg-blue-50 dark:bg-blue-900/30 border-blue-500 dark:border-blue-600 text-blue-600 dark:text-blue-200 z-10':
              currentPage === page,
            'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-300':
              currentPage !== page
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


    <!-- CREATE MODAL -->
    <Dialog :open="showCreateModal" @update:open="val => !val && closeCreateModal()">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Role</DialogTitle>
        </DialogHeader>

        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Name</Label>
            <Input v-model="newRole.name" class="col-span-3" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="closeCreateModal">Cancel</Button>
          <Button @click="handleCreate">Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- EDIT MODAL -->
    <Dialog :open="showEditModal" @update:open="val => !val && closeEditModal()">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Role</DialogTitle>
        </DialogHeader>

        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label class="text-right">Name</Label>
            <Input v-model="editingRole.name" class="col-span-3" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="closeEditModal">Cancel</Button>
          <Button @click="handleUpdate">Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

  </div>
</template>
