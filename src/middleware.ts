import { defineMiddleware } from 'astro:middleware';
import { applySecurityHeaders, verifySameOrigin } from './lib/security';

export const onRequest = defineMiddleware(async (context, next) => {
  // Enforce CSRF same-origin validation on all mutating API requests
  if (context.url.pathname.startsWith('/api/')) {
    if (!verifySameOrigin(context.request, context.url)) {
      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Solicitud bloqueada por protección CSRF (origen inválido).' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        }),
        context
      );
    }
  }

  const response = await next();
  return applySecurityHeaders(response, context);
});
