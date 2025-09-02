export enum View {
  Login = 'LOGIN', // Note: This view is now unused but kept for structure
  TyreForm = 'TYRE_FORM',
  TyreResult = 'TYRE_RESULT',
  BatteryForm = 'BATTERY_FORM',
  BatteryResult = 'BATTERY_RESULT',
  OutsourcedBatteryForm = 'OUTSOURCED_BATTERY_FORM',
  OutsourcedBatteryResult = 'OUTSOURCED_BATTERY_RESULT',
  Admin = 'ADMIN',
  ViewInvoices = 'VIEW_INVOICES',
}

export type Role = 'Admin' | 'User';

// Represents a user on the frontend. Contains only safe, non-sensitive data provided by the API.
export interface User {
  id: string;
  email: string;
  role: Role;
}

export interface Customer {
  orderId: string;
  customerName: string;
  contact: string;
  billingAddress: string;
  shippingAddress: string;
  pincode: string;
  gst: string;
  salesman: string;
  leadSource: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleNo: string;
}

export interface TyreSize {
  id: string;
  websitePrice: number;
  quantity: number;
  tubeQty: number;
  tubePrice: number;
  costPerTyre: number;
  costPerTube: number;
  brand: string;
  pattern: string;
  sizeCode: string;
  tltt: 'TL' | 'TT';
  slDot: string;
  vendor: string;
}

export interface TyreInvoiceInput {
  customer: Customer;
  tyreSizes: TyreSize[];
  platformFee: number;
  doorstepFee: number;
  nozzleQty: number;
  nozzlePrice: number;
  exchangeValue: number;
  advanceReceived: number;
  advanceSource: string;
  couponCode: string;
  fullUpfrontPayment: boolean;
  manualDiscount: number;
  additionalDiscountToggle: boolean;
  additionalDiscountAmount: number;
  rsaChoice: 'NONE' | 'YES' | 'FREE';
  rsaSku: string;
}

export interface BatteryProduct {
  id: string;
  model: string;
  quantity: number;
  websitePriceWithoutExchange: number;
  websitePriceWithExchange: number;
  cost: number;
  oldBatteryVendorPrice: number;
}


export interface BatteryInvoiceInput {
  customer: Customer;
  products: BatteryProduct[];
  fitmentFee: number;
  otherServiceFee: number;
  platformFee: number;
  advanceReceived: number;
  advanceSource: string;
  couponCode: string;
  onlinePayment: boolean;
  rsaChoice: 'NONE' | 'YES' | 'FREE';
  rsaSku: string;
  manualDiscount: number;
}

export interface OutsourcedBatteryInvoiceInput {
  customer: Customer;
  products: BatteryProduct[];
  outsourcedFitmentFee: number;
  otherServiceFee: number;
  platformFee: number;
  fitmentPartner: string;
  partnerPayout: number;
  advanceReceived: number;
  advanceSource: string;
  couponCode: string;
  onlinePayment: boolean;
  rsaChoice: 'NONE' | 'YES' | 'FREE';
  rsaSku: string;
  manualDiscount: number;
}

export interface Coupon {
  id: string;
  code: string;
  percent: number;
  cap?: number;
  appliesTo: 'TYRE' | 'BATTERY' | 'ALL';
  active: boolean;
}

export interface RSA {
  id: string;
  sku: string;
  name: string;
  specialPrice: number;
  active: boolean;
}

// Represents the data sent from the API bootstrap endpoint
export interface AdminData {
  coupons: Coupon[];
  rsas: RSA[];
  users: User[];
}

export interface TyreCalculationBreakdown {
  tyresTotal: number;
  tubesTotal: number;
  productInvoice: number;
  couponBase: number;
  couponPercent: number;
  couponCap?: number;
  couponAmount: number;
  fullyPaidDiscountBase: number;
  fullyPaidDiscountAmount: number;
  websiteOffersTotal: number;
  discountPot: number;
  allocationFactor: number;
  netInvoiceBreakdown: { label: string; value: number }[];
  preClampTotal: number;
  totalCost: number;
}

export interface BatteryCalculationBreakdown {
  totalWithoutExchange: number;
  totalWithExchange: number;
  totalExchangeOffer: number;
  couponBase: number;
  couponAmount: number;
  onlinePaymentDiscount: number;
  discountPot: number;
  allocationFactor: number;
  productSubtotal: number;
  subtotalWithFees: number;
  rsaAmount: number;
  netInvoiceBreakdown: { label: string; value: number }[];
  preClampTotal: number;
  totalCost: number;
}

export interface TyreSizeResult {
  tyreSize: TyreSize;
  sellingPricePerTyre: number;
  discountPercentage: number;
  productMarginPercentage: number;
  sizeRevenue: number;
  sizeCost: number;
}

export interface BatteryProductResult {
  product: BatteryProduct;
  offerPrice: number;
  discountPercentage: number;
  productMarginPercentage: number;
  oldBatteryMarginPercentage: number;
}


export interface TyreCalculationResult {
  inputs: TyreInvoiceInput;
  results: TyreSizeResult[];
  breakdown: TyreCalculationBreakdown;
  netInvoice: number;
  rsaAmount: number;
  grossMarginPercentage: number;
}

export interface BatteryCalculationResult {
  inputs: BatteryInvoiceInput;
  results: BatteryProductResult[];
  breakdown: BatteryCalculationBreakdown;
  netInvoice: number;
  grossMarginPercentage: number;
}

export interface OutsourcedBatteryCalculationResult {
  inputs: OutsourcedBatteryInvoiceInput;
  results: BatteryProductResult[];
  breakdown: BatteryCalculationBreakdown;
  netInvoice: number;
  grossMarginPercentage: number;
}

export type InvoiceType = 'tyre' | 'battery' | 'outsourced';
export type AnyCalculationResult = TyreCalculationResult | BatteryCalculationResult | OutsourcedBatteryCalculationResult;

// Represents the invoice data once the JSON has been parsed on the client
export type HydratedSavedInvoice = {
    id: string;
    invoiceType: InvoiceType;
    createdAt: string;
    orderId: string;
    customerName: string;
    data: AnyCalculationResult; // This now holds the fully parsed result_json
};

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export type AuditLogAction = 'DELETE_USER' | 'DELETE_INVOICE';

export interface AuditLog {
    id: string;
    admin_user_id: string;
    action: AuditLogAction;
    target_id: string;
    details: string; 
    created_at: string;
}

export interface SaveInvoicePayload {
    invoiceType: InvoiceType;
    result: AnyCalculationResult;
}
