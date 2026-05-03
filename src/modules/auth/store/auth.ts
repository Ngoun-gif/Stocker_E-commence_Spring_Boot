import { defineStore } from "pinia"
import { ref } from "vue"
import { useRouter } from "vue-router"
import api from "@/config/api/axios"

export const useAuthStore = defineStore("auth", () => {
    const router = useRouter()

    const user = ref(JSON.parse(localStorage.getItem("user") || "null"))
    const accessToken = ref(localStorage.getItem("access_token"))
    const refreshToken = ref(localStorage.getItem("refresh_token"))

    /** =============================
     *  SAVE AUTH AFTER LOGIN/REGISTER
     *  ============================= */
    function setAuth(data: any) {
        user.value = data.user
        accessToken.value = data.accessToken
        refreshToken.value = data.refreshToken

        localStorage.setItem("user", JSON.stringify(data.user))
        localStorage.setItem("access_token", data.accessToken)
        localStorage.setItem("refresh_token", data.refreshToken)
    }

    /** =============================
     *  REFRESH TOKEN
     *  ============================= */
    async function refreshTokenAction() {
        if (!refreshToken.value) return null

        const res = await api.post("/auth/refresh", {
            refreshToken: refreshToken.value
        })

        accessToken.value = res.data.data.accessToken
        localStorage.setItem("access_token", res.data.data.accessToken)

        return res.data.data
    }

    /** =============================
     *  LOGOUT (Best version)
     *  ============================= */
    function logout() {
        user.value = null
        accessToken.value = null
        refreshToken.value = null

        localStorage.removeItem("user")
        localStorage.removeItem("access_token")
        localStorage.removeItem("refresh_token")

        router.push("/login") // SPA redirect (no reload)
    }

    /** =============================
     *  CLEAR AUTH (safe)
     *  ============================= */
    function clearAuth() {
        logout()
    }
    async function loadMe() {
        try {
            const res = await api.get("/users/me")
            user.value = res.data

            localStorage.setItem("user", JSON.stringify(res.data))
        } catch (err) {
            console.error("Failed to load logged-in user", err)
            clearAuth()  // token expired → logout
        }
    }


    return {
        user,
        accessToken,
        refreshToken,
        setAuth,
        refreshTokenAction,
        logout,
        clearAuth,
        loadMe
    }
})
