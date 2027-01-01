import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/lib/better-auth/auth';

type AuthMethod = keyof ReturnType<typeof toNextJsHandler>;

const handleAuthRequest = async (request: Request, method: AuthMethod): Promise<Response> => {
    const handlers = toNextJsHandler(await getAuth());
    return handlers[method](request);
};

export const GET = (request: Request) => handleAuthRequest(request, 'GET');
export const POST = (request: Request) => handleAuthRequest(request, 'POST');
export const PATCH = (request: Request) => handleAuthRequest(request, 'PATCH');
export const PUT = (request: Request) => handleAuthRequest(request, 'PUT');
export const DELETE = (request: Request) => handleAuthRequest(request, 'DELETE');