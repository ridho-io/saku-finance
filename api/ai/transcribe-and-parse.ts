import { handleTranscribeAndParse, type ApiRequestLike, type ApiResponseLike } from '../_lib/aiHandlers.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  return handleTranscribeAndParse(req, res);
}
