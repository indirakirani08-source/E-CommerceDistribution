// USER TYPES 

export type UserLevel =
  | "konsumen"
  | "reseller"
  | "sub_agen"
  | "agen"
  | "distributor";

export type AccountType = "internal" | "external";

export type AccountStatus = "active" | "inactive" | "suspended";

export type RoleEnum =
  | "admin"
  | "distributor"
  | "agen"
  | "sub_agen"
  | "reseller"
  | "konsumen";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  avatar_url: string | null;
  level: UserLevel;
  status: AccountStatus;
  account_type: AccountType;
  role: RoleEnum;
  created_at: string | null;
  updated_at: string | null;
}

// PRODUCT TYPES

export type ItemType = "produk" | "jasa";

export type ItemCategory =
  | "Skincare"
  | "Fashion"
  | "Web Dev"
  | "Video Editing";

export interface ProductTierPrices {
  hargaUmum: number;
  hargaKonsumen: number;
  hargaReseller: number;
  hargaSubAgen: number;
  hargaAgen: number;
  hargaDistributor: number;
  hargaKhususGrosir: number;
}

export interface EcommerceItem extends ProductTierPrices {
  id: string;
  type: ItemType;
  category: ItemCategory;
  name: string;
  sku: string;
  barcode: string;
  image: string;
  description?: string;

  stokGudangA: number;
  stokGudangB: number;

  slotSisa?: number;
}
