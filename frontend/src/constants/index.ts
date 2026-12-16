// Constants for BiteBridge

export const BRAND_COLORS = {
  primary: {
    orange: '#F97316',
    orangeLight: '#FB923C',
    orangeDark: '#EA580C',
  },
  secondary: {
    green: '#16A34A',
    greenLight: '#22C55E',
    greenDark: '#15803D',
  },
  neutral: {
    cream: '#FFF7ED',
    creamDark: '#FFEDD5',
    navy: '#0F172A',
    navyLight: '#1E293B',
  },
  accent: {
    gold: '#FACC15',
    goldLight: '#FDE047',
    goldDark: '#EAB308',
  },
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const ROUTES = {
  public: {
    home: '/',
    exploreRestaurants: '/explore/restaurants',
    exploreFood: '/explore/food',
    restaurantDetail: '/restaurant/:id',
    foodDetail: '/food/:id',
    about: '/about',
    contact: '/contact',
    becomeRestaurantPartner: '/partner/restaurant',
    becomeDeliveryPartner: '/partner/delivery',
    login: '/login',
    register: '/register',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
    privacy: '/privacy',
    terms: '/terms',
    unauthorized: '/unauthorized',
    notFound: '/404',
  },
  auth: {
    login: '/login',
    register: '/register',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
  },
  dashboard: {
    customer: '/customer',
    restaurant: '/restaurant',
    kitchen: '/kitchen',
    deliveryPartner: '/delivery-partner',
    deliveryManager: '/delivery-manager',
    admin: '/admin',
    finance: '/finance',
    support: '/support',
    marketing: '/marketing',
    analytics: '/analytics',
  },
} as const;

export const ROLE_ROUTES: Record<string, string> = {
  customer: ROUTES.dashboard.customer,
  restaurant: ROUTES.dashboard.restaurant,
  kitchen: ROUTES.dashboard.kitchen,
  'delivery-partner': ROUTES.dashboard.deliveryPartner,
  'delivery-manager': ROUTES.dashboard.deliveryManager,
  admin: ROUTES.dashboard.admin,
  finance: ROUTES.dashboard.finance,
  support: ROUTES.dashboard.support,
  marketing: ROUTES.dashboard.marketing,
  analytics: ROUTES.dashboard.analytics,
};

export const ROLE_LABELS: Record<string, string> = {
  customer: 'Customer',
  restaurant: 'Restaurant Owner',
  kitchen: 'Kitchen Staff',
  'delivery-partner': 'Delivery Partner',
  'delivery-manager': 'Delivery Manager',
  admin: 'Super Admin',
  finance: 'Finance Manager',
  support: 'Customer Support',
  marketing: 'Marketing Manager',
  analytics: 'Analytics & AI',
};

export const ROLE_ICONS: Record<string, string> = {
  customer: 'user',
  restaurant: 'store',
  kitchen: 'chef-hat',
  'delivery-partner': 'bike',
  'delivery-manager': 'map-pin',
  admin: 'shield',
  finance: 'dollar-sign',
  support: 'headphones',
  marketing: 'megaphone',
  analytics: 'bar-chart-2',
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready for Pickup',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready: 'bg-purple-100 text-purple-800',
  picked_up: 'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-cyan-100 text-cyan-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  partial: 'Partial',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  card: 'Credit/Debit Card',
  upi: 'UPI',
  wallet: 'Wallet',
  netbanking: 'Net Banking',
};

export const TICKET_PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const TICKET_PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-gray-100 text-gray-800',
  medium: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  urgent: 'bg-red-100 text-red-800',
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  waiting_customer: 'Waiting Customer',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const DELIVERY_STATUS_LABELS: Record<string, string> = {
  assigned: 'Assigned',
  accepted: 'Accepted',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Failed',
};

export const KITCHEN_ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
};

export const CUISINES = [
  'North Indian',
  'South Indian',
  'Chinese',
  'Italian',
  'Mexican',
  'Thai',
  'Japanese',
  'Korean',
  'Mediterranean',
  'Continental',
  'Biryani',
  'Kebabs',
  'Street Food',
  'Desserts',
  'Beverages',
  'Healthy',
  'Vegan',
  'Fast Food',
  'Pizza',
  'Burger',
  'Sandwich',
] as const;

export const CITIES = [
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Kanpur',
  'Nagpur',
  'Indore',
  'Thane',
  'Bhopal',
  'Visakhapatnam',
  'Pimpri-Chinchwad',
  'Patna',
  'Vadodara',
  'Ghaziabad',
] as const;

export const VEHICLE_TYPES = [
  { value: 'bicycle', label: 'Bicycle', icon: 'bike' },
  { value: 'bike', label: 'Bike', icon: 'bike' },
  { value: 'scooter', label: 'Scooter', icon: 'bike' },
  { value: 'car', label: 'Car', icon: 'car' },
] as const;

export const CURRENCY = {
  code: 'INR',
  symbol: '₹',
  locale: 'en-IN',
} as const;

export const DATE_FORMATS = {
  short: 'dd MMM yyyy',
  long: 'dd MMMM yyyy',
  time: 'HH:mm',
  dateTime: 'dd MMM yyyy, HH:mm',
  iso: "yyyy-MM-dd'T'HH:mm:ss.SSSxxx",
} as const;

export const PAGINATION = {
  defaultPageSize: 10,
  pageSizeOptions: [10, 20, 50, 100],
} as const;

export const DEMO_CREDENTIALS = {
  email: 'demo@bitebridge.com',
  password: 'demo123',
} as const;

export const STORAGE_KEYS = {
  authToken: 'bitebridge_auth_token',
  user: 'bitebridge_user',
  cart: 'bitebridge_cart',
  theme: 'bitebridge_theme',
  preferences: 'bitebridge_preferences',
  recentSearches: 'bitebridge_recent_searches',
  platformState: 'bitebridge_platform_state_v1',
} as const;

export const API_ENDPOINTS = {
  auth: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    logout: '/api/auth/logout',
    refresh: '/api/auth/refresh',
    forgotPassword: '/api/auth/forgot-password',
    resetPassword: '/api/auth/reset-password',
  },
  users: {
    profile: '/api/users/profile',
    addresses: '/api/users/addresses',
    orders: '/api/users/orders',
    favorites: '/api/users/favorites',
  },
  restaurants: {
    list: '/api/restaurants',
    detail: '/api/restaurants/:id',
    menu: '/api/restaurants/:id/menu',
  },
  orders: {
    create: '/api/orders',
    list: '/api/orders',
    detail: '/api/orders/:id',
    track: '/api/orders/:id/track',
    cancel: '/api/orders/:id/cancel',
    rate: '/api/orders/:id/rate',
  },
  cart: {
    get: '/api/cart',
    add: '/api/cart/add',
    update: '/api/cart/update',
    remove: '/api/cart/remove',
    clear: '/api/cart/clear',
  },
  payments: {
    create: '/api/payments/create',
    verify: '/api/payments/verify',
    refund: '/api/payments/refund',
  },
} as const;

export const MOCK_DELAY = 500;
export const TOAST_DURATION = 4000;
export const ANIMATION_DURATION = 200;