import { handleRequest } from '../server.mjs';

export default async function healthz(req, res) {
  req.url = '/api/healthz';
  return handleRequest(req, res);
}
