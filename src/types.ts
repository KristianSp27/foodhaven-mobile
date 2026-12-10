export type Food = {
  id: string;
  name: string;
  price: number;
  cookTime: string;
  tags: string[];
  origins: string[];
  imageUrl: string;
  stars: number;
  favorite: boolean;
  createdBy: string;
  createdAt: number;
};

export type FoodInput = Omit<Food, 'id' | 'createdBy' | 'createdAt'>;

export type OrderItem = {
  foodId: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

export type OrderStatus = 'NEW' | 'PAID' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'CARD';

export type Order = {
  id: string;
  userId: string;
  name: string;
  address: string;
  location: { lat: number; lng: number } | null;
  deliveryTime: number;
  contactless: boolean;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: number;
};

export type OrderInput = Omit<Order, 'id' | 'createdAt'>;

export type Profile = {
  uid: string;
  name: string;
  email: string;
  address: string;
  photo: string;
  isAdmin: boolean;
};

export type CartItem = { food: Pick<Food, 'id' | 'name' | 'price' | 'imageUrl'>; quantity: number };
