import React from 'react';
import type { Customer } from '../types';
import { Card, Input } from './ui';

interface CustomerFormProps {
  customer: Customer;
  onChange: (field: keyof Customer, value: string) => void;
}

const CustomerForm: React.FC<CustomerFormProps> = ({ customer, onChange }) => {
  return (
    <Card title="Customer Details">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Input label="Order ID" value={customer.orderId} onChange={e => onChange('orderId', e.target.value)} required />
        <Input label="Customer Name" value={customer.customerName} onChange={e => onChange('customerName', e.target.value)} required />
        <Input label="Contact" value={customer.contact} onChange={e => onChange('contact', e.target.value)} required />
        <Input label="Billing Address" value={customer.billingAddress} onChange={e => onChange('billingAddress', e.target.value)} required />
        <Input label="Shipping Address" value={customer.shippingAddress} onChange={e => onChange('shippingAddress', e.target.value)} required />
        <Input label="Pincode" value={customer.pincode} onChange={e => onChange('pincode', e.target.value)} required />
        <Input label="GST" value={customer.gst} onChange={e => onChange('gst', e.target.value)} />
        <Input label="Salesman" value={customer.salesman} onChange={e => onChange('salesman', e.target.value)} required />
        <Input label="Lead Source" value={customer.leadSource} onChange={e => onChange('leadSource', e.target.value)} required />
        <Input label="Vehicle Make" value={customer.vehicleMake} onChange={e => onChange('vehicleMake', e.target.value)} required />
        <Input label="Vehicle Model" value={customer.vehicleModel} onChange={e => onChange('vehicleModel', e.target.value)} required />
        <Input label="Vehicle No." value={customer.vehicleNo} onChange={e => onChange('vehicleNo', e.target.value)} required />
      </div>
    </Card>
  );
};

export default CustomerForm;