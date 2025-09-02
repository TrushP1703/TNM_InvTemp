import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { TyreInvoiceInput, TyreSize, AdminData } from '../types';
import { INITIAL_TYRE_INVOICE_INPUT } from '../constants';
import { Card, Input, Button, Select, Toggle } from './ui';
import CustomerForm from './CustomerForm';

interface TyreFormProps {
  adminData: AdminData;
  onSubmit: (data: TyreInvoiceInput) => void;
  initialData?: TyreInvoiceInput;
}

const TyreForm: React.FC<TyreFormProps> = ({ adminData, onSubmit, initialData }) => {
  const [formData, setFormData] = useState<TyreInvoiceInput>(initialData || INITIAL_TYRE_INVOICE_INPUT);
  
  useEffect(() => {
    if(initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const handleTyreSizeChange = (id: string, field: keyof TyreSize, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      tyreSizes: prev.tyreSizes.map(ts => (ts.id === id ? { ...ts, [field]: value } : ts)),
    }));
  };

  const addTyreSize = () => {
    setFormData(prev => ({
      ...prev,
      tyreSizes: [...prev.tyreSizes, {
        id: uuidv4(), websitePrice: 0, quantity: 1, tubeQty: 0, tubePrice: 0, costPerTyre: 0,
        costPerTube: 0, brand: '', pattern: '', sizeCode: '', tltt: 'TL', slDot: '', vendor: ''
      }],
    }));
  };

  const removeTyreSize = (id: string) => {
    setFormData(prev => ({
      ...prev,
      tyreSizes: prev.tyreSizes.filter(ts => ts.id !== id),
    }));
  };

  const handleTopLevelChange = (field: keyof Omit<TyreInvoiceInput, 'customer' | 'tyreSizes'>, value: string | number | boolean) => {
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
      
      <Card title="Tyre Sizes">
        <div className="space-y-6">
          {formData.tyreSizes.map((tyreSize, index) => (
            <div key={tyreSize.id} className="p-4 border rounded-lg bg-slate-50/50 relative">
              <h3 className="font-semibold text-md text-slate-600 mb-4">Tyre #{index + 1}</h3>
              {formData.tyreSizes.length > 1 && (
                 <Button variant="danger" className="absolute top-2 right-2 !p-2 h-8 w-8" onClick={() => removeTyreSize(tyreSize.id)}>
                   X
                 </Button>
              )}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                 <Input label="Website Price (per tyre)" type="number" value={tyreSize.websitePrice} onChange={e => handleTyreSizeChange(tyreSize.id, 'websitePrice', parseFloat(e.target.value) || 0)} />
                 <Input label="Quantity" type="number" value={tyreSize.quantity} onChange={e => handleTyreSizeChange(tyreSize.id, 'quantity', parseInt(e.target.value, 10) || 0)} />
                 <Input label="Tube Qty" type="number" value={tyreSize.tubeQty} onChange={e => handleTyreSizeChange(tyreSize.id, 'tubeQty', parseInt(e.target.value, 10) || 0)} />
                 <Input label="Tube Price (unit)" type="number" value={tyreSize.tubePrice} onChange={e => handleTyreSizeChange(tyreSize.id, 'tubePrice', parseFloat(e.target.value) || 0)} />
                 <Input label="Cost per Tyre (unit)" type="number" value={tyreSize.costPerTyre} onChange={e => handleTyreSizeChange(tyreSize.id, 'costPerTyre', parseFloat(e.target.value) || 0)} />
                 <Input label="Cost per Tube (unit)" type="number" value={tyreSize.costPerTube} onChange={e => handleTyreSizeChange(tyreSize.id, 'costPerTube', parseFloat(e.target.value) || 0)} />
                 <Input label="Brand" value={tyreSize.brand} onChange={e => handleTyreSizeChange(tyreSize.id, 'brand', e.target.value)} />
                 <Input label="Pattern" value={tyreSize.pattern} onChange={e => handleTyreSizeChange(tyreSize.id, 'pattern', e.target.value)} />
                 <Input label="Size Code" value={tyreSize.sizeCode} onChange={e => handleTyreSizeChange(tyreSize.id, 'sizeCode', e.target.value)} />
                 <Select label="TL/TT" value={tyreSize.tltt} onChange={e => handleTyreSizeChange(tyreSize.id, 'tltt', e.target.value as 'TL' | 'TT')}>
                    <option value="TL">TL</option>
                    <option value="TT">TT</option>
                 </Select>
                 <Input label="SL/DOT" value={tyreSize.slDot} onChange={e => handleTyreSizeChange(tyreSize.id, 'slDot', e.target.value)} />
                 <Input label="Vendor" value={tyreSize.vendor} onChange={e => handleTyreSizeChange(tyreSize.id, 'vendor', e.target.value)} />
              </div>
            </div>
          ))}
        </div>
        <Button onClick={addTyreSize} variant="secondary" className="mt-4">Add Another Tyre Size</Button>
      </Card>
      
      <Card title="Charges & Adjustments">
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input label="Platform Fee" type="number" value={formData.platformFee} onChange={e => handleTopLevelChange('platformFee', parseFloat(e.target.value) || 0)} />
            <Input label="Doorstep/Handling Fee" type="number" value={formData.doorstepFee} onChange={e => handleTopLevelChange('doorstepFee', parseFloat(e.target.value) || 0)} />
            <Input label="Nozzle Qty" type="number" value={formData.nozzleQty} onChange={e => handleTopLevelChange('nozzleQty', parseInt(e.target.value, 10) || 0)} />
            <Input label="Nozzle Price" type="number" value={formData.nozzlePrice} onChange={e => handleTopLevelChange('nozzlePrice', parseFloat(e.target.value) || 0)} />
            <Input label="Exchange Value (Buyback)" type="number" value={formData.exchangeValue} onChange={e => handleTopLevelChange('exchangeValue', parseFloat(e.target.value) || 0)} />
            <Input label="Advance Received" type="number" value={formData.advanceReceived} onChange={e => handleTopLevelChange('advanceReceived', parseFloat(e.target.value) || 0)} />
            <Input label="Advance Source" value={formData.advanceSource} onChange={e => handleTopLevelChange('advanceSource', e.target.value)} />
            <Input label="Manual Discount" type="number" value={formData.manualDiscount} onChange={e => handleTopLevelChange('manualDiscount', parseFloat(e.target.value) || 0)} />
         </div>
      </Card>
      
      <Card title="Discounts & RSA">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            <Select label="Coupon Code" value={formData.couponCode} onChange={e => handleTopLevelChange('couponCode', e.target.value)}>
              <option value="">No Coupon</option>
              {adminData.coupons.filter(c => c.active && (c.appliesTo === 'ALL' || c.appliesTo === 'TYRE')).map(c => <option key={c.id} value={c.code}>{c.code}</option>)}
            </Select>
            <div className="pt-7">
               <Toggle label="Full Upfront Payment" enabled={formData.fullUpfrontPayment} onChange={val => handleTopLevelChange('fullUpfrontPayment', val)} />
            </div>
            <div className="space-y-2">
               <Toggle label="Additional Discount" enabled={formData.additionalDiscountToggle} onChange={val => handleTopLevelChange('additionalDiscountToggle', val)} />
                {formData.additionalDiscountToggle && (
                  <Input label="Additional Discount Amount" type="number" value={formData.additionalDiscountAmount} onChange={e => handleTopLevelChange('additionalDiscountAmount', parseFloat(e.target.value) || 0)} />
                )}
            </div>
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

export default TyreForm;