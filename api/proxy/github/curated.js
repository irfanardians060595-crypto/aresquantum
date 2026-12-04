import { handleRequest } from '../../../ares-server.mjs';

export default async function githubCurated(req, res) {
  req.url = '/api/proxy/github/curated';
  return handleRequest(req, res);
}
