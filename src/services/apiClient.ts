// /src/services/apiClient.ts
import type { Coupon, RSA, HydratedSavedInvoice, AnyCalculationResult, InvoiceType, AdminData, User } from '../types';

// Helper to handle fetch responses and errors
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `HTTP error! status: ${response.status}`);
  }
  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }
  return response.json() as Promise<T>;
}

export const apiClient = {
  // --- Bootstrap ---
  getBootstrapData: async (): Promise<AdminData & { currentUser: User }> => {
    const response = await fetch('/api/bootstrap');
    return handleResponse(response);
  },

  // --- Invoices ---
  getInvoices: async (searchTerm?: string): Promise<HydratedSavedInvoice[]> => {
    const url = new URL('/api/invoices', window.location.origin);
    if (searchTerm) {
      url.searchParams.set('q', searchTerm);
    }
    const response = await fetch(url.toString());
    return handleResponse(response);
  },
  
  saveInvoice: async (result: AnyCalculationResult, invoiceType: InvoiceType): Promise<HydratedSavedInvoice> => {
    const response = await fetch('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result, invoiceType }),
    });
    return handleResponse(response);
  },

  removeInvoice: async (invoiceId: string): Promise<void> => {
    const response = await fetch(`/api/invoices/${invoiceId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP error! status: ${response.status}`);
    }
  },

  // --- Admin ---
  saveCoupon: async (coupon: Coupon | Omit<Coupon, 'id'>): Promise<Coupon> => {
    const response = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(coupon),
    });
    return handleResponse(response);
  },

  removeCoupon: async (couponId: string): Promise<void> => {
    const response = await fetch(`/api/coupons?id=${couponId}`, { method: 'DELETE' });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP error! status: ${response.status}`);
    }
  },

  saveRsa: async (rsa: RSA | Omit<RSA, 'id'>): Promise<RSA> => {
    const response = await fetch('/api/rsas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rsa),
    });
    return handleResponse(response);
  },

  removeRsa: async (rsaId: string): Promise<void> => {
    const response = await fetch(`/api/rsas?id=${rsaId}`, { method: 'DELETE' });
     if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP error! status: ${response.status}`);
    }
  },
};
