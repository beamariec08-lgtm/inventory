export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';

export interface InventoryItem {
  id: number;
  name: string;
  brand: string;
  category: string;
  has_sizes: boolean;
  quantity: number;
  xs: number;
  s: number;
  m: number;
  l: number;
  xl: number;
  xxl: number;
  xxxl: number;
}

export interface RequestItem {
  id: number;
  item_id: number;
  item_name: string;
  size: Size | null;
  requester_name: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface CartItem {
  item_id: number;
  item_name: string;
  size: Size | null;
  brand: string;
}

export interface Preset {
  id: number;
  name: string;
  items: string; // JSON string of CartItem[]
}
