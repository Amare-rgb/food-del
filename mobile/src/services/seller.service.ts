import api from "../utils/api";
import type { DeliveryRegion, Product, SellerProfile } from "../types/types";

type ProductImageUpload = {
  uri: string;
  name: string;
  type: string;
};

export const sellerService = {
  listPublic: (): Promise<{ success: boolean; data: SellerProfile[] }> =>
    api.get("/sellers").then((r) => r.data),

  getMe: (): Promise<{ success: boolean; data: SellerProfile }> =>
    api.get("/sellers/me").then((r) => r.data),

  getDeliveryRegions: (sellerId: string): Promise<{ success: boolean; data: DeliveryRegion[] }> =>
    api.get("/delivery-regions", { params: { sellerId } }).then((r) => r.data),

  getMyDeliveryRegions: (): Promise<{ success: boolean; data: DeliveryRegion[] }> =>
    api.get("/delivery-regions/mine").then((r) => r.data),

  createDeliveryRegion: (data: {
    name: string;
    description?: string;
    deliveryFee: number;
    isActive?: boolean;
  }): Promise<{ success: boolean; data: DeliveryRegion }> =>
    api.post("/delivery-regions", data).then((r) => r.data),

  updateDeliveryRegion: (
    id: string,
    data: Partial<Pick<DeliveryRegion, "name" | "description" | "deliveryFee" | "isActive">>
  ): Promise<{ success: boolean; data: DeliveryRegion }> =>
    api.patch(`/delivery-regions/${id}`, data).then((r) => r.data),

  deleteDeliveryRegion: (id: string): Promise<{ success: boolean; id: string }> =>
    api.delete(`/delivery-regions/${id}`).then((r) => r.data),

  getMyProducts: (): Promise<Product[]> =>
    api.get("/foods/mine").then((r) => r.data),

  uploadProductImage: async ({ uri, name, type }: ProductImageUpload): Promise<string> => {
    const formData = new FormData();
    formData.append("image", { uri, name, type } as any);
    const response = await api.post("/foods/upload", formData);
    const imageUrl = response.data?.imageUrl;
    if (typeof imageUrl !== "string" || !/^https:\/\//i.test(imageUrl)) {
      throw new Error("Image upload did not return a hosted image URL.");
    }
    return imageUrl;
  },

  updateMe: (
    patch: Partial<SellerProfile> & { renewDays?: number }
  ): Promise<{ success: boolean; data: SellerProfile }> =>
    api.patch("/sellers/me", patch).then((r) => r.data),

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
