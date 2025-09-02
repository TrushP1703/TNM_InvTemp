// /functions/api/_middleware.ts

// Fix: Add placeholder type definitions for Cloudflare Pages environment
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


// This interface defines the expected shape of the Cloudflare Access JWT payload
interface AccessJwtPayload {
  email: string;
  sub: string;
  iss: string;
  aud: string[];
  exp: number;
  iat: number;
  nbf: number;
}

// This is the shape of the user object we'll attach to the request context
export interface AuthenticatedUser {
    id: string;
    email: string;
    role: 'Admin' | 'User';
}

const getJwksUrl = (issuer: string) => `${issuer}/cdn-cgi/access/certs`;

// Helper to decode a base64url string
function base64UrlDecode(str: string) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) {
      str += '=';
    }
    return atob(str);
}

// Middleware to handle authentication and authorization for all API routes
export const onRequest: PagesFunction<{ DB: D1Database }>[] = [
  async (context) => {
    const { request, env, next, data } = context;
    const url = new URL(request.url);

    // Bypass auth for non-API routes if middleware is misconfigured to catch them
    if (!url.pathname.startsWith('/api/')) {
      return next();
    }

    // For local development, bypass JWT validation and use a mock admin user.
    // This allows the API to be tested without needing a real Cloudflare Access token.
    const isDevelopment = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (isDevelopment) {
      data.user = {
        id: 'dev-user-id',
        email: 'developer@example.com',
        role: 'Admin',
      };
      return await next();
    }

    try {
      // 1. Get the JWT from the Cloudflare Access request header
      const jwt = request.headers.get('cf-access-jwt-assertion');
      if (!jwt) {
        return new Response('Missing authentication token. Ensure you are logged in via Cloudflare Access.', { status: 401 });
      }

      // 2. Split the token and decode header/payload
      const [headerB64, payloadB64, signatureB64] = jwt.split('.');
      if (!headerB64 || !payloadB64 || !signatureB64) {
          return new Response('Invalid JWT format.', { status: 401 });
      }
      const header = JSON.parse(base64UrlDecode(headerB64));
      const payload: AccessJwtPayload = JSON.parse(base64UrlDecode(payloadB64));

      // 3. Fetch the public keys (JWKS) from the Cloudflare Access issuer URL
      const jwksUrl = getJwksUrl(payload.iss);
      const jwksResponse = await fetch(jwksUrl);
      if(!jwksResponse.ok) throw new Error("Failed to fetch JWKS from " + jwksUrl);
      const jwks = await jwksResponse.json();
      
      const jwk = jwks.keys.find((key: any) => key.kid === header.kid);
      if (!jwk) {
          return new Response('Could not find a matching public key.', { status: 401 });
      }

      // 4. Import the public key
      const key = await crypto.subtle.importKey("jwk", jwk, { name: "RS256", hash: "SHA-256" }, true, ["verify"]);
      
      // 5. Verify the JWT signature
      const signature = Uint8Array.from(base64UrlDecode(signatureB64), c => c.charCodeAt(0));
      const dataToVerify = new TextEncoder().encode(`${headerB64}.${payloadB64}`);

      const isValid = await crypto.subtle.verify({ name: "RS256" }, key, signature, dataToVerify);
      if (!isValid) {
          return new Response('Invalid token signature.', { status: 401 });
      }
      
      // 6. Verify claims (e.g., expiration)
      const now = Math.floor(Date.now() / 1000);
      if (now > payload.exp) {
          return new Response('Token has expired.', { status: 401 });
      }

      // 7. Look up the user in our D1 database to get their role
      const userEmail = payload.email;
      const user = await env.DB.prepare(
        'SELECT id, email, role FROM users WHERE email = ? AND deleted_at IS NULL'
      ).bind(userEmail).first<AuthenticatedUser>();
      
      if (!user) {
        return new Response(`User '${userEmail}' not found or is inactive in the application. Please contact an administrator.`, { status: 403 });
      }
      
      // 8. Attach the authenticated user object to the request context
      data.user = user;

      return await next();

    } catch (error) {
      console.error('Authentication error:', error);
      return new Response('Authentication failed.', { status: 401 });
    }
  }
];