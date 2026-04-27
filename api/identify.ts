import { handleIdentify } from '../lib/handlers';

export const config = { maxDuration: 60 };

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const result = await handleIdentify(req.body ?? {});
    res.status(result.status).json(result.body);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
