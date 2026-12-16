import api from "../utils/api";

export interface CourierLocationUpdate {
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  accuracy?: number;
  orderId: string;
}

export interface CourierTracking {
  success: boolean;
  courier: { id: string; name: string; phone?: string };
  location: {
    lat: number;
    lng: number;
    heading: number;
    speed: number;
    accuracy: number;
    updatedAt: string;
  };
  destination: { lat: number; lng: number; address?: string };
  eta: { distanceMeters: number; distanceKm: number; etaSeconds: number; etaText: string } | null;
}

export const gpsService = {
  updateCourierLocation: (location: CourierLocationUpdate): Promise<{ success: boolean; eta?: CourierTracking["eta"] }> =>
    api.post("/gps/courier/location", location).then((response) => response.data),

  getCourierForOrder: (orderId: string): Promise<CourierTracking> =>
    api.get(`/gps/order/${orderId}/courier`).then((response) => response.data),
};
