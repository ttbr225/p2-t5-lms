import api from "./axios";
import type { RegisterForm } from "../interfaces/Auth";
import type { User } from "../interfaces/User";

export const register = async (data: RegisterForm) => {
    return api.post("auth/register", data);
}

export const login = async (data: Partial<User>) => {
    return api.post("auth/login", data);
}

export const getCurrentUser = async () => {
    return api.get<User>("auth/me");
}

export const logout = async () => {
    return api.post("auth/logout");
}