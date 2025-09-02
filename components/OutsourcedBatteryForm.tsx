import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { OutsourcedBatteryInvoiceInput, AdminData, BatteryProduct } from '../types';
import { INITIAL_OUTSOURCED_BATTERY_INVOICE_INPUT } from '../constants';
import { Card, Input, Button, Select, Toggle } from './ui';
import CustomerForm from './CustomerForm';

interface OutsourcedBatteryFormProps {
  adminData: AdminData;
  onSubmit: (data: OutsourcedBatteryInvoiceInput) => void;
  initialData?: OutsourcedBatteryInvoiceInput;
}

const OutsourcedBatteryForm: React.FC<OutsourcedBatteryFormProps> = ({ adminData, onSubmit, initialData }) => {
  const [formData, setFormData] = useState<OutsourcedBatteryInvoiceInput>(initialData || INITIAL_OUTSOURCED_BATTERY_INVOICE_INPUT);

  useEffect(() => {
    if(initialData) {
      setFormData(initialData);
    }
  }, [initialData]);
  
  const handleProductChange = (id: string, field: keyof BatteryProduct, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.map(p => (p.id === id ? { ...p, [field]: value } : p)),
    }));
  };

  const addProduct = () => {
    setFormData(prev => ({
      ...prev,
      products: [...prev.products, {
        id: uuidv4(), model: '', quantity: 1, websitePriceWithoutExchange: 0,
        websitePriceWithExchange: 0, cost: 0, oldBatteryVendorPrice: 0,
      }],
    }));
  };

  const removeProduct = (id: string) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.filter(p => p.id !== id),
    }));
  };

  const handleTopLevelChange = (field: keyof Omit<OutsourcedBatteryInvoiceInput, 'customer' | 'products'>, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
       <CustomerForm 
        customer={formData.customer}
        onChange={(field, value) => setFormData(prev => ({...prev, customer: {...prev.customer, [field]: value}}))}
      />
      
      <Card title="Battery Products">
        <div className="space-y-6">
          {formData.products.map((product, index) => (
            <div key={product.id} className="p-4 border rounded-lg bg-slate-50/50 relative">
              <h3 className="font-semibold text-md text-slate-600 mb-4">Battery #{index + 1}</h3>
              {formData.products.length > 1 && (
                 <Button variant="danger" className="absolute top-2 right-2 !p-2 h-8 w-8" onClick={() => removeProduct(product.id)}>
                   X
                 </Button>
              )}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                 <Input containerClassName="col-span-full" label="Model/Brand" value={product.model} onChange={e => handleProductChange(product.id, 'model', e.target.value)} />
                 <Input label="Price (No Exchange)" type="number" value={product.websitePriceWithoutExchange} onChange={e => handleProductChange(product.id, 'websitePriceWithoutExchange', parseFloat(e.target.value) || 0)} />
                 <Input label="Price (With Exchange)" type="number" value={product.websitePriceWithExchange} onChange={e => handleProductChange(product.id, 'websitePriceWithExchange', parseFloat(e.target.value) || 0)} />
                 <Input label="Quantity" type="number" value={product.quantity} onChange={e => handleProductChange(product.id, 'quantity', parseInt(e.target.value, 10) || 0)} />
                 <Input label="Cost (per unit)" type="number" value={product.cost} onChange={e => handleProductChange(product.id, 'cost', parseFloat(e.target.value) || 0)} />
                 <Input label="Old Battery Vendor Price" type="number" value={product.oldBatteryVendorPrice} onChange={e => handleProductChange(product.id, 'oldBatteryVendorPrice', parseFloat(e.target.value) || 0)} />
              </div>
            </div>
          ))}
        </div>
        <Button onClick={addProduct} variant="secondary" className="mt-4">Add Another Battery</Button>
      </Card>

      <Card title="Charges & Adjustments">
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input label="Outsourced Fitment Fee" type="number" value={formData.outsourcedFitmentFee} onChange={e => handleTopLevelChange('outsourcedFitmentFee', parseFloat(e.target.value) || 0)} />
            <Input label="Other Service Fee" type="number" value={formData.otherServiceFee} onChange={e => handleTopLevelChange('otherServiceFee', parseFloat(e.target.value) || 0)} />
            <Input label="Platform Fee" type="number" value={formData.platformFee} onChange={e => handleTopLevelChange('platformFee', parseFloat(e.target.value) || 0)} />
            <Input label="Advance Received" type="number" value={formData.advanceReceived} onChange={e => handleTopLevelChange('advanceReceived', parseFloat(e.target.value) || 0)} />
            <Input label="Advance Source" value={formData.advanceSource} onChange={e => handleTopLevelChange('advanceSource', e.target.value)} />
            <Input label="Manual Discount" type="number" value={formData.manualDiscount} onChange={e => handleTopLevelChange('manualDiscount', parseFloat(e.target.value) || 0)} />
         </div>
      </Card>
      
      <Card title="Outsourcing Details">
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Fitment Partner Name" value={formData.fitmentPartner} onChange={e => handleTopLevelChange('fitmentPartner', e.target.value)} />
            <Input label="Partner Payout (Your Cost)" type="number" value={formData.partnerPayout} onChange={e => handleTopLevelChange('partnerPayout', parseFloat(e.target.value) || 0)} />
         </div>
      </Card>

      <Card title="Discounts & RSA">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            <Select label="Coupon Code" value={formData.couponCode} onChange={e => handleTopLevelChange('couponCode', e.target.value)}>
              <option value="">No Coupon</option>
              {adminData.coupons.filter(c => c.active && (c.appliesTo === 'ALL' || c.appliesTo === 'BATTERY')).map(c => <option key={c.id} value={c.code}>{c.code}</option>)}
            </Select>
            <div className="pt-7">
               <Toggle label="Online Payment" enabled={formData.onlinePayment} onChange={val => handleTopLevelChange('onlinePayment', val)} />
            </div>
            <div />
            <Select label="RSA Choice" value={formData.rsaChoice} onChange={e => handleTopLevelChange('rsaChoice', e.target.value as 'NONE' | 'YES' | 'FREE')}>
              <option value="NONE">None</option>
              <option value="YES">Yes (Paid)</option>
              <option value="FREE">Free</option>
            </Select>
            {formData.rsaChoice === 'YES' && (
              <Select label="RSA SKU" value={formData.rsaSku} onChange={e => handleTopLevelChange('rsaSku', e.target.value)}>
                <option value="">Select RSA</option>
                {adminData.rsas.filter(r => r.active).map(r => <option key={r.id} value={r.sku}>{r.name} - {r.sku}</option>)}
              </Select>
            )}
        </div>
      </Card>

      <div className="flex justify-end pt-4">
        <Button type="submit" variant="success" className="text-lg px-8 py-3">
          {initialData ? 'Recalculate & Preview' : 'Calculate & Preview'}
        </Button>
      </div>
    </form>
  );
};

export default OutsourcedBatteryForm;