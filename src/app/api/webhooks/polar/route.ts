import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

/**
 * Polar.sh Webhook Handler (Merchant of Record)
 * Updates user plan_tier & subscription_status in Postgres when a customer
 * subscribes, upgrades to Lifetime, or cancels.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;

  if (webhookSecret) {
    const signature = req.headers.get("webhook-signature") ?? "";
    const webhookId = req.headers.get("webhook-id") ?? "";
    const webhookTimestamp = req.headers.get("webhook-timestamp") ?? "";

    let isValid = false;
    if (webhookSecret.startsWith("whsec_") && webhookId && webhookTimestamp) {
      // Standard Webhooks (used by Polar.sh): base64-decoded secret over `${id}.${timestamp}.${body}`
      const secretBytes = Buffer.from(webhookSecret.slice(6), "base64");
      const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
      const expectedBase64 = crypto
        .createHmac("sha256", secretBytes)
        .update(signedContent)
        .digest("base64");
      isValid = signature.split(" ").some((part) => {
        const [, sig] = part.split(",");
        return sig === expectedBase64;
      });
    } else {
      const expectedHex = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");
      isValid = signature.includes(expectedHex);
    }

    if (!isValid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  try {
    const event = JSON.parse(rawBody);
    const eventType: string = event?.type ?? "";
    const customerEmail: string | undefined = event?.data?.customer?.email;
    const customerId: string | undefined = event?.data?.customer?.id;

    if (db && customerEmail) {
      const isActive =
        eventType === "subscription.created" ||
        eventType === "subscription.active" ||
        eventType === "order.paid";

      const isCanceled =
        eventType === "subscription.canceled" ||
        eventType === "subscription.revoked";

      if (isActive || isCanceled) {
        const existing = await db
          .select()
          .from(users)
          .where(eq(users.email, customerEmail))
          .limit(1);

        const nextTier = isCanceled
          ? "free"
          : eventType === "order.paid"
            ? "lifetime"
            : "pro";

        const nextStatus = isCanceled ? "canceled" : "active";

        if (existing.length > 0) {
          await db
            .update(users)
            .set({
              polarCustomerId: customerId ?? existing[0].polarCustomerId,
              planTier: nextTier,
              subscriptionStatus: nextStatus,
              updatedAt: new Date(),
            })
            .where(eq(users.email, customerEmail));
        } else {
          await db.insert(users).values({
            email: customerEmail,
            polarCustomerId: customerId,
            planTier: nextTier,
            subscriptionStatus: nextStatus,
          });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Polar webhook error:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 400 });
  }
}

