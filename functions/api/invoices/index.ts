// /functions/api/invoices/index.ts

// Placeholder type definitions for Cloudflare Pages environment
interface D1PreparedStatement {
    bind(...values: any[]): D1PreparedStatement;
    first<T = unknown>(colName?: string): Promise<T | null>;
    all<T = unknown>(): Promise<{ results: T[] }>;
    run(): Promise<any>;
}

interface D1Database {
    prepare(query: string): D1PreparedStatement;
}

interface EventContext<Env, Params, Data> {
    request: Request;
    env: Env;
    params: Params;
    next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
    data: Data;
}

type PagesFunction<
    Env = unknown,
    Params extends string = any,
    Data extends Record<string, unknown> = Record<string, unknown>
> = (context: EventContext<Env, Params, Data>) => Response | Promise<Response>;


import { v4 as uuidv4 } from 'uuid';
import type { AuthenticatedUser } from '../_middleware';
import type { SaveInvoicePayload } from '../../types';

// GET /api/invoices
export const onRequestGet: PagesFunction<{ DB: D1Database }> = async (context) => {
    const { request, env } = context;
    const { searchParams } = new URL(request.url);
    const searchTerm = searchParams.get('q');
    
    let query;
    let bindings: string[] = [];
    
    const baseQuery = 'SELECT id, invoice_type, order_id, customer_name, created_at, result_json FROM invoices WHERE deleted_at IS NULL';
    
    if (searchTerm) {
        query = `${baseQuery} AND (order_id LIKE ? OR customer_name LIKE ?) ORDER BY created_at DESC`;
        const wildcardSearch = `%${searchTerm}%`;
        bindings = [wildcardSearch, wildcardSearch];
    } else {
        query = `${baseQuery} ORDER BY created_at DESC`;
    }
    
    const { results } = await env.DB.prepare(query).bind(...bindings).all();
    
    const hydratedResults = results.map((row: any) => ({
        id: row.id,
        invoiceType: row.invoice_type,
        orderId: row.order_id,
        customerName: row.customer_name,
        createdAt: new Date(row.created_at * 1000).toISOString(),
        data: JSON.parse(row.result_json),
    }));
    
    return new Response(JSON.stringify(hydratedResults), { headers: { 'Content-Type': 'application/json' } });
};

// POST /api/invoices
export const onRequestPost: PagesFunction<{ DB: D1Database }, any, { user: AuthenticatedUser }> = async (context) => {
    const { request, env, data } = context;
    const { user } = data;
    const payload: SaveInvoicePayload = await request.json();
    
    const { invoiceType, result } = payload;
    const { netInvoice, inputs } = result;
    const { orderId, customerName } = inputs.customer;
    
    if (!invoiceType || !result || !netInvoice || !orderId || !customerName) {
        return new Response('Missing required invoice data.', { status: 400 });
    }
    
    const newInvoiceId = uuidv4();
    
    await env.DB.prepare(
        `INSERT INTO invoices (id, invoice_type, order_id, customer_name, net_invoice, inputs_json, result_json, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(newInvoiceId, invoiceType, orderId, customerName, netInvoice, JSON.stringify(inputs), JSON.stringify(result), user.email).run();

    const newInvoice = { id: newInvoiceId, invoiceType, orderId, customerName, createdAt: new Date().toISOString(), data: result };
    return new Response(JSON.stringify(newInvoice), { status: 201, headers: { 'Content-Type': 'application/json' } });
};
