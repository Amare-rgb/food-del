import api from "../utils/api";
import type { CartItem } from "../context/AppContext";

export const favoriteService = {
  list: () => api.get<{ success: boolean; data: CartItem[] }>("/favorites").then((r) => r.data),
  add: (foodId: string) => api.post("/favorites", { foodId }).then((r) => r.data),
  remove: (foodId: string) => api.delete(`/favorites/${foodId}`).then((r) => r.data),
};
