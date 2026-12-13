import { handleScanReceipt, type ApiRequestLike, type ApiResponseLike } from '../../api/_lib/aiHandlers';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  return handleScanReceipt(req, res);
}
