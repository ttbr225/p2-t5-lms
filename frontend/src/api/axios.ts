import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.BASE_URL,
    headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${btoa(
      `${import.meta.env.VITE_API_USERNAME}:${import.meta.env.VITE_API_PASSWORD}`
        )}`,
    },
});

export default api;