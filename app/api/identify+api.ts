import { handleIdentify } from '@/lib/handlers';

export async function POST(request: Request) {
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const result = await handleIdentify(body);
  return Response.json(result.body, { status: result.status });
}
