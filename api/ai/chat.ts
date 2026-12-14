import { handleAiChat, type ApiRequestLike, type ApiResponseLike } from '../_lib/aiHandlers.js';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  return handleAiChat(req, res);
}
