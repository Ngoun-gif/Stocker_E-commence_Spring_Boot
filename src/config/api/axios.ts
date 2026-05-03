import axios from "axios"
import { useAuthStore } from "@/modules/auth/store/auth"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const ACCESS_TOKEN_KEY = import.meta.env.VITE_ACCESS_TOKEN_KEY || "access_token"
const AUTH_HEADER_PREFIX = import.meta.env.VITE_AUTH_HEADER_PREFIX || "Bearer"

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000
})


// REQUEST - Attach token
api.interceptors.request.use(
    config => {
        const token = localStorage.getItem(ACCESS_TOKEN_KEY)
        if (token) {
            config.headers.Authorization = `${AUTH_HEADER_PREFIX} ${token}`
        }
        return config
    },
    error => Promise.reject(error)
)

// RESPONSE - Handle 401 Expired Token
let isRefreshing = false

api.interceptors.response.use(
    res => res,

    async error => {
        const auth = useAuthStore()

        // If access token expired
        if (error.response?.status === 401) {
            if (!isRefreshing) {
                isRefreshing = true

                try {
                    // Try refresh token
                    const newTokens = await auth.refreshTokenAction()

                    // Update auth header
                    error.config.headers.Authorization = `${AUTH_HEADER_PREFIX} ${newTokens.accessToken}`
                    isRefreshing = false

                    return api(error.config) // retry the original request
                } catch (err) {
                    // Refresh failed → logout
                    isRefreshing = false
                    auth.logout()
                    return Promise.reject(err)
                }
            }
        }

        return Promise.reject(error)
    }
)

export default api
