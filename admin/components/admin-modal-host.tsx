"use client";

import { apiRequest } from "@/lib/api";
import { SellerModal } from "./admin-modals";
import { uploadImageFile } from "./admin-helpers";

export type ModalKind = "seller" | null;

type Props = {
  modal: ModalKind;
  token: string;
  busy: boolean;
  onClose: () => void;
  runAction: (
    action: () => Promise<unknown>,
    successMessage: string
  ) => Promise<boolean>;
};

export default function AdminModalHost({
  modal,
  token,
  busy,
  onClose,
  runAction,
}: Props) {
  if (modal !== "seller") return null;

  return (
    <SellerModal
      busy={busy}
      onClose={onClose}
      onSave={async (data, images) => {
        const saved = await runAction(async () => {
          const [uploadedLogo, uploadedCover] = await Promise.all([
            uploadImageFile(images.logo, token),
            uploadImageFile(images.cover, token),
          ]);
          await apiRequest("/sellers", token, {
            method: "POST",
            body: JSON.stringify({
              ...data,
              imageUrl: uploadedLogo || data.imageUrl,
              bannerUrl: uploadedCover || data.bannerUrl,
            }),
          });
        }, "Seller account created.");
        if (saved) onClose();
      }}
    />
  );
}
