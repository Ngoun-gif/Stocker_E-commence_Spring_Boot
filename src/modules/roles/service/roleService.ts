import api from "@/config/api/axios"
import type { Role, RoleReq } from "../types/role"

export async function fetchRoles(): Promise<Role[]> {
    const res = await api.get("/roles")
    return res.data
}

export async function createRole(payload: RoleReq): Promise<Role> {
    const res = await api.post("/roles", payload)
    return res.data
}

export async function updateRole(id: number, payload: RoleReq): Promise<Role> {
    const res = await api.put(`/roles/${id}`, payload)
    return res.data
}

export async function deleteRole(id: number): Promise<void> {
    await api.delete(`/roles/${id}`)
}
