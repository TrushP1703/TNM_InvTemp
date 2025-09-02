import type { TyreInvoiceInput, BatteryInvoiceInput, OutsourcedBatteryInvoiceInput } from './types';
import { v4 as uuidv4 } from 'uuid';

// All seed data is now handled by services/dataService.ts on the first application load.

const initialCustomer = {
    orderId: '', customerName: '', contact: '', billingAddress: '', shippingAddress: '',
    pincode: '', gst: '', salesman: '', leadSource: 'Website', 
    vehicleMake: '', vehicleModel: '', vehicleNo: '',
};

export const INITIAL_TYRE_INVOICE_INPUT: TyreInvoiceInput = {
  customer: initialCustomer,
  tyreSizes: [
    {
      id: uuidv4(), websitePrice: 10000, quantity: 4, tubeQty: 0, tubePrice: 0, costPerTyre: 7000,
      costPerTube: 0, brand: 'BrandX', pattern: 'P-123', sizeCode: '205/55R16', tltt: 'TL',
      slDot: 'SL123', vendor: 'Vendor A'
    }
  ],
  platformFee: 99,
  doorstepFee: 250,
  nozzleQty: 4,
  nozzlePrice: 50,
  exchangeValue: 0,
  advanceReceived: 0,
  advanceSource: '',
  couponCode: '',
  fullUpfrontPayment: true,
  manualDiscount: 0,
  additionalDiscountToggle: false,
  additionalDiscountAmount: 0,
  rsaChoice: 'NONE',
  rsaSku: '',
};

export const INITIAL_BATTERY_INVOICE_INPUT: BatteryInvoiceInput = {
  customer: initialCustomer,
  products: [
    {
      id: uuidv4(),
      model: 'Amaron AAM-FL-545106036',
      quantity: 1,
      websitePriceWithoutExchange: 5000,
      websitePriceWithExchange: 4000,
      cost: 3000,
      oldBatteryVendorPrice: 1000,
    }
  ],
  fitmentFee: 200,
  otherServiceFee: 0,
  platformFee: 99,
  advanceReceived: 0,
  advanceSource: '',
  couponCode: '',
  onlinePayment: true,
  rsaChoice: 'NONE',
  rsaSku: '',
  manualDiscount: 0,
};

export const INITIAL_OUTSOURCED_BATTERY_INVOICE_INPUT: OutsourcedBatteryInvoiceInput = {
  customer: initialCustomer,
  products: [
    {
      id: uuidv4(),
      model: 'Exide FMI0-ML700L',
      quantity: 1,
      websitePriceWithoutExchange: 6000,
      websitePriceWithExchange: 5000,
      cost: 4000,
      oldBatteryVendorPrice: 1200,
    }
  ],
  outsourcedFitmentFee: 300,
  otherServiceFee: 0,
  platformFee: 99,
  fitmentPartner: 'Local Garage LLC',
  partnerPayout: 250,
  advanceReceived: 0,
  advanceSource: '',
  couponCode: '',
  onlinePayment: true,
  rsaChoice: 'NONE',
  rsaSku: '',
  manualDiscount: 0,
};