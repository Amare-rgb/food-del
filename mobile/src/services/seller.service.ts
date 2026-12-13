import api from "../utils/api";
import type { Product, SellerProfile, Order } from "../types/types";

type ApiResult<T> = { success: boolean; data: T; count?: number };

export const sellerService = {
  listPublic: (params?: { campus?: string; category?: string }) =>
    api.get<ApiResult<SellerProfile[]>>("/sellers", { params }).then((r) => r.data),

  listProducts: (params?: { campus?: string; sellerId?: string; category?: string }) =>
    api.get<ApiResult<Product[]>>("/sellers/products", { params }).then((r) => r.data),

  getMine: () =>
    api.get<ApiResult<SellerProfile>>("/sellers/me").then((r) => r.data),

  register: (data: {
    ownerName: string;
    email: string;
    password?: string;
    businessName: string;
    category: string;
    campus: string;
    landmark?: string;
    operatingHours?: string;
    phone: string;
    payoutPhone?: string;
    description: string;
    imageUrl?: string;
    bannerUrl?: string;
    deliveryTime?: string;
    deliveryFee?: number;
    subscriptionPlan?: "Monthly" | "Quarterly";
    licenseUrl?: string;
  }) => {
    const form = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value === undefined ||
        (key === "imageUrl" || key === "licenseUrl") && /^(file|content):/i.test(String(value))) return;
      form.append(key, String(value));
    });
    if (data.imageUrl && /^(file|content):/i.test(data.imageUrl)) {
      form.append("image", {
        uri: data.imageUrl,
        name: `seller-${Date.now()}.jpg`,
        type: "image/jpeg",
      } as any);
    }
    if (data.licenseUrl && /^(file|content):/i.test(data.licenseUrl)) {
      const isPdf = /\.pdf($|\?)/i.test(data.licenseUrl);
      form.append("license", {
        uri: data.licenseUrl,
        name: isPdf ? `seller-license-${Date.now()}.pdf` : `seller-license-${Date.now()}.jpg`,
        type: isPdf ? "application/pdf" : "image/jpeg",
      } as any);
    }
    return api.post<{ success: boolean; data: SellerProfile; user?: any; token?: string; refreshToken?: string }>(
      "/sellers/register",
      form
    ).then((r) => r.data);
  },

  updateProfile: (data: Partial<SellerProfile>) =>
    api.patch<ApiResult<SellerProfile>>("/sellers/me", data).then((r) => r.data),

  setOpen: (isOpen: boolean) =>
    api.patch<ApiResult<SellerProfile>>("/sellers/me/open", { isOpen }).then((r) => r.data),

  listAdmin: () =>
    api.get<ApiResult<SellerProfile[]>>("/sellers/admin/all").then((r) => r.data),

  setApproval: (id: string, isApproved: boolean, days: number, subscriptionPlan?: "Monthly" | "Quarterly") =>
    api.patch<ApiResult<SellerProfile>>(`/sellers/${id}/approval`, { isApproved, days, subscriptionPlan }).then((r) => r.data),

  listMyProducts: () =>
    api.get<ApiResult<Product[]>>("/sellers/me/products").then((r) => r.data),

  saveProduct: (data: Partial<Product> & { name: string; price: number; category: string }) => {
    const body = {
      name: data.name,
      description: data.description,
      price: data.price,
      category: data.category,
      imageUrl: data.imageUrl,
      inStock: data.inStock,
      isNew: data.isNew,
      isPopular: data.isPopular,
      isMostSold: data.isMostSold,
    };
    const isLocalImage = Boolean(data.imageUrl && /^(file|content):/i.test(data.imageUrl));
    const requestData: FormData | typeof body = isLocalImage
      ? (() => {
          const form = new FormData();
          Object.entries(body).forEach(([key, value]) => {
            if (value !== undefined && key !== "imageUrl") form.append(key, String(value));
          });
          form.append("image", {
            uri: data.imageUrl!,
            name: `product-${Date.now()}.jpg`,
            type: "image/jpeg",
          } as any);
          return form;
        })()
      : body;
    const request = data.id
      ? api.put<ApiResult<Product>>(`/sellers/me/products/${data.id}`, requestData)
      : api.post<ApiResult<Product>>("/sellers/me/products", requestData);
    return request.then((r) => r.data);
  },

  deleteProduct: (id: string) =>
    api.delete(`/sellers/me/products/${id}`).then((r) => r.data),

  listOrders: () =>
    api.get<ApiResult<Order[]>>("/sellers/me/orders").then((r) => r.data),
};
