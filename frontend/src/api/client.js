//client.js
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

export async function fetchFormSchema() {
  const r = await api.get("/form-schema");
  return r.data;
}

export async function submitForm(payload) {
  const r = await api.post("/submissions", payload);
  return r.data;
}

export async function fetchSubmissions({ page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = {}) {
  const r = await api.get("/submissions", { params: { page, limit, sortBy, sortOrder } });
  return r.data;
}
