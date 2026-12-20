import type { RequestHandler } from 'express';
import basicAuth from 'express-basic-auth';

export function createDemoAuth(
  username?: string,
  password?: string,
): RequestHandler {
  if (!username || !password) {
    throw new Error('Для запуска нужны DEMO_USERNAME и DEMO_PASSWORD');
  }

  const authenticate = basicAuth({
    users: { [username]: password },
    challenge: true,
    realm: 'Home Hub Demo',
  });

  return (req, res, next) => {
    if (req.method === 'GET' && req.path === '/') return next();
    return authenticate(req, res, next);
  };
}
