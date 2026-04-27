import Anthropic from '@anthropic-ai/sdk';
import { serverEnv } from '@/lib/env';
import {
  escalationOrder,
  tierThreshold,
  tierToModel,
  type Tier,
} from '@/lib/models';

const SYSTEM_PROMPT = `You are an expert numismatist (coin specialist).

You will be shown a single photograph of a coin. Identify it as precisely as possible
and return ONLY a JSON object matching this exact schema (no prose, no markdown fences):

{
  "name": string,                  // common collector name, e.g. "1916-D Mercury Dime"
  "country": string,               // full country name
  "countryCode": string,           // short code: USA, UK, Canada, France, Mexico, Greece, ...
  "year": number | null,           // mint year if visible/inferable, else null
  "mintMark": string | null,       // mint mark if visible (D, S, P, etc) else null
  "denomination": string,          // face value, e.g. "10 cents", "1 dollar"
  "metal": "Gold" | "Silver" | "Copper" | "Bronze" | "Nickel",
  "rarity": "Common" | "Uncommon" | "Scarce" | "Rare" | "Legendary",
  "monogram": string,              // single character or 1-2 letters representing the coin
  "confidence": number,            // 0..1 — how confident you are in the identification
  "notes": string                  // 1 short sentence: distinguishing features or caveats
}

Rules:
- If the image clearly is not a coin, set confidence to 0 and put a one-sentence reason in notes.
- Never invent a year, mint mark, or denomination. If unreadable from the image, use null/empty string.

Confidence calibration (be CONSERVATIVE, not optimistic):
- 0.95-1.00: You can clearly read the date AND mint mark AND verify obverse/reverse design.
- 0.80-0.94: You can identify the exact coin type and year, but date or mint mark is partly obscured.
- 0.60-0.79: You recognize the coin type and country, but year/variety is uncertain.
- 0.30-0.59: You can guess the broad category (e.g., "a US silver dollar") but not the specific issue.
- 0.00-0.29: Image is blurry, cropped, lit poorly, or you genuinely don't recognize the design.

When in doubt, LOWER your confidence. A wrong identification with high confidence is far worse
than a correct identification with moderate confidence — the system uses your confidence to
decide whether to escalate to a more capable model.

Output JSON only. No code fences. No commentary.`;

type IdentifyBody = {
  imageBase64?: string;
  mediaType?: string;
  tier?: Tier;
  autoEscalate?: boolean;
};

async function identifyOnce(
  client: Anthropic,
  model: string,
  imageBase64: string,
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
) {
  const response = await client.messages.create({
    model,
    max_tokens: 600,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: imageBase64,
            },
          },
          { type: 'text', text: 'Identify this coin. Return JSON only.' },
        ],
      },
    ],
  });

  const textBlock = response.content.find(
    (b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text',
  );
  if (!textBlock) throw new Error('Model returned no text');

  const cleaned = textBlock.text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '');

  return {
    parsed: JSON.parse(cleaned),
    usage: response.usage,
    model: response.model,
  };
}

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

  let body: IdentifyBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const imageBase64 = body.imageBase64?.replace(/^data:[^;]+;base64,/, '');
  const mediaType = (body.mediaType ?? 'image/jpeg') as
    | 'image/jpeg'
    | 'image/png'
    | 'image/webp'
    | 'image/gif';

  if (!imageBase64) {
    return Response.json(
      { error: 'imageBase64 is required' },
      { status: 400 },
    );
  }

  const startTier: Tier = body.tier ?? 'quick';
  const autoEscalate = body.autoEscalate !== false;

  const tiersToTry = autoEscalate
    ? escalationOrder.slice(escalationOrder.indexOf(startTier))
    : [startTier];

  const client = new Anthropic({ apiKey: env.apiKey });
  const attempts: Array<{ tier: Tier; model: string; confidence: number }> = [];

  let lastResult: any = null;
  let lastErr: any = null;

  for (const tier of tiersToTry) {
    const model = tierToModel[tier];
    try {
      const out = await identifyOnce(client, model, imageBase64, mediaType);
      const conf = Number(out.parsed?.confidence) || 0;
      attempts.push({ tier, model: out.model, confidence: conf });
      lastResult = out;
      if (conf >= tierThreshold[tier]) break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!lastResult) {
    const e = lastErr as { status?: number; message?: string };
    return Response.json(
      { error: e?.message ?? 'Identification failed' },
      { status: e?.status ?? 500 },
    );
  }

  return Response.json({
    coin: lastResult.parsed,
    usage: lastResult.usage,
    model: lastResult.model,
    tier: attempts.at(-1)?.tier,
    attempts,
  });
}
