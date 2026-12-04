import axios from "axios";
import type { RegisterForm } from "../interfaces/Auth";
import type { User } from "../interfaces/User";

export const register = async (data: RegisterForm) => {
    return axios.post("auth/register", data);
}

export const login = async (data: User) => {
    axios.post("auth/login", data);
}

export const logout = async () => {
    axios.post("auth/logout");
}