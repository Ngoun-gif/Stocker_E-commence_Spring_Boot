// src/modules/stock-import/service/stockImportService.ts

import api from "@/config/api/axios"
import type { StockImport, StockImportReq } from "../types/stockImport"
import type { Product } from "@/modules/product/types/product"

const IMPORTS_BASE = "/stock/imports"
const IMPORT_BASE = "/stock/import"
const PRODUCTS_BASE = "/products"

// Get products for dropdown
export async function fetchImportProducts(): Promise<Product[]> {
    const res = await api.get<Product[]>(PRODUCTS_BASE)
    return res.data
}

// Get all import history
export async function fetchImportHistory(): Promise<StockImport[]> {
    const res = await api.get<StockImport[]>(IMPORTS_BASE)
    return res.data
}

// Create a new import
export async function createStockImport(
    payload: StockImportReq
): Promise<StockImport> {
    const res = await api.post<StockImport>(IMPORT_BASE, payload)
    return res.data
}
