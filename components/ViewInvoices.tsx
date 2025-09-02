import React, { useState, useMemo } from 'react';
import type { HydratedSavedInvoice, User } from '../types';
import { Card, Button, Input, Modal } from './ui';
import { formatCurrency } from '../utils/formatter';

interface ViewInvoicesProps {
  invoices: HydratedSavedInvoice[];
  onEdit: (invoice: HydratedSavedInvoice) => void;
  onView: (invoice: HydratedSavedInvoice) => void;
  onRemove: (invoiceId: string) => Promise<void>;
  currentUser: User;
}

const ViewInvoices: React.FC<ViewInvoicesProps> = ({ invoices, onEdit, onView, onRemove, currentUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<HydratedSavedInvoice | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const filteredInvoices = useMemo(() => {
    // Invoices are pre-sorted by the API, so no need to sort here
    const cleanedSearchTerm = searchTerm.trim().toLowerCase();
    if (!cleanedSearchTerm) {
      return invoices;
    }
    
    return invoices.filter(inv =>
      inv.orderId.toLowerCase().includes(cleanedSearchTerm) ||
      inv.customerName.toLowerCase().includes(cleanedSearchTerm)
    );
  }, [invoices, searchTerm]);
  
  const handleRemoveClick = (invoice: HydratedSavedInvoice) => {
    setInvoiceToDelete(invoice);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!invoiceToDelete) return;
    setIsSaving(true);
    try {
      await onRemove(invoiceToDelete.id);
      setIsDeleteModalOpen(false);
      setInvoiceToDelete(null);
      setDeleteConfirmText('');
    } catch (e) {
      // Error toast is handled by the parent
      console.error("Failed to remove invoice", e);
    } finally {
      setIsSaving(false);
    }
  };
  
  const canManageInvoices = currentUser.role === 'Admin';

  return (
    <>
      <Card title="Saved Invoices">
        <div className="mb-4">
          <Input 
            label="Search by Order ID or Customer Name"
            placeholder="Type to search..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Order ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredInvoices.length > 0 ? filteredInvoices.map(invoice => (
                <tr key={invoice.id}>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{invoice.orderId}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{invoice.customerName}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600 capitalize">{invoice.invoiceType}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">{new Date(invoice.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-800 text-right font-semibold">{formatCurrency(invoice.data.netInvoice)}</td>
                  <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <Button variant="secondary" onClick={() => onView(invoice)}>View</Button>
                    <Button variant="primary" onClick={() => onEdit(invoice)}>Recalculate</Button>
                    {canManageInvoices && <Button variant="danger" onClick={() => handleRemoveClick(invoice)}>Remove</Button>}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-500">No invoices found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      
      <Modal 
        isOpen={isDeleteModalOpen} 
        onClose={() => {
            setIsDeleteModalOpen(false);
            setInvoiceToDelete(null);
            setDeleteConfirmText('');
        }} 
        title={`Delete Invoice: ${invoiceToDelete?.orderId}?`}
      >
        <div className="space-y-4">
            <p className="text-sm text-slate-700">
                This action is reversible by an administrator, but the invoice will be hidden from view. An audit log of this action will be created.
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
                    setInvoiceToDelete(null);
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
                {isSaving ? 'Deleting...' : 'Delete Invoice'}
            </Button>
        </div>
      </Modal>
    </>
  );
};

export default ViewInvoices;