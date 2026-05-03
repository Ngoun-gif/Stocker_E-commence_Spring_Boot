export interface ProductDetail {
    id: number
    title: string
    price: number
    description: string
    image: string | null
    category: string

    // NEW FIELDS
    outOfStock: boolean
    stockQuantity: number
}
export interface ProductDetailReq {
    id: number
    title: string
    price: number
    description: string
    image: string | null
    categoryId: number | null
    outOfStock: boolean
    stockQuantity: number
}
