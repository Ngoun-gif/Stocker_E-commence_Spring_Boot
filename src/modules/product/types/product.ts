export interface Product {
    id: number
    title: string
    price: number
    description: string
    image: string | null
    category: string            // from ProductRes.category (name)

}

export interface ProductReq {
    title: string
    price: number
    description: string
    image: string | null
    categoryId: number | null   // MUST match backend ProductReq.categoryId
}
