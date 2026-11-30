// 30 Nov 2026: the AI credit packs (the owner decided "you tell me"): a picture costs 1 credit, an 8 s video 20 (ai-media VIDEO_PRICE).
// Google's cost is about 0.04-0.07 USD a picture and about 1-1.5 USD for 8 s of fast video; these prices cover it plus Stripe's fee.
export const PACKS: Record<string, { credits: number; cents: number; name: string }> = {
  s: { credits: 50, cents: 499, name: "LOWiSPIKE AI credits · 50" },
  m: { credits: 120, cents: 999, name: "LOWiSPIKE AI credits · 120" },
  l: { credits: 260, cents: 1999, name: "LOWiSPIKE AI credits · 260" },
};
