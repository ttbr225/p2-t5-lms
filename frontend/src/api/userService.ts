import axios from "axios";

export const getCurrentUser = async () => {
    axios.get("/users/me");
}