import { handleRequest } from '../../../ares-server.mjs';

export default async function researchPapers(req, res) {
  req.url = '/api/proxy/research/papers';
  return handleRequest(req, res);
}
