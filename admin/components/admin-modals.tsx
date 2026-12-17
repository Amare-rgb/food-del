"use client";

import { useState } from "react";
import { CAMPUSES, Field, Modal, SELLER_CATEGORIES, inputClass } from "./admin-ui";

export function SellerModal({
  busy,
  onClose,
  onSave,
}: {
  busy: boolean;
  onClose: () => void;
  onSave: (
    data: Record<string, string | number | boolean>,
    images: { logo: File | null; cover: File | null }
  ) => Promise<void>;
}) {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const oversized = [logoFile, coverFile].some((file) => file && file.size > 10 * 1024 * 1024);

  return (
    <Modal title="Create campus seller" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void onSave({
            businessName: String(form.get("businessName") || "").trim(),
            ownerName: String(form.get("ownerName") || "").trim(),
            email: String(form.get("email") || "").trim().toLowerCase(),
            password: String(form.get("password") || ""),
            category: String(form.get("category") || ""),
            campus: String(form.get("campus") || ""),
            phone: String(form.get("phone") || "").trim(),
            payoutPhone: String(form.get("payoutPhone") || "").trim(),
            landmark: String(form.get("landmark") || ""),
            description: String(form.get("description") || ""),
            imageUrl: String(form.get("imageUrl") || "").trim(),
            bannerUrl: String(form.get("bannerUrl") || "").trim(),
            operatingHours: String(form.get("operatingHours") || "07:30 AM - 09:30 PM"),
            deliveryTime: String(form.get("deliveryTime") || "15-20 mins").trim(),
            deliveryFee: Number(form.get("deliveryFee") || 15),
            subscriptionDays: Number(form.get("subscriptionDays") || 30),
            isApproved: form.get("isApproved") === "on",
          }, { logo: logoFile, cover: coverFile });
        }}
        className="space-y-4"
      >
        <p className="text-sm leading-6 text-slate-500">
          Creates a seller login with the seller role and a campus-linked store profile.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name"><input className={inputClass} name="businessName" minLength={2} required /></Field>
          <Field label="Owner / manager"><input className={inputClass} name="ownerName" minLength={2} required /></Field>
          <Field label="Login email"><input className={inputClass} name="email" type="email" required /></Field>
          <Field label="Initial password"><input className={inputClass} name="password" type="password" minLength={6} required /></Field>
          <Field label="Phone"><input className={inputClass} name="phone" minLength={9} required /></Field>
          <Field label="Category">
            <select className={inputClass} name="category">
              {SELLER_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Campus">
            <input
              className={inputClass}
              name="campus"
              list="campus-options"
              placeholder="Select or type a new campus"
              required
            />
            <datalist id="campus-options">
              {CAMPUSES.map((item) => <option key={item} value={item} />)}
            </datalist>
          </Field>
          <Field label="Payout phone"><input className={inputClass} name="payoutPhone" type="tel" placeholder="Optional; defaults to business phone" /></Field>
          <Field label="Default fallback delivery fee (ETB)"><input className={inputClass} name="deliveryFee" type="number" min="0" defaultValue="15" /></Field>
          <Field label="Subscription duration (days)"><input className={inputClass} name="subscriptionDays" type="number" min="1" defaultValue="30" /></Field>
          <Field label="Estimated delivery time"><input className={inputClass} name="deliveryTime" defaultValue="15-20 mins" /></Field>
          <Field label="Landmark"><input className={inputClass} name="landmark" /></Field>
          <Field label="Operating hours"><input className={inputClass} name="operatingHours" defaultValue="07:30 AM - 09:30 PM" /></Field>
          <Field label="Store logo URL (optional)">
            <input className={inputClass} name="imageUrl" type="url" placeholder="Or upload a logo below" />
          </Field>
          <Field label="Campus / shop cover URL (optional)">
            <input className={inputClass} name="bannerUrl" type="url" placeholder="Or upload a cover below" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {([
            { label: "Store logo", file: logoFile, setFile: setLogoFile },
            { label: "Campus / shop cover image", file: coverFile, setFile: setCoverFile },
          ] as const).map(({ label, file, setFile }) => (
            <label key={label} className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-sm font-semibold text-slate-600 transition hover:border-brand-500 hover:bg-brand-50">
              <span>{file ? file.name : `Upload ${label.toLowerCase()}`}</span>
              <span className="text-xs font-normal text-slate-400">PNG, JPG or WebP · max 10 MB</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>
          ))}
        </div>
        {oversized && <p className="text-sm text-rose-700">Each image must be 10 MB or smaller.</p>}
        <Field label="Description"><textarea className={inputClass} name="description" rows={2} /></Field>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" name="isApproved" defaultChecked className="h-4 w-4 accent-brand-600" />
          Approve and publish now
        </label>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
          <button type="submit" disabled={busy || oversized} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Creating…" : "Create seller"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
