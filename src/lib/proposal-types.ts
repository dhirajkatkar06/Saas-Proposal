import { z } from "zod";

export const CURRENCIES = ["USD", "CAD", "INR", "MYR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const TONES = ["Professional", "Friendly", "Executive"] as const;
export type Tone = (typeof TONES)[number];

export const ProposalInputSchema = z.object({
  senderName: z.string().min(1, "Your name or agency is required").max(120),
  serviceType: z.string().min(2, "Service type is required").max(120),
  clientName: z.string().min(1, "Client name is required").max(120),
  projectSummary: z.string().min(10, "Describe the project in a few words").max(3000),
  timeline: z.string().min(1, "Timeline is required").max(100),
  budget: z.string().min(1, "Budget is required").max(50),
  currency: z.enum(CURRENCIES).default("USD"),
  tone: z.enum(TONES).default("Professional"),
  paymentLink: z
    .string()
    .trim()
    .url("Enter a valid payment URL starting with https://")
    .optional()
    .or(z.literal("")),
  logoUrl: z.string().max(150000).optional().or(z.literal("")),
});

export type ProposalInput = z.infer<typeof ProposalInputSchema>;

export const MilestoneSchema = z.object({
  phase: z.string(),
  deliverable: z.string(),
  timeline: z.string(),
  paymentPercent: z.number().min(0).max(100),
});

export const ProposalContentSchema = z.object({
  schemaVersion: z.number().default(1),
  logoUrl: z.string().optional(),
  title: z.string(),
  preparedFor: z.string(),
  preparedBy: z.string(),
  date: z.string(),
  currency: z.enum(CURRENCIES),
  totalBudget: z.string(),
  executiveSummary: z.string(),
  objectives: z.array(z.string()),
  scopeOfWork: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
    })
  ),
  outOfScope: z.array(z.string()),
  milestones: z.array(MilestoneSchema),
  paymentTerms: z.string(),
  nextSteps: z.array(z.string()),
});

export type ProposalContent = z.infer<typeof ProposalContentSchema>;

