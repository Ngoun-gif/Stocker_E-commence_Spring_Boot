// src/modules/stock-import/types/stockImport.ts

export interface ProductCategory {
    id: number
    name: string
    active: boolean
}

export interface ProductForImport {
    id: number
    title: string
    price: number
    description: string
    image: string | null
    category: ProductCategory
}

export interface StockImport {
    id: number
    product: ProductForImport
    quantity: number
    remark: string
    createdAt: string
}

export interface StockImportReq {
    productId: number | null
    quantity: number | null
    remark: string
}
