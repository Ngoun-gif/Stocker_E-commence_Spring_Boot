<script setup lang="ts">
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { registerApi } from '@/modules/auth/service/authService'
import { useAuthStore } from '@/modules/auth/store/auth'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const errorMessage = ref('')

const form = ref({
  username: '',
  firstname: '',
  lastname: '',
  phone: '',
  email: '',
  password: ''
})

async function handleRegister(event: Event) {
  event.preventDefault()
  loading.value = true
  errorMessage.value = ''

  // validation
  if (
      !form.value.email ||
      !form.value.password ||
      !form.value.username ||
      !form.value.firstname ||
      !form.value.lastname ||
      !form.value.phone
  ) {
    errorMessage.value = 'All fields are required'
    loading.value = false
    return
  }

  try {
    const data = await registerApi(form.value)

    // Save auth info
    auth.setAuth(data)

    // Redirect to dashboard
    router.push('/dashboard')

  } catch (err: any) {
    if (err?.response?.status === 400) {
      errorMessage.value = err.response?.data?.message || 'Invalid registration details'
    } else {
      errorMessage.value = err?.response?.data?.message || 'Registration failed'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form
      class="space-y-6"
      @submit="handleRegister"
  >
    <div class="text-center">
      <h1 class="text-2xl font-bold text-foreground">
        Create an account
      </h1>
      <p class="text-sm text-muted-foreground">
        Fill in your details to sign up
      </p>
    </div>

    <div
        v-if="errorMessage"
        class="text-sm text-destructive text-center p-2 bg-destructive/10 rounded-md"
    >
      {{ errorMessage }}
    </div>

    <div class="grid gap-4">

      <div class="grid gap-2">
        <Label for="username">Username</Label>
        <Input
            id="username"
            v-model="form.username"
            placeholder="username"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <div class="grid gap-2">
        <Label for="firstname">First Name</Label>
        <Input
            id="firstname"
            v-model="form.firstname"
            placeholder="John"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <div class="grid gap-2">
        <Label for="lastname">Last Name</Label>
        <Input
            id="lastname"
            v-model="form.lastname"
            placeholder="Doe"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <div class="grid gap-2">
        <Label for="phone">Phone</Label>
        <Input
            id="phone"
            v-model="form.phone"
            placeholder="0123456789"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <div class="grid gap-2">
        <Label for="email">Email</Label>
        <Input
            id="email"
            v-model="form.email"
            type="email"
            placeholder="example@gmail.com"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <div class="grid gap-2">
        <Label for="password">Password</Label>
        <Input
            id="password"
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            required
            :disabled="loading"
            class="dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-gray-500"
        />
      </div>

      <Button
          type="submit"
          class="w-full"
          :disabled="loading"
      >
        <span v-if="loading" class="flex items-center justify-center">
          <svg class="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Creating account...
        </span>
        <span v-else>
          Register
        </span>
      </Button>

      <div class="text-center text-sm text-muted-foreground">
        Already have an account?
        <router-link
            to="/login"
            class="font-medium underline underline-offset-4 text-primary hover:text-primary/80"
        >
          Login
        </router-link>
      </div>
    </div>
  </form>
</template>
