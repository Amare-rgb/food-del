import api from "../utils/api";
import type { Product, SellerProfile, UoGCampus } from "../types/types";

export const sellerService = {
  listPublic: (): Promise<{ success: boolean; data: SellerProfile[] }> =>
    api.get("/sellers").then((r) => r.data),

  listAll: (): Promise<{ success: boolean; data: SellerProfile[] }> =>
    api.get("/sellers/all").then((r) => r.data),

  getMe: (): Promise<{ success: boolean; data: SellerProfile }> =>
    api.get("/sellers/me").then((r) => r.data),

  createByAdmin: (data: {
    ownerName: string;
    email: string;
    password: string;
    businessName: string;
    category: string;
    campus: UoGCampus | string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description?: string;
    imageUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionDays?: number;
    isApproved?: boolean;
  }): Promise<{ success: boolean; data: SellerProfile }> =>
    api.post("/sellers", data).then((r) => r.data),

  updateMe: (
    patch: Partial<SellerProfile> & { renewDays?: number }
  ): Promise<{ success: boolean; data: SellerProfile }> =>
    api.patch("/sellers/me", patch).then((r) => r.data),

  updateByAdmin: (
    id: string,
    patch: {
      isApproved?: boolean;
      isOpen?: boolean;
      extendDays?: number;
      subscriptionPlan?: "Monthly" | "Quarterly";
    }
  ): Promise<{ success: boolean; data: SellerProfile }> =>
    api.patch(`/sellers/${id}`, patch).then((r) => r.data),

  createProduct: (data: {
    name: string;
    description?: string;
    price: number;
    category: string;
    imageUrl?: string;
    inStock?: boolean;
    isNew?: boolean;
    isMostSold?: boolean;
  }): Promise<Product> =>
    api
      .post("/foods", {
        ...data,
        isAvailable: data.inStock ?? true,
        isPopular: Boolean(data.isMostSold || data.isNew),
      })
      .then((r) => r.data),

  updateProduct: (
    id: string,
    data: Partial<Product>
  ): Promise<Product> =>
    api
      .put(`/foods/${id}`, {
        ...data,
        ...(data.inStock !== undefined && { isAvailable: data.inStock }),
      })
      .then((r) => r.data),

  deleteProduct: (id: string): Promise<{ message: string; id: string }> =>
    api.delete(`/foods/${id}`).then((r) => r.data),
};

export default sellerService;
