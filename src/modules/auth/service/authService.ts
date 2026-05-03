import api from "@/config/api/axios"
import type { AuthRequest, RegisterRequest, AuthResponse } from "../types/auth"

export async function loginApi(payload: AuthRequest): Promise<AuthResponse> {
    const res = await api.post("/auth/login", payload)
    return res.data.data   // extract the real data
}

export async function registerApi(payload: RegisterRequest): Promise<AuthResponse> {
    const res = await api.post("/auth/register", payload)
    return res.data.data
}

export async function refreshTokenApi(refreshToken: string) {
    const res = await api.post("/auth/refresh", { refreshToken })
    return res.data.data
}

