import {
  pgTable,
  uuid,
  text,
  integer,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import type { ProposalContent } from "@/lib/proposal-types";

/**
 * Core users table decoupled from external auth and payment providers.
 * Upgrading Postgres or switching payment gateways preserves all user IDs and plans.
 */
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash"),
  brandName: text("brand_name"),
  authProviderId: text("auth_provider_id").unique(),
  polarCustomerId: text("polar_customer_id"),
  razorpayCustomerId: text("razorpay_customer_id"),
  planTier: text("plan_tier").notNull().default("free"), // 'free' | 'pro' | 'lifetime'
  subscriptionStatus: text("subscription_status").notNull().default("inactive"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Proposals table with schemaVersion + jsonb content so future product updates
 * never break or lose historical user proposals.
 */
export const proposals = pgTable("proposals", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  clientName: text("client_name").notNull(),
  serviceType: text("service_type").notNull(),
  currency: text("currency").notNull().default("USD"),
  totalAmount: text("total_amount").notNull(),
  status: text("status").notNull().default("draft"), // 'draft' | 'sent' | 'won'
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  viewCount: integer("view_count").notNull().default(0),
  lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }),
  paymentLink: text("payment_link"),
  schemaVersion: integer("schema_version").notNull().default(1),
  contentJson: jsonb("content_json").$type<ProposalContent>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Usage tracking for free-tier limits and AI cost monitoring.
 */
export const usageLogs = pgTable("usage_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull().default("generate_proposal"),
  modelUsed: text("model_used").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

