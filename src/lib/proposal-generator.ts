import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  ProposalContentSchema,
  type Currency,
  type ProposalContent,
  type ProposalInput,
} from "./proposal-types";

const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  CAD: "CA$",
  INR: "₹",
  MYR: "RM ",
};

export function formatMoney(amount: string, currency: Currency): string {
  const cleaned = amount.trim();
  const symbol = CURRENCY_SYMBOL[currency];
  if (
    cleaned.startsWith("$") ||
    cleaned.startsWith("CA$") ||
    cleaned.startsWith("₹") ||
    cleaned.startsWith("RM")
  ) {
    return cleaned;
  }
  return `${symbol}${cleaned}`;
}

function buildFallbackProposal(input: ProposalInput): ProposalContent {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedBudget = formatMoney(input.budget, input.currency);

  const bulletLines = input.projectSummary
    .split(/\n|;|•|-/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3)
    .slice(0, 5);

  const scopeItems =
    bulletLines.length > 0
      ? bulletLines.map((line, i) => ({
          title: `Deliverable ${i + 1}: ${line.slice(0, 48)}`,
          description: `Complete design, implementation, and quality review for ${line.toLowerCase()}.`,
        }))
      : [
          {
            title: `${input.serviceType} Core Implementation`,
            description: `End-to-end execution of the agreed ${input.serviceType.toLowerCase()} deliverables aligned with ${input.clientName}'s goals.`,
          },
          {
            title: "Testing, Review & Handoff",
            description:
              "Structured QA pass, client walkthrough, and final production handoff with documentation.",
          },
        ];

  return {
    schemaVersion: 1,
    logoUrl: input.logoUrl || undefined,
    title: `${input.serviceType} Proposal for ${input.clientName}`,
    preparedFor: input.clientName,
    preparedBy: input.senderName,
    date: today,
    currency: input.currency,
    totalBudget: formattedBudget,
    executiveSummary: `${input.senderName} is pleased to submit this ${input.serviceType.toLowerCase()} proposal for ${input.clientName}. Our approach focuses on delivering measurable results within ${input.timeline} while keeping communication transparent and milestones predictable.`,
    objectives: [
      `Deliver a production-ready ${input.serviceType.toLowerCase()} solution tailored to ${input.clientName}.`,
      `Complete all core milestones within ${input.timeline} on a fixed ${formattedBudget} budget.`,
      "Eliminate scope ambiguity with clear deliverables, review checkpoints, and handoff documentation.",
    ],
    scopeOfWork: scopeItems,
    outOfScope: [
      "Third-party software licenses, paid APIs, or hosting fees unless explicitly listed.",
      "Additional feature requests or major revisions outside the agreed deliverables (quoted separately).",
      "Ongoing post-launch maintenance beyond the 14-day handoff support window.",
    ],
    milestones: [
      {
        phase: "Phase 1: Kickoff & Architecture",
        deliverable: "Requirements alignment, project plan & initial setup",
        timeline: "Week 1",
        paymentPercent: 40,
      },
      {
        phase: "Phase 2: Core Build & Review",
        deliverable: "Primary deliverables ready for client staging review",
        timeline: input.timeline,
        paymentPercent: 30,
      },
      {
        phase: "Phase 3: Final Polish & Handoff",
        deliverable: "Revisions, final delivery & walkthrough",
        timeline: "Completion",
        paymentPercent: 30,
      },
    ],
    paymentTerms: `Total investment is ${formattedBudget} (${input.currency}), billed 40% upfront upon proposal approval, 30% at staging review, and 30% upon final delivery. Invoices are payable within 7 days.`,
    nextSteps: [
      "Review this proposal and confirm the scope and milestones.",
      "Reply to approve or request any adjustments.",
      "Complete the initial 40% kickoff deposit to lock in the start date.",
    ],
  };
}

export async function generateProposalWithAI(
  input: ProposalInput
): Promise<{ proposal: ProposalContent; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      proposal: buildFallbackProposal(input),
      modelUsed: "template-fallback",
    };
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });

  const formattedBudget = formatMoney(input.budget, input.currency);
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const prompt = `You are an expert B2B freelance & agency proposal writer.
Generate a persuasive, crystal-clear client proposal & Scope of Work (SOW) in JSON format.

Inputs:
- Freelancer / Agency: ${input.senderName}
- Service Type: ${input.serviceType}
- Client Name: ${input.clientName}
- Project Summary / Bullet Points: ${input.projectSummary}
- Timeline: ${input.timeline}
- Total Budget: ${formattedBudget} (${input.currency})
- Tone: ${input.tone}
- Date: ${today}

Return ONLY valid JSON matching this exact structure:
{
  "schemaVersion": 1,
  "title": "string",
  "preparedFor": "${input.clientName}",
  "preparedBy": "${input.senderName}",
  "date": "${today}",
  "currency": "${input.currency}",
  "totalBudget": "${formattedBudget}",
  "executiveSummary": "2-3 concise sentences tailored to the client's outcome.",
  "objectives": ["3-4 specific project objectives"],
  "scopeOfWork": [
    { "title": "Deliverable name", "description": "1-2 sentence concrete deliverable description" }
  ],
  "outOfScope": ["3-4 clear boundaries to prevent scope creep"],
  "milestones": [
    { "phase": "Phase 1: ...", "deliverable": "...", "timeline": "...", "paymentPercent": 40 }
  ],
  "paymentTerms": "Clear payment schedule matching the milestones (must sum to 100%).",
  "nextSteps": ["3 clear action steps to get started"]
}`;

  try {
    const result = await model.generateContent(prompt);
    const rawText = result.response.text();
    const parsed = JSON.parse(rawText);
    const validated = ProposalContentSchema.parse(parsed);
    if (input.logoUrl) {
      validated.logoUrl = input.logoUrl;
    }
    return { proposal: validated, modelUsed: modelName };
  } catch (err) {
    console.error("Gemini generation failed, falling back:", err);
    return {
      proposal: buildFallbackProposal(input),
      modelUsed: "template-fallback",
    };
  }
}

