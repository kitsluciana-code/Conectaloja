import { User, Store, Product, UserRole, Rating, Sale, SubscriptionPlan } from '../types';

export const mockUsers: User[] = [
  { id: 'user-1', name: 'Ana Cliente', role: UserRole.Customer, avatarUrl: 'https://picsum.photos/seed/user1/100', referralCode: 'ANA123' },
  { id: 'user-2', name: 'Bruno Consultor', role: UserRole.Consultant, avatarUrl: 'https://picsum.photos/seed/user2/100', isOnline: true },
  { id: 'user-3', name: 'Carlos Lojista', role: UserRole.StoreOwner, avatarUrl: 'https://picsum.photos/seed/user3/100', subscriptionPlan: SubscriptionPlan.Professional },
  { id: 'user-4', name: 'Daniela Lojista', role: UserRole.StoreOwner, avatarUrl: 'https://picsum.photos/seed/user4/100', subscriptionPlan: SubscriptionPlan.Basic },
  { id: 'user-5', name: 'Eduardo Consultor', role: UserRole.Consultant, avatarUrl: 'https://picsum.photos/seed/user5/100', isOnline: false },
];

export const mockStores: Store[] = [
  { id: 'store-1', name: 'Eletrônicos do Carlos', ownerId: 'user-3', location: { latitude: -23.550520, longitude: -46.633308 }, imageUrl: 'https://picsum.photos/seed/store1/400/200' }, // São Paulo Center
  { id: 'store-2', name: 'Moda da Daniela', ownerId: 'user-4', location: { latitude: -23.551520, longitude: -46.634308 }, imageUrl: 'https://picsum.photos/seed/store2/400/200' }, // Near SP Center
  { id: 'store-3', name: 'Sapatos & Cia', ownerId: 'user-3', location: { latitude: -23.550000, longitude: -46.633000 }, imageUrl: 'https://picsum.photos/seed/store3/400/200' }, // Very near SP Center
  { id: 'store-4', name: 'Decorações Modernas', ownerId: 'user-4', location: { latitude: -22.906847, longitude: -43.172896 }, imageUrl: 'https://picsum.photos/seed/store4/400/200' }, // Rio de Janeiro (far away)
];


export const mockProducts: Product[] = [
  // Store 1 Products
  { id: 'prod-1', storeId: 'store-1', name: 'Smartphone Pro Max', price: 7499.99, stock: 15, category: 'Eletrônicos', imageUrl: 'https://picsum.photos/seed/prod1/300', description: 'O mais novo smartphone com câmera tripla.' },
  { id: 'prod-2', storeId: 'store-1', name: 'Notebook Gamer', price: 12999.00, stock: 4, category: 'Eletrônicos', imageUrl: 'https://picsum.photos/seed/prod2/300', description: 'Performance extrema para seus jogos.' },
  { id: 'prod-3', storeId: 'store-1', name: 'Fone de Ouvido Bluetooth', price: 899.90, stock: 30, category: 'Acessórios', imageUrl: 'https://picsum.photos/seed/prod3/300', description: 'Cancelamento de ruído e som imersivo.' },
  
  // Store 2 Products
  { id: 'prod-4', storeId: 'store-2', name: 'Vestido Floral', price: 350.00, stock: 25, category: 'Vestuário', imageUrl: 'https://picsum.photos/seed/prod4/300', description: 'Leve e elegante para o verão.' },
  { id: 'prod-5', storeId: 'store-2', name: 'Calça Jeans Premium', price: 450.00, stock: 40, category: 'Vestuário', imageUrl: 'https://picsum.photos/seed/prod5/300', description: 'Conforto e estilo em uma única peça.' },
  
  // Store 3 Products
  { id: 'prod-6', storeId: 'store-3', name: 'Tênis de Corrida', price: 799.99, stock: 18, category: 'Calçados', imageUrl: 'https://picsum.photos/seed/prod6/300', description: 'Amortecimento e performance para atletas.' },
  { id: 'prod-7', storeId: 'store-3', name: 'Sandália de Couro', price: 299.00, stock: 5, category: 'Calçados', imageUrl: 'https://picsum.photos/seed/prod7/300', description: 'Artesanal e de alta durabilidade.' },

  // Store 4 Products
  { id: 'prod-8', storeId: 'store-4', name: 'Luminária de Chão', price: 650.00, stock: 10, category: 'Decoração', imageUrl: 'https://picsum.photos/seed/prod8/300', description: 'Design industrial para sua sala.' },
];

export const mockRatings: Rating[] = [
    { id: 'rating-1', customerId: 'user-1', consultantId: 'user-2', score: 5, comment: 'Atendimento excelente!' },
    { id: 'rating-2', customerId: 'user-1', consultantId: 'user-2', score: 4, comment: 'Muito prestativo.' },
    { id: 'rating-3', customerId: 'user-1', consultantId: 'user-5', score: 3, comment: 'Demorou um pouco para responder.' },
];

export const mockSales: Sale[] = [
  { id: 'sale-1', productId: 'prod-1', storeId: 'store-1', quantity: 1, totalValue: 7499.99, date: '2024-07-22T14:30:00Z' },
  { id: 'sale-2', productId: 'prod-3', storeId: 'store-1', quantity: 2, totalValue: 1799.80, date: '2024-07-22T10:15:00Z' },
  { id: 'sale-3', productId: 'prod-6', storeId: 'store-3', quantity: 1, totalValue: 799.99, date: '2024-07-21T18:05:00Z' },
  { id: 'sale-4', productId: 'prod-4', storeId: 'store-2', quantity: 1, totalValue: 350.00, date: '2024-07-20T12:00:00Z' },
  { id: 'sale-5', productId: 'prod-5', storeId: 'store-2', quantity: 3, totalValue: 1350.00, date: '2024-07-19T16:45:00Z' },
  { id: 'sale-6', productId: 'prod-1', storeId: 'store-1', quantity: 1, totalValue: 7499.99, date: '2024-07-18T11:20:00Z' },
];
