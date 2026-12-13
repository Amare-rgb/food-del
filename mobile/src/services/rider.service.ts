import api from "../utils/api";
import type { User } from "../types/types";

export const riderService = {
  create: (data: {
    name: string;
    phone: string;
    staffOrStudentId: string;
    campus: string;
    password: string;
  }) => api.post<{ success: boolean; data: User }>("/auth/riders", data).then((r) => r.data),

  listMyOrders: () => api.get("/orders/my").then((r) => r.data),

  listAvailableOrders: () => api.get("/orders/pending/list").then((r) => r.data),

  acceptOrder: (id: string) => api.post(`/orders/${id}/accept`).then((r) => r.data),

  updateLocation: (data: {
    lat: number;
    lng: number;
    heading?: number;
    speed?: number;
    accuracy?: number;
    orderId?: string;
  }) => api.post("/gps/courier/location", data).then((r) => r.data),

  goOffline: () => api.post("/gps/offline").then((r) => r.data),
};
