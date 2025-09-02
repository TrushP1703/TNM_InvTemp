import React, { useState, useEffect, useCallback } from 'react';
import { View } from './types';
import type { AdminData, TyreCalculationResult, TyreInvoiceInput, BatteryCalculationResult, BatteryInvoiceInput, OutsourcedBatteryInvoiceInput, OutsourcedBatteryCalculationResult, HydratedSavedInvoice, AnyCalculationResult, InvoiceType, Coupon, RSA, User } from './types';
import { apiClient } from './src/services/apiClient';
import { calculateTyreInvoice, calculateBatteryInvoice, calculateOutsourcedBatteryInvoice } from './services/calculationService';
import { useToasts } from './hooks/useToasts';
import TyreForm from './components/TyreForm';
import TyreResult from './components/TyreResult';
import BatteryForm from './components/BatteryForm';
import BatteryResult from './components/BatteryResult';
import OutsourcedBatteryForm from './components/OutsourcedBatteryForm';
import OutsourcedBatteryResult from './components/OutsourcedBatteryResult';
import AdminPanel from './components/AdminPanel';
import ViewInvoices from './components/ViewInvoices';
import { Button } from './components/ui';
import { ToastContainer } from './components/Toast';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.ViewInvoices);
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [savedInvoices, setSavedInvoices] = useState<HydratedSavedInvoice[]>([]);
  
  const [activeResult, setActiveResult] = useState<AnyCalculationResult | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<HydratedSavedInvoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toasts, addToast, removeToast } = useToasts();

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    try {
        const bootstrapData = await apiClient.getBootstrapData();
        setAdminData({
            users: bootstrapData.users,
            coupons: bootstrapData.coupons,
            rsas: bootstrapData.rsas,
        });
        setCurrentUser(bootstrapData.currentUser);
        
        const invoices = await apiClient.getInvoices();
        setSavedInvoices(invoices);

        setCurrentView(View.ViewInvoices);
    } catch (error: any) {
        console.error("Failed to load initial data:", error);
        addToast(error.message || "Failed to load application data. You may not be authorized. Please refresh.", "error");
    } finally {
        setIsLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    // With Cloudflare Access, the app only loads if the user is authenticated.
    // So, we can immediately fetch the necessary data.
    loadInitialData();
  }, [loadInitialData]);
  
  const hasPermission = useCallback((permission: 'canViewAdminPanel' | 'canManageUsers') => {
      if (!currentUser) return false;
      // In the new model, only Admins have special permissions.
      return currentUser.role === 'Admin';
  }, [currentUser]);

  const calculateAndShowResult = useCallback((type: InvoiceType, data: any) => {
    if (!adminData) return;
    let result: AnyCalculationResult;
    let nextView: View;

    switch (type) {
      case 'tyre': result = calculateTyreInvoice(data, adminData.coupons, adminData.rsas); nextView = View.TyreResult; break;
      case 'battery': result = calculateBatteryInvoice(data, adminData.coupons, adminData.rsas); nextView = View.BatteryResult; break;
      case 'outsourced': result = calculateOutsourcedBatteryInvoice(data, adminData.coupons, adminData.rsas); nextView = View.OutsourcedBatteryResult; break;
    }

    setActiveResult(result);
    setCurrentView(nextView);
  }, [adminData]);
  
  const handleSaveInvoice = useCallback(async (result: AnyCalculationResult, type: InvoiceType) => {
    try {
      const newInvoice = await apiClient.saveInvoice(result, type);
      setSavedInvoices(prev => [newInvoice, ...prev].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      addToast('Invoice saved successfully!', 'success');
      setCurrentView(View.ViewInvoices);
    } catch (error: any) {
      addToast(error.message || "Failed to save invoice", "error");
    }
  }, [addToast]);

  const handleUpdateInvoice = useCallback(async (result: AnyCalculationResult) => {
    addToast('Updating invoices is not supported in this version.', 'info');
    setCurrentView(View.ViewInvoices);
  }, [addToast]);
  
  const handleRemoveInvoice = useCallback(async (invoiceId: string) => {
    try {
      await apiClient.removeInvoice(invoiceId);
      setSavedInvoices(prev => prev.filter(inv => inv.id !== invoiceId));
      addToast('Invoice removed successfully!', 'success');
    } catch (error: any) {
        addToast(`Error: ${error.message}`, 'error');
    }
  }, [addToast]);

  const handleEditInvoice = useCallback((invoice: HydratedSavedInvoice) => {
    setEditingInvoice(invoice);
    switch (invoice.invoiceType) {
      case 'tyre': setCurrentView(View.TyreForm); break;
      case 'battery': setCurrentView(View.BatteryForm); break;
      case 'outsourced': setCurrentView(View.OutsourcedBatteryForm); break;
    }
  }, []);
  
  const handleViewInvoice = useCallback((invoice: HydratedSavedInvoice) => {
    setActiveResult(invoice.data);
    setEditingInvoice(invoice);
    switch (invoice.invoiceType) {
      case 'tyre': setCurrentView(View.TyreResult); break;
      case 'battery': setCurrentView(View.BatteryResult); break;
      case 'outsourced': setCurrentView(View.OutsourcedBatteryResult); break;
    }
  }, []);
  
  const handleBackToInvoices = useCallback(() => {
    setActiveResult(null);
    setEditingInvoice(null);
    setCurrentView(View.ViewInvoices);
  }, []);
  
  const handleNewCalculation = useCallback((view: View) => {
    setActiveResult(null);
    setEditingInvoice(null);
    setCurrentView(view);
  }, []);

  const onAdminUpdate = useCallback(async (message: string) => {
    try {
        const bootstrapData = await apiClient.getBootstrapData();
        setAdminData({ users: bootstrapData.users, coupons: bootstrapData.coupons, rsas: bootstrapData.rsas });
        addToast(message, 'success');
    } catch (error: any) {
        addToast(`Failed to refresh data: ${error.message}`, 'error');
    }
  }, [addToast]);
  
  const handleSaveCoupon = useCallback(async (coupon: Coupon | Omit<Coupon, 'id'>) => {
    await apiClient.saveCoupon(coupon);
    await onAdminUpdate('Coupon saved successfully!');
  }, [onAdminUpdate]);

  const handleRemoveCoupon = useCallback(async (couponId: string) => {
    await apiClient.removeCoupon(couponId);
    await onAdminUpdate('Coupon removed successfully!');
  }, [onAdminUpdate]);

  const handleSaveRsa = useCallback(async (rsa: RSA | Omit<RSA, 'id'>) => {
    await apiClient.saveRsa(rsa);
    await onAdminUpdate('RSA plan saved successfully!');
  }, [onAdminUpdate]);
  
  const handleRemoveRsa = useCallback(async (rsaId: string) => {
    await apiClient.removeRsa(rsaId);
    await onAdminUpdate('RSA plan removed successfully!');
  }, [onAdminUpdate]);
  
  const renderApp = () => {
    if (isLoading || !currentUser || !adminData) {
      return (
        <div className="flex flex-col justify-center items-center h-screen space-y-2">
            <p className="text-lg">Loading InvoicePro...</p>
            <p className="text-sm text-slate-500">If this screen persists, you may not have access.</p>
        </div>
      );
    }

    const renderContent = () => {
      const isEditing = !!editingInvoice;
      const initialData = editingInvoice ? editingInvoice.data.inputs : undefined;
      
      switch (currentView) {
        case View.TyreForm: return <TyreForm adminData={adminData} onSubmit={(data) => calculateAndShowResult('tyre', data)} initialData={initialData as TyreInvoiceInput} />;
        case View.TyreResult: return activeResult ? <TyreResult data={activeResult as TyreCalculationResult} onBack={isEditing ? handleBackToInvoices : () => handleNewCalculation(View.TyreForm)} onSave={isEditing ? () => handleUpdateInvoice(activeResult) : () => handleSaveInvoice(activeResult, 'tyre')} isEditing={isEditing} addToast={addToast} /> : null;
        case View.BatteryForm: return <BatteryForm adminData={adminData} onSubmit={(data) => calculateAndShowResult('battery', data)} initialData={initialData as BatteryInvoiceInput}/>;
        case View.BatteryResult: return activeResult ? <BatteryResult data={activeResult as BatteryCalculationResult} onBack={isEditing ? handleBackToInvoices : () => handleNewCalculation(View.BatteryForm)} onSave={isEditing ? () => handleUpdateInvoice(activeResult) : () => handleSaveInvoice(activeResult, 'battery')} isEditing={isEditing} addToast={addToast} /> : null;
        case View.OutsourcedBatteryForm: return <OutsourcedBatteryForm adminData={adminData} onSubmit={(data) => calculateAndShowResult('outsourced', data)} initialData={initialData as OutsourcedBatteryInvoiceInput} />;
        case View.OutsourcedBatteryResult: return activeResult ? <OutsourcedBatteryResult data={activeResult as OutsourcedBatteryCalculationResult} onBack={isEditing ? handleBackToInvoices : () => handleNewCalculation(View.OutsourcedBatteryForm)} onSave={isEditing ? () => handleUpdateInvoice(activeResult) : () => handleSaveInvoice(activeResult, 'outsourced')} isEditing={isEditing} addToast={addToast} /> : null;
        case View.Admin: return hasPermission('canViewAdminPanel') ? <AdminPanel data={adminData} onAddCoupon={handleSaveCoupon} onSaveCoupon={handleSaveCoupon} onRemoveCoupon={handleRemoveCoupon} onAddRsa={handleSaveRsa} onSaveRsa={handleSaveRsa} onRemoveRsa={handleRemoveRsa} currentUser={currentUser} addToast={addToast} /> : <p>Access Denied</p>;
        case View.ViewInvoices: return <ViewInvoices invoices={savedInvoices} onEdit={handleEditInvoice} onView={handleViewInvoice} onRemove={handleRemoveInvoice} currentUser={currentUser} />;
        default: setCurrentView(View.ViewInvoices); return <ViewInvoices invoices={savedInvoices} onEdit={handleEditInvoice} onView={handleViewInvoice} onRemove={handleRemoveInvoice} currentUser={currentUser} />;
      }
    };

    const NavButton: React.FC<{ view: View | View[]; permission?: 'canViewAdminPanel'; label: string; currentView: View; onClick: () => void }> = ({ view, permission, label, currentView, onClick }) => {
      if (permission && !hasPermission(permission)) return null;
      const isActive = Array.isArray(view) ? view.some(v => v === currentView) : view === currentView;
      return <Button variant={isActive ? 'primary' : 'secondary'} onClick={onClick}>{label}</Button>;
    };
    
    const formViews: View[] = [View.TyreForm, View.BatteryForm, View.OutsourcedBatteryForm];
    const resultViews: View[] = [View.TyreResult, View.BatteryResult, View.OutsourcedBatteryResult];

    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <header className="bg-white shadow-md print:hidden">
          <nav className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-sky-700">InvoicePro</h1>
            <div className="flex items-center space-x-2">
               <Button variant={[...formViews, ...resultViews].includes(currentView) ? 'primary' : 'secondary'} onClick={() => handleNewCalculation(View.TyreForm)}>Create Invoice</Button>
              <NavButton view={View.ViewInvoices} label="View Invoices" currentView={currentView} onClick={() => handleNewCalculation(View.ViewInvoices)} />
              <NavButton view={View.Admin} permission="canViewAdminPanel" label="Admin" currentView={currentView} onClick={() => setCurrentView(View.Admin)} />
              <span className="border-l h-8 mx-2"></span>
              <span className="text-sm text-slate-600">Welcome, {currentUser.email}</span>
              {/* Logout is handled by Cloudflare Access by navigating to /cdn-cgi/access/logout */}
              <a href="/cdn-cgi/access/logout">
                <Button variant="secondary">Logout</Button>
              </a>
            </div>
          </nav>
          {formViews.includes(currentView) && (
               <div className="container mx-auto px-4 sm:px-6 lg:px-8 pb-4 flex items-center space-x-2 border-t pt-3">
                  <span className="font-semibold mr-2">Invoice Type:</span>
                  <NavButton view={View.TyreForm} label="Tyre" currentView={currentView} onClick={() => handleNewCalculation(View.TyreForm)} />
                  <NavButton view={View.BatteryForm} label="Battery" currentView={currentView} onClick={() => handleNewCalculation(View.BatteryForm)} />
                  <NavButton view={View.OutsourcedBatteryForm} label="Outsourced Battery" currentView={currentView} onClick={() => handleNewCalculation(View.OutsourcedBatteryForm)} />
              </div>
          )}
        </header>
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {renderContent()}
        </main>
      </div>
    );
  };
  
  return (
    <>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      {renderApp()}
    </>
  );
};

export default App;