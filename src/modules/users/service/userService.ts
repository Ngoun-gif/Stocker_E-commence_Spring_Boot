// src/modules/users/service/userService.ts

import api from '@/config/api/axios'
import type { User } from '@/modules/users/types/user'

// ✅ GET ALL USERS (array)
export async function fetchUsers(): Promise<User[]> {
    const res = await api.get('/users')
    return res.data // backend returns raw array
}

// ✅ GET USER BY ID
export async function getUserById(id: number): Promise<User> {
    const res = await api.get(`/users/${id}`)
    return res.data // backend returns user object directly
}

// ✅ CREATE USER
export async function createUser(payload: Partial<User>): Promise<User> {
    const res = await api.post('/users', payload)
    return res.data // backend returns created user object
}

// ✅ UPDATE USER
export async function updateUser(id: number, payload: Partial<User>): Promise<User> {
    const res = await api.put(`/users/${id}`, payload)
    return res.data // backend returns updated user object
}

// ✅ DELETE USER
export async function deleteUser(id: number): Promise<string> {
    const res = await api.delete(`/users/${id}`)
    return res.data // backend returns success message
}

// ✅ ME
export async function fetchMe(): Promise<User> {
    const res = await api.get("/users/me")
    return res.data
}

// ✅ UPLOAD AVATAR (NEW)
export async function uploadUserImage(file: File): Promise<string> {
    const formData = new FormData()
    formData.append("file", file)

    // Upload into /uploads/users/*
    const res = await api.post("/files/upload/users", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    })

    // backend: { url, folder, filename }
    return res.data.url as string
}
