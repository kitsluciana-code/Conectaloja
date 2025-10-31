export enum UserRole {
  Customer = 'CUSTOMER',
  Consultant = 'CONSULTANT',
  StoreOwner = 'STORE_OWNER',
  Guest = 'GUEST',
}

export enum SubscriptionPlan {
  Basic = 'Básico',
  Professional = 'Profissional',
  Enterprise = 'Empresarial',
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatarUrl: string;
  isOnline?: boolean;
  subscriptionPlan?: SubscriptionPlan;
  referralCode?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface Store {
  id: string;
  name: string;
  location: Location;
  ownerId: string;
  imageUrl: string;
}

export interface Product {
  id: string;
  name:string;
  storeId: string;
  price: number;
  stock: number;
  category: string;
  imageUrl: string;
  description: string;
}

export interface Rating {
  id: string;
  customerId: string;
  consultantId: string;
  score: number; // 1 to 5
  comment?: string;
}

export interface ChatSession {
  id: string;
  customerId: string;
  consultantId: string;
  messages: { sender: 'CUSTOMER' | 'CONSULTANT'; text: string; timestamp: Date }[];
}

export interface Sale {
  id: string;
  productId: string;
  storeId: string;
  quantity: number;
  totalValue: number;
  date: string; // ISO 8601 format
}
