// src/modules/categories/service/categoryService.ts
import api from '@/config/api/axios'
import type { Category } from '@/modules/category/types/category'

// GET ALL
export async function fetchCategories(): Promise<Category[]> {
    const res = await api.get('/categories')
    // backend returns: [ { id, name, active }, ... ]
    return res.data
}

// GET BY ID
export async function getCategoryById(id: number): Promise<Category> {
    const res = await api.get(`/categories/${id}`)
    return res.data
}

// CREATE
export async function createCategory(payload: Partial<Category>): Promise<Category> {
    const res = await api.post('/categories', payload)
    return res.data
}

// UPDATE
export async function updateCategory(id: number, payload: Partial<Category>): Promise<Category> {
    const res = await api.put(`/categories/${id}`, payload)
    return res.data
}

// DELETE
export async function deleteCategory(id: number): Promise<void> {
    await api.delete(`/categories/${id}`)
}
