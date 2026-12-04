import { handleRequest } from '../../server.mjs';

export default async function proxy(req, res) {
  return handleRequest(req, res);
}
