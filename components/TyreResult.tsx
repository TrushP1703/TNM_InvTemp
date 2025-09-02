import React, { useState } from 'react';
import type { TyreCalculationResult } from '../types';
import { formatCurrency, formatPercent } from '../utils/formatter';
import { Card, Accordion, Button } from './ui';

interface TyreResultProps {
  data: TyreCalculationResult;
  onBack: () => void;
  onSave: () => Promise<void>;
  isEditing: boolean;
  addToast: (message: string, type: 'success' | 'error') => void;
}

const ResultRow: React.FC<{ label: string; value: string | number; isHeader?: boolean; className?: string }> = ({ label, value, isHeader, className }) => (
  <div className={`flex justify-between items-center py-2 px-3 ${isHeader ? 'font-bold text-lg' : 'text-sm'} ${className}`}>
    <span className={isHeader ? 'text-slate-800' : 'text-slate-600'}>{label}</span>
    <span className={isHeader ? 'text-sky-700' : 'text-slate-800 font-medium'}>{typeof value === 'number' ? formatCurrency(value) : value}</span>
  </div>
);

const TyreResult: React.FC<TyreResultProps> = ({ data, onBack, onSave, isEditing, addToast }) => {
  const [view, setView] = useState<'preview' | 'print'>('preview');
  const [isSaving, setIsSaving] = useState(false);

  if (!data) return null;
  const { results, breakdown, netInvoice, rsaAmount, grossMarginPercentage, inputs } = data;
  const nozzleTotal = inputs.nozzleQty * inputs.nozzlePrice;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave();
    } catch (error) {
      console.error("Failed to save invoice:", error);
      addToast(error instanceof Error ? error.message : "Could not save the invoice.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => {
    setView('print');
    setTimeout(() => {
        window.print();
    }, 50);
  };
  
  const PrintCustomerDetails: React.FC = () => (
     <div className="mb-4">
        <h2 className="p-1 font-bold text-lg border-b-2 border-black">Customer Details</h2>
        <div className="grid grid-cols-4 border border-t-0 border-slate-400 text-black">
            <div className="p-1 border-r border-slate-400"><strong>Customer Name:</strong> {inputs.customer.customerName}</div>
            <div className="p-1 border-r border-slate-400"><strong>Contact:</strong> {inputs.customer.contact}</div>
            <div className="p-1 border-r border-slate-400"><strong>Salesman:</strong> {inputs.customer.salesman}</div>
            <div className="p-1"><strong>Order ID:</strong> {inputs.customer.orderId}</div>
            <div className="p-1 border-r border-slate-400 border-t border-slate-400 col-span-2"><strong>Billing Address:</strong> {inputs.customer.billingAddress}</div>
            <div className="p-1 border-r border-slate-400 border-t border-slate-400 col-span-2"><strong>Shipping Address:</strong> {inputs.customer.shippingAddress}</div>
            <div className="p-1 border-r border-slate-400 border-t border-slate-400"><strong>Vehicle Make:</strong> {inputs.customer.vehicleMake}</div>
            <div className="p-1 border-r border-slate-400 border-t border-slate-400"><strong>Vehicle Model:</strong> {inputs.customer.vehicleModel}</div>
            <div className="p-1 border-t border-slate-400 col-span-2"><strong>Vehicle No.:</strong> {inputs.customer.vehicleNo}</div>
        </div>
    </div>
  );

  const renderContent = () => (
    <>
        {/* Preview Content */}
        <div className={view === 'preview' ? 'block space-y-6' : 'hidden'}>
        <Card>
            <ResultRow label="Net Invoice Amount" value={netInvoice} isHeader />
            <ResultRow label="Gross Margin" value={formatPercent(grossMarginPercentage)} className="bg-slate-50 rounded-md" />
        </Card>

        <Accordion title="Calculation Math Trail">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm">
            <ResultRow label="Tyres Website Total" value={breakdown.tyresTotal} />
            <ResultRow label="Tubes Website Total" value={breakdown.tubesTotal} />
            <ResultRow label="Product Invoice" value={breakdown.productInvoice} className="font-semibold border-t mt-2 pt-2" />
            <ResultRow label="Coupon Base" value={breakdown.couponBase} />
            <ResultRow label="Coupon Applied" value={breakdown.couponAmount} />
            <ResultRow label="Fully Paid Discount Base" value={breakdown.fullyPaidDiscountBase} />
            <ResultRow label="Fully Paid Discount" value={breakdown.fullyPaidDiscountAmount} />
            <ResultRow label="Website Offers Total" value={breakdown.websiteOffersTotal} />
            <ResultRow label="Discount Pot" value={breakdown.discountPot} className="font-semibold border-t mt-2 pt-2" />
            <ResultRow label="Allocation Factor" value={`${(breakdown.allocationFactor * 100).toFixed(4)}%`} />
            <ResultRow label="RSA Amount" value={rsaAmount} />
            <ResultRow label="Total Cost" value={breakdown.totalCost} />
            </div>
            <h4 className="font-semibold mt-4 mb-2 text-slate-700">Net Invoice Breakdown:</h4>
            <div className="space-y-1 text-sm bg-slate-50 p-3 rounded-md">
            {breakdown.netInvoiceBreakdown.map((item, i) => (
                <div key={i} className="flex justify-between">
                <span>{item.label}</span>
                <span className={item.value >= 0 ? 'text-emerald-700' : 'text-red-700'}>{formatCurrency(item.value)}</span>
                </div>
            ))}
            <div className="flex justify-between font-bold border-t pt-2 mt-2">
                <span>Pre-Clamp Total</span>
                <span>{formatCurrency(breakdown.preClampTotal)}</span>
            </div>
            </div>
        </Accordion>

        <Card title="Per-Size Breakdown">
            <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase">Size</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 uppercase">Selling Price</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 uppercase">Discount %</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 uppercase">PM %</th>
                </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                {results.map(r => (
                    <tr key={r.tyreSize.id}>
                    <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-slate-900">{r.tyreSize.sizeCode} ({r.tyreSize.quantity} units)</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600 text-right">{formatCurrency(r.sellingPricePerTyre)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600 text-right">{formatPercent(r.discountPercentage)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-600 text-right">{formatPercent(r.productMarginPercentage)}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
        </Card>
        </div>
        
        {/* Print View Content */}
        <div id="print-area" className={`${view === 'print' ? 'block' : 'hidden'} print:block`}>
            <div className="p-4 bg-white text-black text-sm">
            <div className="text-center mb-4"><h1 className="text-2xl font-bold">Order Invoice</h1></div>
            <PrintCustomerDetails />
            <div className="mb-4">
                <h2 className="p-1 font-bold text-lg border-b-2 border-black">Product Details</h2>
                <table className="w-full border-collapse border border-slate-400 text-black">
                    <thead>
                    <tr className="border-b-2 border-black bg-slate-100">
                        {['Brand', 'Pattern', 'Size Code', 'Qty', 'Website Price', 'Tyre Total', 'Selling Price', 'Selling Total', 'Discount %', 'PM %'].map(h => <th key={h} className="border border-slate-400 p-1 text-left font-semibold">{h}</th>)}
                    </tr>
                    </thead>
                    <tbody>
                    {results.map(r => (
                        <tr key={r.tyreSize.id}>
                        <td className="border border-slate-400 p-1">{r.tyreSize.brand}</td>
                        <td className="border border-slate-400 p-1">{r.tyreSize.pattern}</td>
                        <td className="border border-slate-400 p-1">{r.tyreSize.sizeCode}</td>
                        <td className="border border-slate-400 p-1 text-center">{r.tyreSize.quantity}</td>
                        <td className="border border-slate-400 p-1 text-right">{formatCurrency(r.tyreSize.websitePrice)}</td>
                        <td className="border border-slate-400 p-1 text-right">{formatCurrency(r.tyreSize.websitePrice * r.tyreSize.quantity)}</td>
                        <td className="border border-slate-400 p-1 text-right font-bold">{formatCurrency(r.sellingPricePerTyre)}</td>
                        <td className="border border-slate-400 p-1 text-right">{formatCurrency(r.sellingPricePerTyre * r.tyreSize.quantity)}</td>
                        <td className="border border-slate-400 p-1 text-right font-bold">{formatPercent(r.discountPercentage)}</td>
                        <td className="border border-slate-400 p-1 text-right font-bold">{formatPercent(r.productMarginPercentage)}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
                <div className="grid grid-cols-2 mt-2 gap-x-4">
                <div className="border border-slate-400">
                    {breakdown.netInvoiceBreakdown.map((item, i) => (
                    <div key={i} className="flex justify-between p-1 border-b border-slate-400"><span>{item.label}</span><span>{formatCurrency(item.value)}</span></div>
                    ))}
                    <div className="flex justify-between p-1 font-bold bg-slate-100 border-t-2 border-black"><span>Net Invoice Amount</span><span>{formatCurrency(netInvoice)}</span></div>
                </div>
                <div className="space-y-2">
                    <div className="border border-slate-400">
                    <div className="flex justify-between p-1"><span>Tubes Total</span><span>{formatCurrency(breakdown.tubesTotal)}</span></div>
                    <div className="flex justify-between p-1"><span>Nozzle Total</span><span>{formatCurrency(nozzleTotal)}</span></div>
                    </div>
                    <div className="border border-slate-400 p-1 font-bold text-center">Gross Margin: {formatPercent(grossMarginPercentage)}</div>
                    <div className="border border-slate-400 p-1">
                    <h3 className="font-bold">Vendor/Cost Details</h3>
                    {results.map(r => (
                        <div key={r.tyreSize.id} className="text-xs">
                        {r.tyreSize.sizeCode}: Cost/Tyre: {formatCurrency(r.tyreSize.costPerTyre)}, Cost/Tube: {formatCurrency(r.tyreSize.costPerTube)}, Vendor: {r.tyreSize.vendor}
                        </div>
                    ))}
                    </div>
                </div>
                </div>
            </div>
        </div>
    </>
  );


  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center print:hidden">
        <h1 className="text-3xl font-bold text-slate-800">{isEditing ? 'Viewing Invoice' : 'Calculation Result'}</h1>
        <div className="space-x-2">
          <Button onClick={onBack} variant="secondary" disabled={isSaving}>{isEditing ? 'Back to List' : 'New Calculation'}</Button>
          <Button onClick={handlePrint} disabled={isSaving}>Print Invoice</Button>
          <Button onClick={handleSave} variant="success" disabled={isSaving}>
            {isSaving ? 'Saving...' : (isEditing ? 'Update Invoice' : 'Save Invoice')}
          </Button>
        </div>
      </div>
      
      <div className="bg-white p-2 rounded-lg shadow-inner inline-flex space-x-1 print:hidden">
        <Button variant={view === 'preview' ? 'primary' : 'secondary'} onClick={() => setView('preview')}>Preview</Button>
        <Button variant={view === 'print' ? 'primary' : 'secondary'} onClick={() => setView('print')}>Print View</Button>
      </div>

      {renderContent()}
    </div>
  );
};

export default TyreResult;