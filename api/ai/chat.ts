import { handleAiChat, type ApiRequestLike, type ApiResponseLike } from '../../api/_lib/aiHandlers';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  return handleAiChat(req, res);
}
