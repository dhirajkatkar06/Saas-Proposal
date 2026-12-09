import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const RegisterSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1).max(100).optional(),
});

export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0 && existing[0].passwordHash) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(parsed.data.password);

    let userId: string;
    if (existing.length > 0) {
      // User already paid via Polar webhook before registering; attach password to existing record
      await db
        .update(users)
        .set({
          passwordHash,
          name: parsed.data.name || null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id));
      userId = existing[0].id;
    } else {
      const inserted = await db
        .insert(users)
        .values({
          email,
          name: parsed.data.name || null,
          passwordHash,
          planTier: "free",
          subscriptionStatus: "inactive",
        })
        .returning({ id: users.id });
      userId = inserted[0].id;
    }

    await setSessionCookie(userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    );
  }
}

