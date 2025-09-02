// /functions/api/coupons.ts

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
import type { AuthenticatedUser } from './_middleware';
import type { Coupon } from '../../types';

// POST /api/coupons
export const onRequestPost: PagesFunction<{ DB: D1Database }, any, { user: AuthenticatedUser }> = async (context) => {
    const { request, env, data } = context;
    const { user } = data;

    if (user.role !== 'Admin') {
        return new Response('Forbidden', { status: 403 });
    }

    try {
        const coupon: Coupon = await request.json();
        const now = Math.floor(Date.now() / 1000);
        
        if (coupon.id) { // Update
            await env.DB.prepare(`UPDATE coupons SET code = ?, percent = ?, cap = ?, applies_to = ?, active = ?, updated_at = ? WHERE id = ?`)
                .bind(coupon.code, coupon.percent, coupon.cap, coupon.appliesTo, coupon.active ? 1 : 0, now, coupon.id).run();
        } else { // Create
            coupon.id = uuidv4();
            await env.DB.prepare(`INSERT INTO coupons (id, code, percent, cap, applies_to, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
                .bind(coupon.id, coupon.code, coupon.percent, coupon.cap, coupon.appliesTo, coupon.active ? 1 : 0, now, now).run();
        }
        
        return new Response(JSON.stringify(coupon), { status: 200, headers: { 'Content-Type': 'application/json' } });
    } catch (error: any) {
        if (error.message?.includes('UNIQUE constraint failed')) {
            return new Response('A coupon with this code already exists.', { status: 409 });
        }
        return new Response('Failed to save coupon.', { status: 500 });
    }
};

// DELETE /api/coupons
export const onRequestDelete: PagesFunction<{ DB: D1Database }, any, { user: AuthenticatedUser }> = async (context) => {
    const { request, env, data } = context;
    const { user } = data;
    const url = new URL(request.url);
    const couponId = url.searchParams.get('id');

    if (user.role !== 'Admin') {
        return new Response('Forbidden', { status: 403 });
    }

    if (!couponId) {
        return new Response('Coupon ID is required as a query parameter.', { status: 400 });
    }

    await env.DB.prepare('DELETE FROM coupons WHERE id = ?').bind(couponId).run();
    return new Response(null, { status: 204 });
};
