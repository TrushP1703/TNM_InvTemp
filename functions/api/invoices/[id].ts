// /functions/api/invoices/[id].ts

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

// DELETE /api/invoices/:id
// FIX: Changed the generic for Params from 'id' to 'any' to correctly type the route parameter object.
export const onRequestDelete: PagesFunction<{ DB: D1Database }, any, { user: AuthenticatedUser }> = async (context) => {
    const { env, data, params } = context;
    const { user } = data;
    const { id: invoiceId } = params;

    if (user.role !== 'Admin') {
        return new Response('Forbidden: You do not have permission to delete invoices.', { status: 403 });
    }

    const now = Math.floor(Date.now() / 1000);
    const { success } = await env.DB.prepare('UPDATE invoices SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL')
        .bind(now, invoiceId).run();

    if (!success) {
        return new Response('Invoice not found or already deleted.', { status: 404 });
    }
    
    await env.DB.prepare('INSERT INTO audit_logs (id, admin_user_email, action, target_id) VALUES (?, ?, ?, ?)')
        .bind(uuidv4(), user.email, 'DELETE_INVOICE', invoiceId).run();

    return new Response(null, { status: 204 }); // No Content
};
