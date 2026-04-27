import Anthropic from '@anthropic-ai/sdk';
import { serverEnv } from '@/lib/env';

const SYSTEM_PROMPT = `You are a coin pricing specialist with knowledge of recent
auction results, dealer asking prices, and PCGS/NGC price guides through your
training cutoff. Given a coin's identification details, return a CURRENT USD
market value range for typical retail conditions.

Return ONLY a JSON object (no prose, no markdown):

{
  "valueLow": number,         // USD lower bound for circulated/typical condition
  "valueHigh": number,        // USD upper bound; if mint state much higher, use upper retail
  "currency": "USD",
  "grade": string,            // assumed grade range, e.g. "VF-XF" or "MS60-MS63"
  "marketContext": string,    // 1-2 sentences: market trend, recent auction comp, or rarity factor
  "lastKnownDate": string     // YYYY-MM format of when your pricing knowledge is most reliable
}

Rules:
- Use the most recent reliable pricing you have seen.
- If you genuinely don't know, set both values to 0 and explain in marketContext.
- Be honest about uncertainty in marketContext (e.g. "Limited recent comps").
- Output JSON only.`;

type PriceBody = {
  name?: string;
  country?: string;
  year?: number | null;
  mintMark?: string | null;
  metal?: string;
  denomination?: string;
};

export async function POST(request: Request) {
  let env;
  try {
    env = serverEnv();
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }

  let body: PriceBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.name) {
    return Response.json({ error: 'name is required' }, { status: 400 });
  }

  const userPrompt = `Coin to price:
Name: ${body.name}
Country: ${body.country ?? 'Unknown'}
Year: ${body.year ?? 'Unknown'}
Mint mark: ${body.mintMark ?? 'None visible'}
Metal: ${body.metal ?? 'Unknown'}
Denomination: ${body.denomination ?? 'Unknown'}

Return current USD market value JSON.`;

  const client = new Anthropic({ apiKey: env.apiKey });

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userPrompt }],
    });

    const textBlock = response.content.find(
      (b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text',
    );
    if (!textBlock) {
      return Response.json(
        { error: 'Model returned no text' },
        { status: 502 },
      );
    }

    const cleaned = textBlock.text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/i, '');

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return Response.json(
        { error: 'Model returned non-JSON', raw: cleaned },
        { status: 502 },
      );
    }

    return Response.json({
      pricing: parsed,
      usage: response.usage,
      model: response.model,
    });
  } catch (err) {
    const e = err as { status?: number; message?: string };
    return Response.json(
      { error: e.message ?? 'Anthropic request failed' },
      { status: e.status ?? 500 },
    );
  }
}
