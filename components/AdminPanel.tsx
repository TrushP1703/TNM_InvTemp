import React, { useState } from 'react';
import type { AdminData, Coupon, RSA, User } from '../types';
import { Card, Input, Button, Toggle, Select, Modal } from './ui';

interface AdminPanelProps {
  data: AdminData;
  onAddCoupon: (coupon: Omit<Coupon, 'id'>) => Promise<void>;
  onSaveCoupon: (coupon: Coupon) => Promise<void>;
  onRemoveCoupon: (couponId: string) => Promise<void>;
  onAddRsa: (rsa: Omit<RSA, 'id'>) => Promise<void>;
  onSaveRsa: (rsa: RSA) => Promise<void>;
  onRemoveRsa: (rsaId: string) => Promise<void>;
  currentUser: User;
  addToast: (message: string, type: 'success' | 'error') => void;
}

const emptyCoupon: Omit<Coupon, 'id'> = { code: '', percent: 0, cap: 0, appliesTo: 'ALL', active: true };
const emptyRsa: Omit<RSA, 'id'> = { sku: '', name: '', specialPrice: 0, active: true };

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  data, 
  onAddCoupon, onSaveCoupon, onRemoveCoupon,
  onAddRsa, onSaveRsa, onRemoveRsa,
  addToast
}) => {
  const [editingCoupon, setEditingCoupon] = useState<Coupon | Omit<Coupon, 'id'> | null>(null);
  const [editingRsa, setEditingRsa] = useState<RSA | Omit<RSA, 'id'> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{id: string, name: string, type: 'Coupon' | 'RSA'} | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  
  const handleCouponChange = <K extends keyof Coupon>(key: K, value: Coupon[K]) => {
    if (editingCoupon) setEditingCoupon({ ...editingCoupon, [key]: value });
  };
  
  const handleRsaChange = <K extends keyof RSA>(key: K, value: RSA[K]) => {
    if (editingRsa) setEditingRsa({ ...editingRsa, [key]: value });
  };

  const saveCoupon = async () => {
    if (!editingCoupon || !editingCoupon.code) {
        addToast("Coupon code cannot be empty.", "error");
        return;
    };
    setIsSaving(true);
    try {
      if ('id' in editingCoupon && editingCoupon.id) {
        await onSaveCoupon(editingCoupon as Coupon);
      } else {
        await onAddCoupon(editingCoupon);
      }
      setEditingCoupon(null);
    } catch (e: any) {
      console.error("Failed to save coupon", e);
      addToast(e.message || "Could not save coupon.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const saveRsa = async () => {
    if (!editingRsa || !editingRsa.sku || !editingRsa.name) {
        addToast("RSA SKU and Name cannot be empty.", "error");
        return;
    }
    setIsSaving(true);
    try {
      if ('id' in editingRsa && editingRsa.id) {
        await onSaveRsa(editingRsa as RSA);
      } else {
        await onAddRsa(editingRsa);
      }
      setEditingRsa(null);
    } catch (e: any) {
      console.error("Failed to save RSA plan", e);
      addToast(e.message || "Could not save RSA plan.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveClick = (item: {id: string, name: string, type: 'Coupon' | 'RSA'}) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  }

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsSaving(true);
    try {
      if (itemToDelete.type === 'Coupon') {
        await onRemoveCoupon(itemToDelete.id);
      } else {
        await onRemoveRsa(itemToDelete.id);
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      setDeleteConfirmText('');
    } catch (e: any) {
      addToast(e.message || `Error removing ${itemToDelete.type}.`, "error");
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="space-y-8">
      <Card title="Manage Coupons">
        {!editingCoupon ? (
          <>
            <ul className="space-y-3 mb-4">
              {data.coupons.map(coupon => (
                <li key={coupon.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-md">
                  <div>
                    <span className={`font-bold ${coupon.active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{coupon.code}</span>
                    <span className="text-sm text-slate-500 ml-3">({coupon.percent}% off, cap ₹{coupon.cap || 'None'}, applies to {coupon.appliesTo})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => setEditingCoupon(coupon)} disabled={isSaving}>Edit</Button>
                    <Button variant="danger" onClick={() => handleRemoveClick({id: coupon.id, name: coupon.code, type: 'Coupon'})} disabled={isSaving}>Remove</Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button onClick={() => setEditingCoupon(emptyCoupon)} disabled={isSaving}>Add New Coupon</Button>
          </>
        ) : (
          <div className="space-y-4 p-4 border rounded-lg bg-slate-50">
            <h3 className="text-lg font-semibold">{('id' in editingCoupon && editingCoupon.id) ? 'Edit' : 'Add'} Coupon</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Code" value={editingCoupon.code} onChange={e => handleCouponChange('code', e.target.value.toUpperCase())} />
              <Input label="Percent (%)" type="number" value={editingCoupon.percent} onChange={e => handleCouponChange('percent', parseFloat(e.target.value) || 0)} />
              <Input label="Cap (₹, optional)" type="number" value={editingCoupon.cap || ''} onChange={e => handleCouponChange('cap', parseFloat(e.target.value) || undefined)} />
               <Select label="Applies To" value={editingCoupon.appliesTo} onChange={e => handleCouponChange('appliesTo', e.target.value as Coupon['appliesTo'])}>
                 <option value="ALL">ALL</option>
                 <option value="TYRE">TYRE</option>
                 <option value="BATTERY">BATTERY</option>
               </Select>
            </div>
             <Toggle label="Active" enabled={editingCoupon.active} onChange={enabled => handleCouponChange('active', enabled)} />
            <div className="flex gap-4">
              <Button onClick={saveCoupon} disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Coupon'}</Button>
              <Button variant="secondary" onClick={() => setEditingCoupon(null)} disabled={isSaving}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>
      
      <Card title="Manage RSA Plans">
         {!editingRsa ? (
          <>
            <ul className="space-y-3 mb-4">
              {data.rsas.map(rsa => (
                <li key={rsa.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-md">
                  <div>
                    <span className={`font-bold ${rsa.active ? 'text-slate-800' : 'text-slate-400 line-through'}`}>{rsa.sku}</span>
                    <span className="text-sm text-slate-500 ml-3">({rsa.name} - ₹{rsa.specialPrice})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => setEditingRsa(rsa)} disabled={isSaving}>Edit</Button>
                    <Button variant="danger" onClick={() => handleRemoveClick({id: rsa.id, name: rsa.sku, type: 'RSA'})} disabled={isSaving}>Remove</Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button onClick={() => setEditingRsa(emptyRsa)} disabled={isSaving}>Add New RSA Plan</Button>
          </>
        ) : (
          <div className="space-y-4 p-4 border rounded-lg bg-slate-50">
            <h3 className="text-lg font-semibold">{('id' in editingRsa && editingRsa.id) ? 'Edit' : 'Add'} RSA Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="SKU" value={editingRsa.sku} onChange={e => handleRsaChange('sku', e.target.value.toUpperCase())} />
              <Input label="Name" value={editingRsa.name} onChange={e => handleRsaChange('name', e.target.value)} />
              <Input label="Special Price (₹)" type="number" value={editingRsa.specialPrice} onChange={e => handleRsaChange('specialPrice', parseFloat(e.target.value) || 0)} />
            </div>
             <Toggle label="Active" enabled={editingRsa.active} onChange={enabled => handleRsaChange('active', enabled)} />
            <div className="flex gap-4">
              <Button onClick={saveRsa} disabled={isSaving}>{isSaving ? 'Saving...' : 'Save RSA Plan'}</Button>
              <Button variant="secondary" onClick={() => setEditingRsa(null)} disabled={isSaving}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>

      <Modal 
        isOpen={isDeleteModalOpen} 
        onClose={() => {
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
            setDeleteConfirmText('');
        }} 
        title={`Delete ${itemToDelete?.type}: ${itemToDelete?.name}?`}
      >
        <div className="space-y-4">
            <p className="text-sm text-slate-700">
                This action is irreversible. The {itemToDelete?.type?.toLowerCase()} will be permanently deleted.
            </p>
            <p className="text-sm font-medium text-slate-800">
                Please type <strong className="text-red-600">DELETE</strong> to confirm.
            </p>
            <Input 
                label="Confirmation"
                value={deleteConfirmText}
                onChange={e => setDeleteConfirmText(e.target.value)}
                autoFocus
            />
        </div>
        <div className="flex justify-end gap-4 mt-6 pt-4 border-t">
            <Button 
                variant="secondary" 
                onClick={() => {
                    setIsDeleteModalOpen(false);
                    setItemToDelete(null);
                    setDeleteConfirmText('');
                }}
                disabled={isSaving}
            >
                Cancel
            </Button>
            <Button 
                variant="danger" 
                onClick={handleConfirmDelete}
                disabled={deleteConfirmText !== 'DELETE' || isSaving}
            >
                {isSaving ? 'Deleting...' : `Delete ${itemToDelete?.type}`}
            </Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminPanel;
