export type KnowledgeDocumentChunk = {
  id?: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  tokenEstimate?: number | null;
  hasEmbedding?: boolean;
  createdAt?: string;
};

export type KnowledgeDocument = {
  id: string;
  title: string;
  category: string;
  owner: string;
  updatedAt: string;
  summary: string;
  keywords: string[];
  content: string;
  description?: string | null;
  sourceType?: string;
  createdAt?: string;
  chunks?: KnowledgeDocumentChunk[];
};

export const sampleDocuments: KnowledgeDocument[] = [
  {
    id: "client-onboarding-checklist",
    title: "Client onboarding checklist",
    category: "Customer Success",
    owner: "Client Operations",
    updatedAt: "2026-06-18",
    summary:
      "Required intake, kickoff, access, and success-metric steps for every new client.",
    keywords: [
      "onboarding",
      "client",
      "kickoff",
      "intake",
      "access",
      "success metrics",
    ],
    content:
      "Every client onboarding starts with a signed agreement, a completed intake form, and a named primary stakeholder. The client operations owner must confirm company name, billing contact, project sponsor, timezone, and communication preference before scheduling kickoff. The kickoff agenda covers business goals, decision makers, success metrics, timeline, risks, and required access. Access setup includes shared drive permissions, analytics accounts, product workspace invitations, and a secure credential exchange. Within one business day after kickoff, send a welcome email with the project summary, agreed milestones, next steps, and the first weekly reporting date.",
  },
  {
    id: "refund-and-billing-policy",
    title: "Refund and billing policy",
    category: "Finance",
    owner: "Billing Team",
    updatedAt: "2026-06-21",
    summary:
      "Rules for refunds, duplicate charges, billing corrections, credits, and finance approval.",
    keywords: [
      "refund",
      "billing",
      "invoice",
      "credit",
      "duplicate charge",
      "finance approval",
    ],
    content:
      "Refund requests must be submitted within 14 calendar days of the invoice date. Approved reasons include duplicate charges, incorrect billing amount, service not delivered, or a documented billing error. Refunds are reviewed by the billing team and require finance approval before processing. After service delivery has started, the default remedy is a prorated account credit instead of a cash refund unless the finance lead approves an exception. Invoice corrections should be completed within three business days and the client must receive a written explanation of the adjustment, refund amount, or credit balance.",
  },
  {
    id: "project-handoff-sop",
    title: "Project handoff SOP",
    category: "Delivery",
    owner: "Project Management Office",
    updatedAt: "2026-06-14",
    summary:
      "Standard closeout package and acceptance steps before a project moves from delivery to support.",
    keywords: [
      "handoff",
      "project",
      "SOP",
      "closeout",
      "acceptance",
      "support transition",
    ],
    content:
      "Project handoff begins when delivery work is complete and the client has reviewed the final acceptance checklist. The project manager prepares a handoff packet containing final assets, technical notes, login ownership, open risks, support contacts, maintenance tasks, and unresolved decisions. A handoff meeting must be recorded and attended by the project manager, implementation lead, support lead, and client sponsor. The support team receives the packet at least two business days before ownership transfer. Handoff is complete only after client acceptance is documented, support confirms access, and next-step responsibilities are assigned.",
  },
  {
    id: "support-escalation-process",
    title: "Support escalation process",
    category: "Support",
    owner: "Support Lead",
    updatedAt: "2026-06-25",
    summary:
      "Severity levels, response targets, escalation path, incident channel, and review expectations.",
    keywords: [
      "support",
      "escalation",
      "severity",
      "incident",
      "response time",
      "urgent",
    ],
    content:
      "Support tickets are triaged by severity before assignment. Severity one issues include production outage, data loss, payment failure, or security concern and require acknowledgement within 30 minutes. Severity two issues affect major workflows and require same-business-day acknowledgement. Escalate to the support lead when a severity one ticket is opened, when a client reports repeated failures, or when the first response target is at risk. Create an incident channel for severity one cases and post status updates every 30 minutes until the issue is stable. After resolution, document root cause, customer impact, timeline, and prevention actions in the support review.",
  },
  {
    id: "weekly-reporting-workflow",
    title: "Weekly reporting workflow",
    category: "Operations",
    owner: "Account Management",
    updatedAt: "2026-06-12",
    summary:
      "Friday reporting cadence for metrics, blockers, risks, budget, completed work, and next steps.",
    keywords: [
      "weekly report",
      "reporting",
      "metrics",
      "blockers",
      "risks",
      "next steps",
    ],
    content:
      "Weekly reporting is prepared every Friday before 3 PM in the client's timezone. The account manager collects completed work, current metrics, open blockers, upcoming milestones, risk level, budget status, and next steps from the delivery team. Reports should be concise and include only decisions, progress, risks, blockers, and actions that matter to the client. If a blocker affects timeline or budget, call it out in the summary and assign a single owner with a due date. Send the report to the client sponsor and internal stakeholders, then archive the final version in the shared project folder.",
  },
];
