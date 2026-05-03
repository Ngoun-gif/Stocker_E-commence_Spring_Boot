import api from "@/config/api/axios"
import type { Product, ProductReq } from "../types/product"

const BASE = "/products"

export async function uploadImage(file: File): Promise<string> {
    const formData = new FormData()
    formData.append("file", file)

    const res = await api.post("/files/upload/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    })

    // your backend returns: { url, folder, filename }
    return res.data.url
}



export async function fetchProducts(): Promise<Product[]> {
    const res = await api.get<Product[]>(BASE)
    return res.data
}

export async function createProduct(payload: ProductReq): Promise<Product> {
    const res = await api.post<Product>(BASE, payload)
    return res.data
}

export async function updateProduct(id: number, payload: ProductReq): Promise<Product> {
    const res = await api.put<Product>(`${BASE}/${id}`, payload)
    return res.data
}

export async function deleteProduct(id: number): Promise<void> {
    await api.delete(`${BASE}/${id}`)
}
