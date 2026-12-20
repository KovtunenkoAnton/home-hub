import type { RequestHandler } from 'express';
import basicAuth from 'express-basic-auth';

export function createAuth(
  username?: string,
  password?: string,
): RequestHandler {
  if (!username || !password) {
    throw new Error('Для запуска нужны ADMIN_USERNAME и ADMIN_PASSWORD');
  }

  const authenticate = basicAuth({
    users: { [username]: password },
    challenge: true,
    realm: 'Home Hub',
  });

  return (req, res, next) => {
    if (req.method === 'GET' && req.path === '/') return next();
    return authenticate(req, res, next);
  };
}
