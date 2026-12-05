import api from "./axios";
import type { RegisterForm } from "../interfaces/Auth";
import type { User } from "../interfaces/User";

export const register = async (data: RegisterForm) => {
    return api.post("auth/register", data);
}

export const login = async (data: Partial<User>) => {
    return api.post("auth/login", data);
}

export const logout = async () => {
    api.post("auth/logout");
}