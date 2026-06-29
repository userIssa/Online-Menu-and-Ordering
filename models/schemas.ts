import mongoose, { Schema, Document, Model } from 'mongoose';

// Clear cached models in development to allow hot-reload to pick up schema changes
if (process.env.NODE_ENV === 'development') {
  delete (mongoose.models as any).Event;
  delete (mongoose.models as any).MenuItem;
  delete (mongoose.models as any).Cart;
  delete (mongoose.models as any).CartItem;
  delete (mongoose.models as any).Order;
}

// --- EVENT ---
export interface IEvent extends Document {
  name: string;
  date: Date;
  isActive: boolean;
  tagline?: string;
  note?: string;
  requirePayment: boolean;
  showImages: boolean;
  showDescriptions: boolean;
  backgroundUrl?: string;
  useFrostedGlass: boolean;
}

const EventSchema = new Schema<IEvent>({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
  tagline: { type: String, default: '' },
  note: { type: String, default: '' },
  requirePayment: { type: Boolean, default: true },
  showImages: { type: Boolean, default: true },
  showDescriptions: { type: Boolean, default: true },
  backgroundUrl: { type: String, default: '' },
  useFrostedGlass: { type: Boolean, default: false },
});

export const Event: Model<IEvent> = mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);

// --- MENU ITEM ---
export interface IMenuItem extends Document {
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  eventId: mongoose.Types.ObjectId;
  isAvailable: boolean;
}

const MenuItemSchema = new Schema<IMenuItem>({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true }, // e.g. 'Starters', 'Mains', 'Drinks', 'Desserts'
  imageUrl: { type: String, required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  isAvailable: { type: Boolean, default: true }
});

export const MenuItem: Model<IMenuItem> = mongoose.models.MenuItem || mongoose.model<IMenuItem>('MenuItem', MenuItemSchema);

// --- CART ---
export interface ICartMember {
  name: string;
  sessionId: string;
}

export interface ICart extends Document {
  joinCode: string; // 6-character unique code
  tableLocation: string;
  eventId: mongoose.Types.ObjectId;
  members: ICartMember[];
  status: 'open' | 'pending' | 'paid' | 'expired' | 'delivered';
  expiresAt: Date;
  createdBy: string; // sessionId
}

const CartSchema = new Schema<ICart>({
  joinCode: { type: String, required: true, unique: true },
  tableLocation: { type: String, required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  members: [{
    name: { type: String, required: true },
    sessionId: { type: String, required: true }
  }],
  status: { type: String, enum: ['open', 'pending', 'paid', 'expired', 'delivered'], default: 'open' },
  expiresAt: { type: Date, required: true },
  createdBy: { type: String, required: true }
});

// TTL index on expiresAt. This will automatically delete the cart when expiresAt is reached.
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Cart: Model<ICart> = mongoose.models.Cart || mongoose.model<ICart>('Cart', CartSchema);

// --- CART ITEM ---
export interface ICartItem extends Document {
  cartId: mongoose.Types.ObjectId;
  memberSessionId: string;
  memberName: string;
  menuItemId: mongoose.Types.ObjectId;
  quantity: number;
  expiresAt: Date; // Mirrors the parent cart's expiresAt for TTL cleanup
}

const CartItemSchema = new Schema<ICartItem>({
  cartId: { type: Schema.Types.ObjectId, ref: 'Cart', required: true },
  memberSessionId: { type: String, required: true },
  memberName: { type: String, required: true },
  menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  quantity: { type: Number, default: 1 },
  expiresAt: { type: Date, required: true }
});

// TTL index on expiresAt so that items are cleaned up at the same time as the cart.
CartItemSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CartItem: Model<ICartItem> = mongoose.models.CartItem || mongoose.model<ICartItem>('CartItem', CartItemSchema);

// --- ORDER ---
export interface IOrderSnapshotItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  memberName: string;
  memberSessionId: string;
}

export interface IOrder extends Document {
  cartId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  paymentRef: string;
  paymentType: 'individual' | 'full';
  paidBy: string; // memberName or sessionId, or list of names
  itemsSnapshot: IOrderSnapshotItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'delivered';
  createdAt: Date;
}

const OrderSchema = new Schema<IOrder>({
  cartId: { type: Schema.Types.ObjectId, ref: 'Cart', required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  paymentRef: { type: String, required: true },
  paymentType: { type: String, enum: ['individual', 'full'], required: true },
  paidBy: { type: String, required: true },
  itemsSnapshot: [{
    menuItemId: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    memberName: { type: String, required: true },
    memberSessionId: { type: String, required: true }
  }],
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'delivered'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

export const Order: Model<IOrder> = mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
