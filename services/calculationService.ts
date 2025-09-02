import type { TyreInvoiceInput, TyreCalculationResult, TyreSizeResult, Coupon, RSA, TyreCalculationBreakdown, BatteryInvoiceInput, BatteryCalculationResult, BatteryCalculationBreakdown, BatteryProductResult, OutsourcedBatteryInvoiceInput, OutsourcedBatteryCalculationResult } from '../types';

export const calculateTyreInvoice = (
  inputs: TyreInvoiceInput,
  coupons: Coupon[],
  rsas: RSA[]
): TyreCalculationResult => {
  // 1. & 2. Tyres & Tubes Total
  const tyresTotal = inputs.tyreSizes.reduce((sum, tyre) => sum + tyre.websitePrice * tyre.quantity, 0);
  const tubesTotal = inputs.tyreSizes.reduce((sum, tyre) => sum + tyre.tubePrice * tyre.tubeQty, 0);

  // 3. Product Invoice
  const productInvoice = tyresTotal + tubesTotal;

  // 4. Coupon Calculation
  const selectedCoupon = coupons.find(c => c.code === inputs.couponCode && c.active);
  let couponAmount = 0;
  let couponBase = 0;
  let couponPercent = 0;
  let couponCap: number | undefined;

  if (selectedCoupon) {
    couponBase = Math.max(productInvoice - inputs.exchangeValue, 0);
    couponPercent = selectedCoupon.percent;
    couponCap = selectedCoupon.cap;

    if (couponPercent === 0 && couponCap && couponCap > 0) {
      // This is a flat discount, capped by the base value
      couponAmount = Math.min(couponCap, couponBase);
    } else {
      const calculatedDiscount = couponBase * (couponPercent / 100);
      couponAmount = couponCap ? Math.min(calculatedDiscount, couponCap) : calculatedDiscount;
    }
  }


  // 5. Fully-paid Discount (1%)
  let fullyPaidDiscountAmount = 0;
  let fullyPaidDiscountBase = 0;
  if (inputs.fullUpfrontPayment) {
    fullyPaidDiscountBase = productInvoice - inputs.exchangeValue - couponAmount + inputs.platformFee;
    fullyPaidDiscountAmount = Math.max(fullyPaidDiscountBase, 0) * 0.01;
  }

  // 6. Website Offers Total
  const websiteOffersTotal = couponAmount + fullyPaidDiscountAmount;

  // 7. Choose Discount Path & Calculate Discount Pot
  let discountPot = 0;
  if (inputs.additionalDiscountToggle) {
    // FIX: Removed manualDiscount from this pot. It's applied at the end to prevent double-counting.
    discountPot = inputs.additionalDiscountAmount + fullyPaidDiscountAmount;
  } else {
    // FIX: Removed manualDiscount from this pot. It's applied at the end to prevent double-counting.
    discountPot = websiteOffersTotal;
  }

  // 8. Allocate Discount Pot
  const tyreWebsiteValueTotal = inputs.tyreSizes.reduce((sum, tyre) => sum + tyre.websitePrice * tyre.quantity, 0);
  const allocationFactor = discountPot / (tyreWebsiteValueTotal || 1);

  // 9. & Margins Per-size
  const results: TyreSizeResult[] = inputs.tyreSizes.map(tyre => {
    const sellingPricePerTyre = Math.round(Math.max(0, tyre.websitePrice * (1 - allocationFactor)));
    const discountPercentage = tyre.websitePrice > 0 ? (1 - sellingPricePerTyre / tyre.websitePrice) * 100 : 0;
    
    const sizeRevenue = (sellingPricePerTyre * tyre.quantity) + (tyre.tubePrice * tyre.tubeQty);
    const sizeCost = (tyre.costPerTyre * tyre.quantity) + (tyre.costPerTube * tyre.tubeQty);
    const productMarginPercentage = sizeRevenue > 0 ? ((sizeRevenue - sizeCost) / sizeRevenue) * 100 : 0;

    return { tyreSize: tyre, sellingPricePerTyre, discountPercentage, productMarginPercentage, sizeRevenue, sizeCost };
  });

  // 10. RSA Amount
  let rsaAmount = 0;
  if (inputs.rsaChoice === 'YES') {
    const selectedRsa = rsas.find(r => r.sku === inputs.rsaSku && r.active);
    rsaAmount = selectedRsa ? selectedRsa.specialPrice : 0;
  }

  // 11. Net Invoice
  const nozzleTotal = inputs.nozzleQty * inputs.nozzlePrice;
  const netInvoiceBreakdown: {label: string, value: number}[] = [];
  let preClampTotal = 0;

  if (inputs.additionalDiscountToggle) {
    preClampTotal = productInvoice - inputs.advanceReceived - inputs.exchangeValue + inputs.platformFee + nozzleTotal + inputs.doorstepFee - inputs.additionalDiscountAmount - fullyPaidDiscountAmount - inputs.manualDiscount + rsaAmount;
    netInvoiceBreakdown.push({ label: 'Product Invoice', value: productInvoice });
    netInvoiceBreakdown.push({ label: 'Advance Received', value: -inputs.advanceReceived });
    netInvoiceBreakdown.push({ label: 'Exchange Value', value: -inputs.exchangeValue });
    netInvoiceBreakdown.push({ label: 'Platform Fee', value: inputs.platformFee });
    netInvoiceBreakdown.push({ label: 'Nozzle Total', value: nozzleTotal });
    netInvoiceBreakdown.push({ label: 'Doorstep/Handling/Shipping', value: inputs.doorstepFee });
    netInvoiceBreakdown.push({ label: 'Additional Discount', value: -inputs.additionalDiscountAmount });
    netInvoiceBreakdown.push({ label: 'Fully-Paid Discount', value: -fullyPaidDiscountAmount });
    netInvoiceBreakdown.push({ label: 'Manual Discount', value: -inputs.manualDiscount });
    netInvoiceBreakdown.push({ label: 'RSA Amount', value: rsaAmount });
  } else {
    preClampTotal = productInvoice - inputs.advanceReceived - inputs.exchangeValue + inputs.platformFee + nozzleTotal + inputs.doorstepFee - websiteOffersTotal - inputs.manualDiscount + rsaAmount;
    netInvoiceBreakdown.push({ label: 'Product Invoice', value: productInvoice });
    netInvoiceBreakdown.push({ label: 'Advance Received', value: -inputs.advanceReceived });
    netInvoiceBreakdown.push({ label: 'Exchange Value', value: -inputs.exchangeValue });
    netInvoiceBreakdown.push({ label: 'Platform Fee', value: inputs.platformFee });
    netInvoiceBreakdown.push({ label: 'Nozzle Total', value: nozzleTotal });
    netInvoiceBreakdown.push({ label: 'Doorstep/Handling/Shipping', value: inputs.doorstepFee });
    netInvoiceBreakdown.push({ label: 'Website Offers Total', value: -websiteOffersTotal });
    netInvoiceBreakdown.push({ label: 'Manual Discount', value: -inputs.manualDiscount });
    netInvoiceBreakdown.push({ label: 'RSA Amount', value: rsaAmount });
  }

  const netInvoice = preClampTotal < 1 ? 0 : preClampTotal;

  // 12. Gross Margin
  const totalCost = results.reduce((sum, result) => sum + result.sizeCost, 0);
  const grossMarginPercentage = netInvoice > 0 ? ((netInvoice - totalCost) / netInvoice) * 100 : 0;
  
  const breakdown: TyreCalculationBreakdown = {
    tyresTotal, tubesTotal, productInvoice, couponBase, couponPercent, couponCap, couponAmount,
    fullyPaidDiscountBase, fullyPaidDiscountAmount, websiteOffersTotal, discountPot, allocationFactor,
    netInvoiceBreakdown, preClampTotal, totalCost
  };

  return { inputs, results, breakdown, netInvoice, rsaAmount, grossMarginPercentage };
};

export const calculateBatteryInvoice = (
  inputs: BatteryInvoiceInput,
  coupons: Coupon[],
  rsas: RSA[]
): BatteryCalculationResult => {
  
  // 1. Totals & Exchange Offer
  const totalWithoutExchange = inputs.products.reduce((sum, p) => sum + p.websitePriceWithoutExchange * p.quantity, 0);
  const totalWithExchange = inputs.products.reduce((sum, p) => sum + p.websitePriceWithExchange * p.quantity, 0);
  const totalExchangeOffer = totalWithoutExchange - totalWithExchange;

  // 2. Coupon
  const couponBase = totalWithoutExchange;
  const selectedCoupon = coupons.find(c => c.code === inputs.couponCode && c.active);
  let couponAmount = 0;
  if (selectedCoupon) {
    if (selectedCoupon.percent === 0 && selectedCoupon.cap && selectedCoupon.cap > 0) {
      couponAmount = Math.min(selectedCoupon.cap, couponBase);
    } else {
      const calculatedDiscount = couponBase * (selectedCoupon.percent / 100);
      couponAmount = selectedCoupon.cap ? Math.min(calculatedDiscount, selectedCoupon.cap) : calculatedDiscount;
    }
  }

  // 3. Online Payment Discount
  const onlinePaymentBase = totalWithoutExchange;
  const onlinePaymentDiscount = inputs.onlinePayment ? onlinePaymentBase * 0.01 : 0;

  // 4. Discount Pot & Allocation
  // FIX: Manual discount is applied at the end, not allocated to products, to fix double-counting.
  const totalDiscountForAllocation = couponAmount + onlinePaymentDiscount;
  const allocationFactor = totalDiscountForAllocation / (totalWithoutExchange || 1);

  // 5. Per-product calculations
  const results: BatteryProductResult[] = inputs.products.map(p => {
    const offerPrice = p.websitePriceWithoutExchange * (1 - allocationFactor);
    const discountPercentage = p.websitePriceWithoutExchange > 0 ? (1 - offerPrice / p.websitePriceWithoutExchange) * 100 : 0;
    const productMarginPercentage = offerPrice > 0 ? ((offerPrice - p.cost) / offerPrice) * 100 : 0;
    
    const exchangeOfferPerUnit = p.websitePriceWithoutExchange - p.websitePriceWithExchange;
    const vendorPriceGstFree = p.oldBatteryVendorPrice / 1.18;
    let oldBatteryMarginPercentage = 0;
    if (vendorPriceGstFree > 0) {
      oldBatteryMarginPercentage = ((vendorPriceGstFree - exchangeOfferPerUnit) / vendorPriceGstFree) * 100;
    }

    return { product: p, offerPrice, discountPercentage, productMarginPercentage, oldBatteryMarginPercentage };
  });

  // 6. Subtotals
  const productSubtotal = results.reduce((sum, r) => sum + r.offerPrice * r.product.quantity, 0);
  const subtotalWithFees = productSubtotal + inputs.fitmentFee + inputs.otherServiceFee + inputs.platformFee;
  
  // 7. RSA Amount
  let rsaAmount = 0;
  if (inputs.rsaChoice === 'YES') {
      const selectedRsa = rsas.find(r => r.sku === inputs.rsaSku && r.active);
      rsaAmount = selectedRsa ? selectedRsa.specialPrice : 0;
  }

  // 8. Net Invoice
  const preClampTotal = subtotalWithFees + rsaAmount - inputs.advanceReceived - totalExchangeOffer - inputs.manualDiscount;
  const netInvoice = preClampTotal < 1 ? 0 : preClampTotal;
  
  const netInvoiceBreakdown: {label: string, value: number}[] = [
    { label: 'Product Subtotal', value: productSubtotal },
    { label: 'Fitment Fee', value: inputs.fitmentFee },
    { label: 'Other Service Fee', value: inputs.otherServiceFee },
    { label: 'Platform Fee', value: inputs.platformFee },
    { label: 'RSA Amount', value: rsaAmount },
    { label: 'Advance Received', value: -inputs.advanceReceived },
    { label: 'Exchange Offer Deduction', value: -totalExchangeOffer },
    { label: 'Manual Discount', value: -inputs.manualDiscount },
  ];
  
  // 9. Gross Margin
  const totalCost = inputs.products.reduce((sum, p) => sum + p.cost * p.quantity, 0);
  const grossMarginPercentage = netInvoice > 0 ? ((netInvoice - totalCost) / netInvoice) * 100 : 0;
  
  const breakdown: BatteryCalculationBreakdown = {
    totalWithoutExchange,
    totalWithExchange,
    totalExchangeOffer,
    couponBase,
    couponAmount,
    onlinePaymentDiscount,
    discountPot: totalDiscountForAllocation,
    allocationFactor,
    productSubtotal,
    subtotalWithFees,
    rsaAmount,
    netInvoiceBreakdown,
    preClampTotal,
    totalCost,
  };

  return {
    inputs,
    results,
    breakdown,
    netInvoice,
    grossMarginPercentage,
  };
};

export const calculateOutsourcedBatteryInvoice = (
  inputs: OutsourcedBatteryInvoiceInput,
  coupons: Coupon[],
  rsas: RSA[]
): OutsourcedBatteryCalculationResult => {
  // 1. Totals & Exchange Offer
  const totalWithoutExchange = inputs.products.reduce((sum, p) => sum + p.websitePriceWithoutExchange * p.quantity, 0);
  const totalWithExchange = inputs.products.reduce((sum, p) => sum + p.websitePriceWithExchange * p.quantity, 0);
  const totalExchangeOffer = totalWithoutExchange - totalWithExchange;

  // 2. Coupon
  const couponBase = totalWithoutExchange;
  const selectedCoupon = coupons.find(c => c.code === inputs.couponCode && c.active);
  let couponAmount = 0;
  if (selectedCoupon) {
    if (selectedCoupon.percent === 0 && selectedCoupon.cap && selectedCoupon.cap > 0) {
      couponAmount = Math.min(selectedCoupon.cap, couponBase);
    } else {
      const calculatedDiscount = couponBase * (selectedCoupon.percent / 100);
      couponAmount = selectedCoupon.cap ? Math.min(calculatedDiscount, selectedCoupon.cap) : calculatedDiscount;
    }
  }

  // 3. Online Payment Discount
  const onlinePaymentBase = totalWithoutExchange;
  const onlinePaymentDiscount = inputs.onlinePayment ? onlinePaymentBase * 0.01 : 0;
  
  // 4. Offer price (per unit) - Manual discount is applied at the end, not allocated to products
  const totalDiscountForAllocation = couponAmount + onlinePaymentDiscount;
  const allocationFactor = totalDiscountForAllocation / (totalWithoutExchange || 1);

  // 5. Per-product calculations
  const results: BatteryProductResult[] = inputs.products.map(p => {
    const offerPrice = p.websitePriceWithoutExchange * (1 - allocationFactor);
    const discountPercentage = p.websitePriceWithoutExchange > 0 ? (1 - offerPrice / p.websitePriceWithoutExchange) * 100 : 0;
    const productMarginPercentage = offerPrice > 0 ? ((offerPrice - p.cost) / offerPrice) * 100 : 0;
    
    const exchangeOfferPerUnit = p.websitePriceWithoutExchange - p.websitePriceWithExchange;
    const vendorPriceGstFree = p.oldBatteryVendorPrice / 1.18;
    let oldBatteryMarginPercentage = 0;
    if (vendorPriceGstFree > 0) {
      oldBatteryMarginPercentage = ((vendorPriceGstFree - exchangeOfferPerUnit) / vendorPriceGstFree) * 100;
    }

    return { product: p, offerPrice, discountPercentage, productMarginPercentage, oldBatteryMarginPercentage };
  });

  // 6. Subtotals
  const productSubtotal = results.reduce((sum, r) => sum + r.offerPrice * r.product.quantity, 0);
  const subtotalWithFees = productSubtotal + inputs.outsourcedFitmentFee + inputs.otherServiceFee + inputs.platformFee;
  
  // 7. RSA Amount
  let rsaAmount = 0;
  if (inputs.rsaChoice === 'YES') {
      const selectedRsa = rsas.find(r => r.sku === inputs.rsaSku && r.active);
      rsaAmount = selectedRsa ? selectedRsa.specialPrice : 0;
  }

  // 8. Net Invoice
  const preClampTotal = subtotalWithFees + rsaAmount - inputs.advanceReceived - inputs.manualDiscount - totalExchangeOffer;
  const netInvoice = preClampTotal < 1 ? 0 : preClampTotal;
  
  const netInvoiceBreakdown: {label: string, value: number}[] = [
    { label: 'Product Subtotal', value: productSubtotal },
    { label: 'Outsourced Fitment Fee', value: inputs.outsourcedFitmentFee },
    { label: 'Other Service Fee', value: inputs.otherServiceFee },
    { label: 'Platform Fee', value: inputs.platformFee },
    { label: 'RSA Amount', value: rsaAmount },
    { label: 'Advance Received', value: -inputs.advanceReceived },
    { label: 'Manual Discount', value: -inputs.manualDiscount },
    { label: 'Exchange Offer Deduction', value: -totalExchangeOffer },
  ];
  
  // 9. Gross Margin (Outsourced specific logic)
  const totalCost = inputs.products.reduce((sum, p) => sum + p.cost * p.quantity, 0);
  const numerator = subtotalWithFees - totalCost - inputs.partnerPayout - inputs.manualDiscount;
  const denominator = subtotalWithFees;
  const grossMarginPercentage = denominator > 0 ? (numerator / denominator) * 100 : 0;

  const breakdown: BatteryCalculationBreakdown = {
    totalWithoutExchange,
    totalWithExchange,
    totalExchangeOffer,
    couponBase,
    couponAmount,
    onlinePaymentDiscount,
    discountPot: totalDiscountForAllocation,
    allocationFactor,
    productSubtotal,
    subtotalWithFees,
    rsaAmount,
    netInvoiceBreakdown,
    preClampTotal,
    totalCost,
  };

  return {
    inputs,
    results,
    breakdown,
    netInvoice,
    grossMarginPercentage,
  };
};