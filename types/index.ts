export type SafeUser = {
  id: string;
  email: string;
  phone?: string | null;
  name: string | null;
  role?: string;
  emailVerified: Date | null;
  image?: string | null;
  createdAt: Date;
};

export interface Item {
  id: string;
  sku: string;
  itemNo: string;
  name: string;
  description: string;
  unit: string;
  currentStock?: number;
  isLowStock?: boolean;
  priceExVat: number | string;
  qtyMultiplier: number | string;
  vatRate: number | string;
  reorderLevel: number | string;
}

export interface Barcode {
  id: string;
  barcodeValue: string;
  qtyMultiplier: number;
  createdAt: string;
  item?: Item;
}

export interface Pagination {
  totalPages?: number;
  total?: number;
}

export interface Property {
  id: string;
  code: string;
  address: string;
  isEnabled: boolean;
  siteManagerEmail?: string | null;
  createdAt: string;
}
