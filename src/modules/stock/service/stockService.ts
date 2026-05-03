import api from "@/config/api/axios"
import type { Stock } from "../types/stock"

const BASE = "/stock"



export async function getStock(productId: number): Promise<Stock> {
    const res = await api.get<Stock>(`${BASE}/${productId}`)
    return res.data
}

export async function setStock(productId: number, quantity: number): Promise<Stock> {
    const res = await api.put<Stock>(`${BASE}/set`, null, {
        params: { productId, quantity }
    })
    return res.data
}
