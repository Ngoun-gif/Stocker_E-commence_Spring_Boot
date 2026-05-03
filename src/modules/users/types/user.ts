// src/modules/users/types/user.ts

export interface Role {
    id?: number
    name: string
}

export interface User {
    id: number
    email: string
    username: string
    firstname: string
    lastname: string
    phone: string
    active: boolean
    createdAt: string | null
    roles: string[]              // backend returns array of strings
    image?: string | null        // 👈 NEW: avatar URL/path
}

export interface ApiResponse<T> {
    success: boolean
    message: string
    data: T
}
