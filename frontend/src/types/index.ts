// Core Types for BiteBridge

export type UserRole = 
  | 'customer'
  | 'restaurant'
  | 'kitchen'
  | 'delivery-partner'
  | 'delivery-manager'
  | 'admin'
  | 'finance'
  | 'support'
  | 'marketing'
  | 'analytics';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  isActive: boolean;
  accountStatus?: 'active' | 'suspended' | 'inactive';
  createdAt: string;
  lastLoginAt?: string;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  language: string;
  currency: 'INR';
}

export interface Address {
  id: string;
  userId: string;
  type: 'home' | 'work' | 'other';
  label: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  isDefault: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  cuisine: string[];
  image: string;
  coverImage?: string;
  address: Address;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  deliveryTime: number; // minutes
  deliveryFee: number;
  minimumOrder: number;
  minimumOrderEnabled?: boolean;
  pickupMinimumOrder?: number;
  dailyOrderLimitEnabled?: boolean;
  maxDailyOrders?: number;
  orderPause?: RestaurantOrderPause;
  isOpen: boolean;
  openingHours: OpeningHours[];
  holidays?: RestaurantHoliday[];
  tags: string[];
  isVerified: boolean;
  isFeatured: boolean;
  commissionRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface OpeningHours {
  day: string;
  open: string;
  close: string;
  isClosed: boolean;
}

export interface RestaurantHoliday {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  reason: string;
}

export type PauseReason =
  | 'Kitchen Overload'
  | 'Staff Shortage'
  | 'Ingredient Shortage'
  | 'Other';

export type PauseDurationMinutes = 15 | 30 | 60 | 120 | null;

export interface RestaurantOrderPause {
  isPaused: boolean;
  reason: PauseReason;
  customNote?: string;
  durationMinutes: PauseDurationMinutes;
  pausedAt: string;
  expiresAt: string | null;
}

export interface FoodCategory {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  image?: string;
  displayOrder: number;
  isActive: boolean;
}

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface AvailabilitySchedule {
  alwaysAvailable: boolean;
  days: Weekday[];
  startTime: string;
  endTime: string;
}

export type DietaryLabel =
  | 'Vegetarian'
  | 'Non-Vegetarian'
  | 'Vegan'
  | 'Eggless'
  | 'Gluten-Free'
  | 'Dairy-Free'
  | 'Jain Food';

export type FoodAllergen =
  | 'Milk'
  | 'Eggs'
  | 'Peanuts'
  | 'Tree Nuts'
  | 'Wheat'
  | 'Soy'
  | 'Fish'
  | 'Shellfish'
  | 'Sesame';

export type AllergenInfoStatus = 'declared' | 'not_provided';

export interface FoodItem {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  images?: string[];
  isVeg: boolean;
  dietaryLabels?: DietaryLabel[];
  isAvailable: boolean;
  isFeatured?: boolean;
  featuredPriority?: number;
  availabilitySchedule?: AvailabilitySchedule;
  preparationTime: number;
  calories?: number;
  allergens?: string[];
  allergenInfoStatus?: AllergenInfoStatus;
  crossContaminationWarning?: string;
  tags: string[];
  customizations?: FoodCustomization[];
  rating: number;
  reviewCount: number;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FoodCustomization {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  required: boolean;
  options: CustomizationOption[];
}

export interface CustomizationOption {
  id: string;
  name: string;
  price: number;
  isDefault?: boolean;
  isAvailable?: boolean;
}

export interface ComboMealItem {
  foodItemId: string;
  quantity: number;
}

export interface ComboMeal {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  image: string;
  items: ComboMealItem[];
  sellingPrice: number;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export type SpecialMenuType =
  | 'Breakfast'
  | 'Lunch'
  | 'Evening Snacks'
  | 'Dinner'
  | 'Custom';

export interface SpecialMenu {
  id: string;
  restaurantId: string;
  name: string;
  menuType: SpecialMenuType;
  description?: string;
  foodItemIds: string[];
  days: Weekday[];
  startTime: string;
  endTime: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type HappyHourTargetType = 'items' | 'categories';
export type HappyHourDiscountType = 'percentage' | 'fixed';
export type HappyHourStatus = 'Active' | 'Upcoming' | 'Expired' | 'Disabled';

export interface HappyHourDiscount {
  id: string;
  restaurantId: string;
  name: string;
  description?: string;
  targetType: HappyHourTargetType;
  targetIds: string[];
  discountType: HappyHourDiscountType;
  discountValue: number;
  days: Weekday[];
  startTime: string;
  endTime: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  foodItem: FoodItem;
  quantity: number;
  customizations: SelectedCustomization[];
  specialInstructions?: string;
}

export interface SelectedCustomization {
  customizationId: string;
  optionIds: string[];
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  restaurantId: string;
  deliveryPartnerId?: string;
  items: OrderItem[];
  status: OrderStatus;
  statusHistory: OrderStatusHistory[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentId?: string;
  address: Address;
  couponId?: string;
  couponDiscount?: number;
  specialInstructions?: string;
  estimatedDeliveryTime?: string;
  actualDeliveryTime?: string;
  otp?: string;
  rating?: number;
  review?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  foodItemId: string;
  foodItem: FoodItem;
  quantity: number;
  customizations: SelectedCustomization[];
  price: number;
  specialInstructions?: string;
}

export type OrderStatus = 
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partial';
export type PaymentMethod = 'cod' | 'card' | 'upi' | 'wallet' | 'netbanking';

export interface OrderStatusHistory {
  status: OrderStatus;
  timestamp: string;
  updatedBy: string;
  note?: string;
}

export interface KitchenOrder {
  id: string;
  orderId: string;
  orderNumber: string;
  items: KitchenOrderItem[];
  status: KitchenOrderStatus;
  priority: 'normal' | 'high' | 'urgent';
  specialInstructions?: string;
  startedAt?: string;
  completedAt?: string;
  estimatedPrepMinutes?: number;
  estimatedReadyTime?: string;
  assignedStaffId?: string;
}

export interface KitchenOrderItem {
  id: string;
  foodItemId: string;
  name: string;
  quantity: number;
  customizations: SelectedCustomization[];
  specialInstructions?: string;
  status: 'pending' | 'preparing' | 'ready';
}

export type KitchenOrderStatus = 'pending' | 'preparing' | 'ready' | 'completed';

export interface Delivery {
  id: string;
  orderId: string;
  orderNumber: string;
  deliveryPartnerId?: string;
  status: DeliveryStatus;
  restaurantAddress: Address;
  customerAddress: Address;
  restaurantCoordinates?: { lat: number; lng: number };
  customerCoordinates?: { lat: number; lng: number };
  distance?: number;
  estimatedDuration?: number;
  actualDuration?: number;
  otp?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  earnings: number;
  tip?: number;
  issueReported?: DeliveryIssue;
  createdAt: string;
  updatedAt: string;
}

export type DeliveryStatus = 
  | 'assigned'
  | 'accepted'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export interface DeliveryIssue {
  id: string;
  type: 'address_not_found' | 'customer_unavailable' | 'restaurant_closed' | 'vehicle_issue' | 'other';
  description: string;
  reportedAt: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface RiderAvailabilityEvent {
  id: string;
  partnerId: string;
  isOnline: boolean;
  changedAt: string;
}

export interface DeliveryPartner {
  id: string;
  userId: string;
  vehicleType: 'bicycle' | 'bike' | 'scooter' | 'car';
  vehicleNumber: string;
  licenseNumber: string;
  isOnline: boolean;
  currentLocation?: { lat: number; lng: number };
  currentZone?: string;
  rating: number;
  totalDeliveries: number;
  completedDeliveries: number;
  cancelledDeliveries: number;
  earnings: number;
  isVerified: boolean;
  documents: DeliveryDocument[];
  createdAt: string;
}

export interface DeliveryDocument {
  type: 'license' | 'vehicle_rc' | 'insurance' | 'aadhar' | 'pan';
  url: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed' | 'free_delivery';
  value: number;
  minimumOrder: number;
  maximumDiscount?: number;
  usageLimit: number;
  usedCount: number;
  userLimit: number;
  validFrom: string;
  validUntil: string;
  applicableRestaurants?: string[];
  applicableCategories?: string[];
  isActive: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  restaurantId?: string;
  foodItemId?: string;
  orderId: string;
  rating: number;
  comment: string;
  images?: string[];
  reply?: ReviewReply;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewReply {
  id: string;
  userId: string;
  userName: string;
  comment: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export type NotificationType = 
  | 'order_placed'
  | 'order_confirmed'
  | 'order_preparing'
  | 'order_ready'
  | 'order_picked_up'
  | 'order_out_for_delivery'
  | 'order_delivered'
  | 'order_cancelled'
  | 'delivery_assigned'
  | 'payment_received'
  | 'payment_failed'
  | 'review_received'
  | 'promo_offer'
  | 'system_alert';

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  description: string;
  attachments?: string[];
  assignedTo?: string;
  assignedAt?: string;
  resolvedAt?: string;
  resolution?: string;
  isEscalated?: boolean;
  escalationReason?: string;
  escalatedAt?: string;
  messages: TicketMessage[];
  relatedOrderId?: string;
  relatedRestaurantId?: string;
  relatedDeliveryId?: string;
  createdAt: string;
  updatedAt: string;
}

export type TicketType = 
  | 'order_issue'
  | 'delivery_issue'
  | 'payment_issue'
  | 'refund_request'
  | 'cancellation_request'
  | 'food_quality'
  | 'restaurant_complaint'
  | 'delivery_complaint'
  | 'account_issue'
  | 'other';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed';

export interface TicketMessage {
  id: string;
  ticketId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  message: string;
  attachments?: string[];
  isInternal: boolean;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  type: CampaignType;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  budget: number;
  spent: number;
  targetAudience: CustomerSegment;
  channels: string[];
  couponId?: string;
  bannerImage?: string;
  metrics: CampaignMetrics;
  createdAt: string;
  updatedAt: string;
}

export type CampaignType = 'discount' | 'cashback' | 'free_delivery' | 'referral' | 'loyalty' | 'festival' | 'new_user';
export type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface CustomerSegment {
  id: string;
  name: string;
  criteria: SegmentCriteria;
  userCount: number;
}

export interface SegmentCriteria {
  minOrders?: number;
  maxOrders?: number;
  minSpent?: number;
  maxSpent?: number;
  cuisines?: string[];
  cities?: string[];
  lastOrderDays?: number;
  isNewUser?: boolean;
}

export interface CampaignMetrics {
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  roi: number;
}

export interface Transaction {
  id: string;
  orderId: string;
  orderNumber: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  currency: 'INR';
  paymentMethod: PaymentMethod;
  paymentId?: string;
  gatewayResponse?: Record<string, unknown>;
  customerId: string;
  restaurantId?: string;
  deliveryPartnerId?: string;
  commissionAmount?: number;
  settlementAmount?: number;
  settledAt?: string;
  refundId?: string;
  refundAmount?: number;
  refundReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = 
  | 'order_payment'
  | 'restaurant_settlement'
  | 'delivery_payout'
  | 'refund'
  | 'commission'
  | 'platform_fee'
  | 'wallet_topup'
  | 'wallet_deduction';

export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'partial';

export interface Settlement {
  id: string;
  restaurantId: string;
  periodStart: string;
  periodEnd: string;
  totalOrders: number;
  grossAmount: number;
  commissionAmount: number;
  platformFee: number;
  taxAmount: number;
  netAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transactions: string[];
  paidAt?: string;
  createdAt: string;
}

export interface Payout {
  id: string;
  deliveryPartnerId: string;
  periodStart: string;
  periodEnd: string;
  totalDeliveries: number;
  grossEarnings: number;
  platformFee: number;
  taxAmount: number;
  tips: number;
  netAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  deliveries: string[];
  paidAt?: string;
  createdAt: string;
}

export interface Refund {
  id: string;
  orderId: string;
  transactionId: string;
  customerId: string;
  amount: number;
  reason: RefundReason;
  status: RefundStatus;
  requestedAt: string;
  processedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
}

export type RefundReason = 
  | 'order_cancelled'
  | 'food_quality'
  | 'wrong_item'
  | 'missing_item'
  | 'late_delivery'
  | 'customer_request'
  | 'restaurant_error'
  | 'delivery_error';

export type RefundStatus = 'requested' | 'approved' | 'rejected' | 'processing' | 'completed' | 'failed';

export interface AnalyticsData {
  orders: OrderAnalytics;
  revenue: RevenueAnalytics;
  customers: CustomerAnalytics;
  restaurants: RestaurantAnalytics;
  delivery: DeliveryAnalytics;
  food: FoodAnalytics;
}

export interface OrderAnalytics {
  totalOrders: number;
  ordersByStatus: Record<OrderStatus, number>;
  ordersByHour: number[];
  ordersByDay: number[];
  averageOrderValue: number;
  cancellationRate: number;
}

export interface RevenueAnalytics {
  totalRevenue: number;
  revenueByDay: number[];
  revenueByCategory: Record<string, number>;
  platformCommission: number;
  restaurantEarnings: number;
  deliveryEarnings: number;
}

export interface CustomerAnalytics {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  customerLifetimeValue: number;
  churnRate: number;
  averageOrderFrequency: number;
}

export interface RestaurantAnalytics {
  totalRestaurants: number;
  activeRestaurants: number;
  topRestaurants: RestaurantPerformance[];
  cuisinePopularity: Record<string, number>;
}

export interface RestaurantPerformance {
  restaurantId: string;
  name: string;
  orders: number;
  revenue: number;
  rating: number;
  avgDeliveryTime: number;
}

export interface DeliveryAnalytics {
  totalDeliveries: number;
  onTimeDeliveries: number;
  averageDeliveryTime: number;
  deliveryPartnerUtilization: number;
  zonePerformance: ZonePerformance[];
}

export interface ZonePerformance {
  zone: string;
  deliveries: number;
  avgTime: number;
  partners: number;
}

export interface FoodAnalytics {
  popularItems: PopularFoodItem[];
  cuisinePopularity: Record<string, number>;
  peakHours: number[];
  demandForecast: DemandForecast[];
}

export interface PopularFoodItem {
  foodItemId: string;
  name: string;
  restaurantName: string;
  orderCount: number;
  revenue: number;
  rating: number;
}

export interface DemandForecast {
  date: string;
  predictedOrders: number;
  confidence: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: unknown;
}

export interface TimeSeriesDataPoint {
  date: string;
  value: number;
  [key: string]: unknown;
}

export interface InventoryItem {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  minThreshold: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  lastRestocked: string;
}

export interface KitchenStaffMember {
  id: string;
  restaurantId: string;
  name: string;
  role: 'Head Chef' | 'Sous Chef' | 'Line Cook' | 'Pastry Chef' | 'Prep Cook';
  shift: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  status: 'active' | 'on_break' | 'off_duty';
  ordersPrepared: number;
  avgPrepTime: number;
  phone: string;
}

export type KitchenShiftType = 'Morning' | 'Afternoon' | 'Night';

export interface KitchenShift {
  id: string;
  staffId: string;
  staffName: string;
  shiftDate: string; // YYYY-MM-DD
  shiftType: KitchenShiftType;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface DeliveryZone {
  id: string;
  name: string;
  city: string;
  pincodes: string[];
  baseFee: number;
  estimatedTime: number;
  activePartners: number;
  isActive: boolean;
  surgeMultiplier: number;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

export interface FAQItem {
  id: string;
  category: 'Orders' | 'Payments' | 'Delivery' | 'Restaurants' | 'Account';
  question: string;
  answer: string;
  isPublished: boolean;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  entityType: 'restaurant' | 'delivery_partner' | 'customer';
  entityName: string;
  period: string;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  status: 'issued' | 'paid' | 'overdue';
  issuedAt: string;
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  themeColor: string;
  isActive: boolean;
  validUntil: string;
}

export interface ReferralProgram {
  id: string;
  name: string;
  referrerReward: number;
  refereeReward: number;
  minOrderAmount: number;
  totalReferrals: number;
  conversions: number;
  isActive: boolean;
}

export interface LoyaltyReward {
  id: string;
  title: string;
  pointsRequired: number;
  discountValue: number;
  description: string;
  isRedeemed?: boolean;
}

export interface PlatformSettings {
  platformName: string;
  defaultCommissionRate: number;
  gstRate: number;
  baseDeliveryFee: number;
  freeDeliveryThreshold: number;
  maintenanceMode: boolean;
  autoAssignDelivery: boolean;
  supportEmail: string;
  supportPhone: string;
}