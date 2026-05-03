<script setup lang="ts">
import {
  BadgeCheck,
  Bell,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Sparkles,
  Shield,
} from "lucide-vue-next"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

import Swal from "sweetalert2"
import { useRouter } from "vue-router"
import { useAuthStore } from "@/modules/auth/store/auth"

// -----------------------------
// USE AUTH STORE
// -----------------------------
const authStore = useAuthStore()
const user = authStore.user   // <-- Logged-in user

const { isMobile } = useSidebar()
const router = useRouter()

// Create initials from full name
function initials(name: string | undefined) {
  if (!name) return "U"
  return name
      .split(" ")
      .map(n => n.charAt(0).toUpperCase())
      .join("")
      .slice(0, 2)
}

// LOGOUT HANDLER
async function handleLogout() {
  const result = await Swal.fire({
    title: "Logout?",
    text: "Are you sure you want to logout?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#3085d6",
    cancelButtonColor: "#d33",
    confirmButtonText: "Yes, Logout"
  })

  if (result.isConfirmed) {
    authStore.logout()
    router.push("/login")

    Swal.fire({
      position: "top-end",
      icon: "success",
      title: "Logged out",
      timer: 1200,
      showConfirmButton: false,
    })
  }
}
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
              size="lg"
              class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <!-- USER AVATAR -->
            <Avatar class="h-8 w-8 rounded-lg">
              <AvatarImage :src="user?.avatar || ''" />
              <AvatarFallback class="rounded-lg">
                {{ initials(user?.firstname + ' ' + user?.lastname) }}
              </AvatarFallback>
            </Avatar>

            <!-- USER NAME + EMAIL -->
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">
                {{ user?.firstname }} {{ user?.lastname }}
              </span>
              <span class="truncate text-xs">{{ user?.email }}</span>
            </div>

            <ChevronsUpDown class="ml-auto size-4" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>

        <!-- DROPDOWN MENU -->
        <DropdownMenuContent
            class="w-[--reka-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            :side="isMobile ? 'bottom' : 'right'"
            align="end"
            :side-offset="4"
        >

          <!-- Mini User Header -->
          <DropdownMenuLabel class="p-0 font-normal">
            <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              <Avatar class="h-9 w-9 rounded-lg">
                <AvatarImage :src="user?.avatar" />
                <AvatarFallback class="rounded-lg">
                  {{ initials(user?.firstname + ' ' + user?.lastname) }}
                </AvatarFallback>
              </Avatar>

              <div class="grid flex-1">
                <span class="truncate font-semibold">
                  {{ user?.firstname }} {{ user?.lastname }}
                </span>
                <span class="truncate text-xs text-gray-500">{{ user?.email }}</span>
              </div>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <!-- MENU GROUP -->
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <BadgeCheck class="mr-2" /> Account
            </DropdownMenuItem>

            <DropdownMenuItem>
              <CreditCard class="mr-2" /> Billing
            </DropdownMenuItem>

            <DropdownMenuItem>
              <Bell class="mr-2" /> Notifications
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <!-- ADMIN SECTION -->
          <DropdownMenuSeparator v-if="user?.roles?.includes('ADMIN')" />
          <DropdownMenuGroup v-if="user?.roles?.includes('ADMIN')">
            <DropdownMenuItem>
              <Shield class="mr-2" /> Admin Panel
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <!-- LOGOUT -->
          <DropdownMenuItem @click="handleLogout">
            <LogOut class="mr-2" /> Log out
          </DropdownMenuItem>

        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>
</template>
