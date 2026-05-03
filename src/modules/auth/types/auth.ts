export interface AuthRequest {
    email: string
    password: string
}

export interface RegisterRequest {
    username: string
    firstname: string
    lastname: string
    phone: string
    email: string
    password: string
}

export interface UserRes {
    id: number
    email: string
    username: string
    firstname: string
    lastname: string
    phone: string
    role: string | string[]
}

export interface AuthResponse {
    accessToken: string
    refreshToken: string
    user: any
}
