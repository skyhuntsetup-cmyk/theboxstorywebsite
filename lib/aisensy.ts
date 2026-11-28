// Thin client for AiSensy's WhatsApp Campaign API (template messages only —
// AiSensy requires every outbound message to reference a pre-approved
// WhatsApp template by campaign name; there is no free-text send).
// https://docs.aisensy.com/campaign-api
//
// Design note: rather than one bespoke template per flow (order confirmed,
// catalogue lead, corporate inquiry, contact message, ...), this wires every
// flow through two generic, reusable templates so there's only two things to
// get WhatsApp-approved in the AiSensy dashboard before this does anything:
//
//   1. AISENSY_CAMPAIGN_CUSTOMER_CONFIRM — sent to the customer/lead.
//        Suggested approved body (2 variables):
//        "Hi {{1}}, thank you for reaching out to The Box Story! 🎁 {{2}}
//         Our team will follow up on WhatsApp shortly."
//        params: [customerName, oneLineDetail]
//
//   2. AISENSY_CAMPAIGN_ADMIN_ALERT — sent to your internal team number(s).
//        Suggested approved body (4 variables):
//        "🔔 New {{1}} — The Box Story
//         Name: {{2}}
//         Phone: {{3}}
//         {{4}}"
//        params: [eventType, customerName, customerPhone, oneLineDetail]
//
// Both are intentionally generic so every lead/order flow in the app can
// reuse them instead of needing a new approved template each time. Once you
// have finer-grained templates approved, add more env vars and branch below.

const AISENSY_ENDPOINT = "https://backend.aisensy.com/campaign/t1/api/v2";

interface SendTemplateArgs {
  campaignName: string;
  destination: string;
  userName: string;
  templateParams: string[];
}

let warnedMissingKey = false;

/** Digits-only, last-10 stays consistent with lib/customerSync.ts's
 * normalizePhone, then prefixes 91 — AiSensy expects a country-coded MSISDN
 * with no leading +/spaces. Assumes Indian numbers, matching the rest of
 * this codebase (hardcoded 917838783488 business number in app/catalogue). */
function toMsisdn(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const last10 = digits.slice(-10);
  return `91${last10}`;
}

/** Fire-and-forget send against AiSensy's campaign API. Never throws — a
 * WhatsApp notification failing should never take down the order/lead flow
 * it's attached to, same philosophy as lib/customerSync.ts's syncCustomer. */
async function sendTemplate({ campaignName, destination, userName, templateParams }: SendTemplateArgs): Promise<void> {
  const apiKey = process.env.AISENSY_API_KEY;
  if (!apiKey) {
    if (!warnedMissingKey) {
      console.warn("AiSensy not configured (missing AISENSY_API_KEY) — skipping WhatsApp notification.");
      warnedMissingKey = true;
    }
    return;
  }
  const msisdn = toMsisdn(destination);
  if (!msisdn) return;

  try {
    const res = await fetch(AISENSY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey,
        campaignName,
        destination: msisdn,
        userName,
        templateParams,
      }),
    });
    if (!res.ok) {
      console.error("AiSensy send failed:", res.status, await res.text().catch(() => ""));
    }
  } catch (err) {
    console.error("AiSensy send error (non-blocking):", err);
  }
}

/** Sends the generic confirmation template to a customer/lead. `detail` is
 * one short line describing what just happened (order value, cart summary,
 * requirement) — it fills {{2}} in the approved template. */
export async function notifyCustomer(opts: { name: string; phone: string; detail: string }): Promise<void> {
  const campaignName = process.env.AISENSY_CAMPAIGN_CUSTOMER_CONFIRM;
  if (!campaignName) return;
  await sendTemplate({
    campaignName,
    destination: opts.phone,
    userName: opts.name,
    templateParams: [opts.name, opts.detail],
  });
}

/** Sends the generic internal alert template to the team's WhatsApp
 * number(s) — AISENSY_ADMIN_WHATSAPP_NUMBER can be a comma-separated list to
 * notify more than one person. */
export async function notifyAdmin(opts: { eventType: string; name: string; phone: string; detail: string }): Promise<void> {
  const campaignName = process.env.AISENSY_CAMPAIGN_ADMIN_ALERT;
  const adminNumbers = (process.env.AISENSY_ADMIN_WHATSAPP_NUMBER || "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
  if (!campaignName || adminNumbers.length === 0) return;

  await Promise.all(
    adminNumbers.map((number) =>
      sendTemplate({
        campaignName,
        destination: number,
        userName: "Team",
        templateParams: [opts.eventType, opts.name, opts.phone, opts.detail],
      })
    )
  );
}
