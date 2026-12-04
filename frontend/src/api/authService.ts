import axios from "axios";
import type { RegisterForm } from "../interfaces/Auth";
import type { User } from "../interfaces/User";

export const register = (data: RegisterForm) => {
    axios.post("auth/register", data);
}

export const login = (data: User) => {
    axios.post("auth/login", data);
}

export const logout = () => {
    axios.post("auth/logout");
}