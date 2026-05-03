import api from "@/config/api/axios"
import type { ProductDetail, ProductDetailReq } from "../types/productDetail"

const BASE = "/products"

export async function uploadImage(file: File): Promise<string> {
    const formData = new FormData()
    formData.append("file", file)

    const res = await api.post("/api/files/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    })

    return res.data
}

export async function fetchProducts(): Promise<ProductDetail[]> {
    const res = await api.get<ProductDetail[]>(BASE)
    return res.data
}

export async function createProduct(payload: ProductDetailReq): Promise<ProductDetail> {
    const res = await api.post<ProductDetail>(BASE, payload)
    return res.data
}

export async function updateProduct(id: number, payload: ProductDetailReq): Promise<ProductDetail> {
    const res = await api.put<ProductDetail>(`${BASE}/${id}`, payload)
    return res.data
}

export async function deleteProduct(id: number): Promise<void> {
    await api.delete(`${BASE}/${id}`)
}
