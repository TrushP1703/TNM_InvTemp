// /functions/api/bootstrap.ts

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

import type { AuthenticatedUser } from './_middleware';

export const onRequestGet: PagesFunction<{ DB: D1Database }, any, { user: AuthenticatedUser }> = async (context) => {
    const { env, data } = context;
    const { user } = data;

    try {
        const usersQuery = user.role === 'Admin' 
            ? env.DB.prepare('SELECT id, email, role FROM users WHERE deleted_at IS NULL')
            : env.DB.prepare('SELECT id, email, role FROM users WHERE id = ?').bind(user.id);
            
        const couponsQuery = env.DB.prepare('SELECT id, code, percent, cap, applies_to as appliesTo, active FROM coupons');
        const rsaPlansQuery = env.DB.prepare('SELECT id, sku, name, special_price as specialPrice, active FROM rsa_plans');
        
        const [usersResult, couponsResult, rsaPlansResult] = await Promise.all([
            usersQuery.all(),
            couponsQuery.all(),
            rsaPlansQuery.all(),
        ]);
        
        const responsePayload = {
            users: usersResult.results,
            coupons: couponsResult.results.map((c: any) => ({...c, active: !!c.active})),
            rsas: rsaPlansResult.results.map((r: any) => ({...r, active: !!r.active})),
            currentUser: user,
        };

        return new Response(JSON.stringify(responsePayload), { headers: { 'Content-Type': 'application/json' } });
    } catch (error) {
        console.error('Error fetching bootstrap data:', error);
        return new Response('An internal server error occurred while fetching bootstrap data.', { status: 500 });
    }
};
