import { handleForecastInsight, type ApiRequestLike, type ApiResponseLike } from '../../api/_lib/aiHandlers';

export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  return handleForecastInsight(req, res);
}
