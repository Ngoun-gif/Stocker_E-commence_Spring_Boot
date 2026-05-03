export interface Stock {
    id: number
    quantity: number
    updatedAt: string

    product: {
        id: number
        title: string
        price: number
        description: string
        image: string
        category: {
            id: number
            name: string
            active: boolean
        }
    }
}

