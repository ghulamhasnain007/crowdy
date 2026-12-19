export interface FeatureCapability {
  title: string;
  description: string;
  tag: string;
}

export interface FeatureWorkflowStep {
  step: number;
  title: string;
  subtitle: string;
  description: string;
}

export interface FeatureStat {
  label: string;
  value: string;
  detail: string;
}

export interface FeatureDetailData {
  slug: string;
  category: string;
  badge: string;
  title: string;
  headline: string;
  summary: string;
  screenshot: string;
  screenshotCaption: string;
  stats: FeatureStat[];
  overviewParagraphs: string[];
  keyCapabilities: FeatureCapability[];
  workflow: FeatureWorkflowStep[];
  deepDive: {
    title: string;
    description: string;
    points: { label: string; text: string }[];
  };
  targetRole: string;
  liveConsoleRoute: string;
  relatedSlugs: string[];
}

export const FEATURES_DATA: Record<string, FeatureDetailData> = {
  "sales-pipeline": {
    slug: "sales-pipeline",
    category: "Sales Automation & Lead Pipeline",
    badge: "Sales Cloud",
    title: "Sales Pipeline & Intelligent Lead Scoring",
    headline: "Transform unstructured inbound interest into fast, predictable revenue.",
    summary:
      "A high-performance Kanban and tabular pipeline management environment. Real-time AI scoring evaluates lead budget, timing, decision maker authority, and project requirements, assigning clear qualification grades (A/B/C) with transparent rationales.",
    screenshot: "/images/features/sales-pipeline.png",
    screenshotCaption:
      "Interactive Sales Cloud Kanban showing real-time AI qualification grades, currency values, and campaign source tags.",
    stats: [
      { label: "AI Scoring Speed", value: "Instant", detail: "Real-time AI qualification on lead submission" },
      { label: "Lead Conversion Lift", value: "+44%", detail: "Prioritized outreach on Grade A high-intent prospects" },
      { label: "Rep Productivity", value: "3.5 hrs/day", detail: "Eliminated manual intake entry and qualification triage" },
    ],
    overviewParagraphs: [
      "In modern revenue organizations, speed to lead dictates win rates. LeadCRM's Sales Cloud provides revenue teams with a unified workspace that bridges marketing capture, AI-driven qualification, and deal execution in a single responsive interface.",
      "Every inbound prospect captured across Web-to-Lead forms, integrations, or manual entry is instantly enriched with an AI qualification analysis. The system parses requirements, calculates an objective 0–100 score, assigns Grade A (High Intent), Grade B (Qualified), or Grade C (General), and highlights actionable outreach talking points for your sales representatives.",
      "With drag-and-drop Kanban workflow progression and tabular search, sales reps can seamlessly move prospects from New Prospect through Contacted, Sales Qualified, Proposal Sent, and Closed Won—triggering automated deal creation and contact association in real-time.",
    ],
    keyCapabilities: [
      {
        title: "Instant AI Lead Grading",
        description:
          "Our intelligent assistant evaluates prospect industry, budget size, and project scope against historical conversion patterns to assign objective A/B/C tier scores.",
        tag: "Automated Scoring",
      },
      {
        title: "Visual Kanban Progression",
        description:
          "Multi-stage Kanban board with instant drag-and-drop state transitions, aggregate column counters, and quick filter toggles by qualification grade.",
        tag: "Pipeline Management",
      },
      {
        title: "1-Click Deal Conversion",
        description:
          "Convert qualified prospects directly into revenue opportunities with automated Customer 360 linking and campaign ROI attribution.",
        tag: "Revenue Acceleration",
      },
      {
        title: "Full Attribution Lineage",
        description:
          "Every lead card maintains strict traceability back to the original campaign source and marketing tags.",
        tag: "Attribution Engine",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Inbound Capture & Protection",
        subtitle: "Multi-channel ingestion",
        description: "Prospects submit inquiries via embedded website forms or partner channels. Data is validated with anti-spam protections.",
      },
      {
        step: 2,
        title: "AI Analysis & Tier Assignment",
        subtitle: "Real-time qualification",
        description: "The AI assistant evaluates requirements, estimates budget feasibility, and assigns Grade A/B/C with bulleted rationale for sales reps.",
      },
      {
        step: 3,
        title: "Sales Rep Outreach & Cadence",
        subtitle: "Targeted engagement",
        description: "Reps prioritize outreach based on AI grade tiers, logging communication activities directly in the unified timeline.",
      },
      {
        step: 4,
        title: "Opportunity Conversion",
        subtitle: "Pipeline closing",
        description: "With one click, qualified leads advance to Deals with contractual milestones and revenue forecasts.",
      },
    ],
    deepDive: {
      title: "Why Sales Leaders Choose Our Pipeline Platform",
      description:
        "LeadCRM delivers immediate pipeline velocity right out of the box with zero complex setup.",
      points: [
        { label: "Unified Records", text: "Single source of truth across Leads, Contacts, and Opportunities with zero duplicate records." },
        { label: "Transparent AI Scoring", text: "Every grade includes a human-readable justification so reps understand exactly why a prospect was prioritized." },
        { label: "Instant Responsiveness", text: "Lightning-fast interface ensures moving deals between stages feels instantaneous." },
      ],
    },
    targetRole: "Sales Development Representatives (SDRs), Account Executives (AEs) & VP of Sales",
    liveConsoleRoute: "/admin/leads",
    relatedSlugs: ["deals-forecasting", "web-to-lead", "customer-360"],
  },

  "service-cloud": {
    slug: "service-cloud",
    category: "Customer Support & Case Resolution",
    badge: "Service Cloud",
    title: "Omnichannel Support Inquiries & AI Agent Copilot",
    headline: "Deliver high-touch enterprise support with automated triage and smart responses.",
    summary:
      "Unified omnichannel case management spanning Web forms, REST API webhooks, Email, and WhatsApp. Features automated AI sentiment analysis, urgency prioritization, SLA deadline timers, and intelligent draft generation.",
    screenshot: "/images/features/service-inquiries.png",
    screenshotCaption:
      "Service Cloud inbox showing active case queues, priority indicators, AI sentiment analysis, and smart response drafting.",
    stats: [
      { label: "First Response SLA", value: "4.0 hrs", detail: "Automated escalation timers across email and web tickets" },
      { label: "Agent Time Saved", value: "48%", detail: "Pre-drafted AI copilot answers tailored to customer context" },
      { label: "Customer CSAT", value: "98.2%", detail: "Consistent, personalized omnichannel resolution tracking" },
    ],
    overviewParagraphs: [
      "Customer retention and expansion depend on world-class post-sale support. LeadCRM Service Cloud provides support engineering and customer success teams with a high-throughput unified inbox designed to manage complex customer inquiries effortlessly.",
      "Incoming customer tickets from web forms, support email channels, or mobile messaging are automatically unified under the customer's permanent record. The AI triage copilot instantly evaluates ticket sentiment, detects priority urgency, categorizes technical topics, and generates a context-aware smart response draft.",
      "Support agents can collaborate internally using private staff notes, adjust ticket priorities on the fly, and send customer replies via their preferred communication channel—all while SLA timers guarantee contractual response adherence.",
    ],
    keyCapabilities: [
      {
        title: "Unified Omnichannel Inbox",
        description:
          "Consolidate email, WhatsApp, and web inquiries into a single queue with unified threading, status filters, and contact linkage.",
        tag: "Omnichannel Queue",
      },
      {
        title: "AI Sentiment & Urgency Triage",
        description:
          "Automatic sentiment detection flags frustrated customers and technical outages instantly, escalating them to High or Urgent priority.",
        tag: "Smart Triage",
      },
      {
        title: "AI Response Copilot",
        description:
          "Generate personalized, technically accurate reply drafts with one click. Agents can review, refine, and dispatch in seconds.",
        tag: "Agent Productivity",
      },
      {
        title: "Internal Notes & Collaboration",
        description:
          "Add confidential staff notes to tickets for escalations, engineering investigations, and manager approvals without customer visibility.",
        tag: "Team Coordination",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Omnichannel Ingestion",
        subtitle: "Multi-source capture",
        description: "Customers open cases via web portal, email dispatch, or messaging endpoints. A unique ticket number (e.g., TCK-162644) is generated.",
      },
      {
        step: 2,
        title: "AI Copilot Analysis",
        subtitle: "Instant classification",
        description: "The engine classifies the topic (technical, billing, onboarding, security), detects sentiment, and sets SLA deadlines.",
      },
      {
        step: 3,
        title: "Agent Review & Smart Draft",
        subtitle: "Assisted resolution",
        description: "Agents view the ticket history and one-click accept or modify the AI-suggested solution before replying.",
      },
      {
        step: 4,
        title: "Resolution & SLA Logging",
        subtitle: "SLA compliance",
        description: "Tickets close with logged resolution timestamps, providing transparent compliance data for executive reporting.",
      },
    ],
    deepDive: {
      title: "Engineered for Enterprise SLA Adherence",
      description:
        "Every second counts when critical enterprise workflows face downtime. Our Service Cloud is built to eliminate ticket triage bottlenecks.",
      points: [
        { label: "Public Status Tracker", text: "Customers can check ticket status and resolution progress anytime using their ticket reference code." },
        { label: "Cross-Module Context", text: "Support agents can view linked deals and lead history to provide white-glove VIP treatment to key accounts." },
        { label: "Audit-Ready Logs", text: "Every status transition, agent assignment, and message exchange is immutably timestamped." },
      ],
    },
    targetRole: "Customer Support Engineers, Triage Leads & VP of Customer Success",
    liveConsoleRoute: "/admin/inbox",
    relatedSlugs: ["customer-360", "sales-pipeline", "web-to-lead"],
  },

  "marketing-attribution": {
    slug: "marketing-attribution",
    category: "Marketing Automation & ROI Tracking",
    badge: "Marketing Cloud",
    title: "Closed-Loop Campaign Attribution & Marketing ROI",
    headline: "Prove exact dollar-for-dollar revenue attribution for every marketing campaign.",
    summary:
      "A complete campaign governance and revenue attribution system. Track actual ad spend, budgeted costs, UTM tagging (source, medium, campaign), dynamic audience segments, and automated closed-won revenue calculation.",
    screenshot: "/images/features/marketing-attribution.png",
    screenshotCaption:
      "Marketing Cloud dashboard showing live campaign ROI percentages, spend vs. revenue generated, and audience segments.",
    stats: [
      { label: "Attribution Accuracy", value: "100%", detail: "Full closed-loop credit from initial click to closed contract" },
      { label: "Average Campaign ROI", value: "+384%", detail: "Optimized ad spend redirected from low-performing channels" },
      { label: "Audience Segments", value: "Dynamic", detail: "Rules-based filtering by AI grade, deal value, and status" },
    ],
    overviewParagraphs: [
      "Modern marketing leaders need to defend their budgets with indisputable revenue data. LeadCRM's Marketing Cloud provides continuous closed-loop attribution, linking top-of-funnel campaign clicks directly to bottom-line closed contracts.",
      "Create and manage campaigns across paid search, social outreach, email nurture, webinars, and field events. Assign budgets, monitor actual expenditures, and generate standardized UTM tags that automatically propagate through Web-to-Lead forms.",
      "When a prospect converts into a deal that closes won, the revenue is automatically credited to the sponsoring marketing campaign. Real-time ROI calculations and dynamic audience segmentation empower growth teams to double down on winning channels.",
    ],
    keyCapabilities: [
      {
        title: "Closed-Loop ROI Tracking",
        description:
          "Automatic revenue calculation formula: ((Revenue - Spend) / Spend) * 100 updates the moment deals are marked Closed Won.",
        tag: "Revenue Attribution",
      },
      {
        title: "Standardized UTM Governance",
        description:
          "Enforce consistent UTM campaign codes, sources, and mediums across digital advertising to prevent dirty reporting data.",
        tag: "Tracking Standards",
      },
      {
        title: "Dynamic Audience Segmentation",
        description:
          "Create targeted contact segments based on AI qualification tier, deal size, or geographic region for personalized re-engagement.",
        tag: "Audience Builder",
      },
      {
        title: "Multi-Channel Campaign Types",
        description:
          "Support for Search Ads, Social Campaigns, Email Newsletters, Enterprise Summits, and Inbound SEO initiatives.",
        tag: "Channel Management",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Campaign Initialization",
        subtitle: "Budgeting & tagging",
        description: "Set campaign codes, objectives, start dates, and budgeted spend in the marketing command center.",
      },
      {
        step: 2,
        title: "Traffic Tracking & Lead Tagging",
        subtitle: "Inbound capture",
        description: "Campaign UTM tags automatically attach to inbound leads as hidden fields during form submission.",
      },
      {
        step: 3,
        title: "Opportunity Association",
        subtitle: "Pipeline linkage",
        description: "When leads advance to Deals, the parent campaign remains linked throughout all negotiation stages.",
      },
      {
        step: 4,
        title: "Real-Time ROI Calculation",
        subtitle: "Revenue realization",
        description: "Closing a deal automatically updates the campaign's total realized revenue and computed ROI percentage.",
      },
    ],
    deepDive: {
      title: "Eliminating Marketing Blind Spots",
      description:
        "Stop guessing which marketing channels drive real revenue. Get exact financial attribution that aligns marketing with the CFO's desk.",
      points: [
        { label: "Direct Financial Alignment", text: "Tie marketing expenditures directly to closed revenue in real time." },
        { label: "Reliable Campaign Tracking", text: "Direct first-party tracking preserves attribution even with modern browser privacy controls." },
        { label: "Audience Exporting", text: "Export high-value customer segments for targeted outreach and re-engagement." },
      ],
    },
    targetRole: "Chief Marketing Officers (CMOs), Growth Marketers & Demand Generation Leads",
    liveConsoleRoute: "/admin/campaigns",
    relatedSlugs: ["deals-forecasting", "sales-pipeline", "web-to-lead"],
  },

  "web-to-lead": {
    slug: "web-to-lead",
    category: "Inbound Capture & Lead Routing",
    badge: "Capture Engine",
    title: "Enterprise Web-to-Lead Automation Engine",
    headline: "Generate embeddable, customizable HTML forms with built-in spam protection and AI routing.",
    summary:
      "A complete Web-to-Lead solution offering zero-dependency embeddable forms, automatic field validation, hidden campaign tagging, honeypot spam protection, and sub-second ingestion into your CRM pipeline.",
    screenshot: "/images/features/web-to-lead-setup.png",
    screenshotCaption:
      "Web-to-Lead Form Generator showing selectable form fields, return URL configuration, live code generator, and interactive preview.",
    stats: [
      { label: "Daily Ingestion Quota", value: "500 / Day", detail: "Configurable enterprise rate limits per domain" },
      { label: "Form Setup Time", value: "< 2 Mins", detail: "Copy-paste production HTML directly into any CMS or landing page" },
      { label: "Spam Rejection Rate", value: "99.4%", detail: "Zero-friction honeypot fields filter automated bot submissions" },
    ],
    overviewParagraphs: [
      "Inbound forms are the front door to your business. If form submissions are lost in email inboxes or fail to capture campaign attribution, marketing spend is squandered.",
      "LeadCRM's Web-to-Lead builder provides a setup tool that mirrors enterprise standard Web-to-Lead protocols. Admins simply select the fields they need—first name, last name, email, phone, company, title, estimated budget, and requirements—and the system generates clean, self-contained HTML and CSS ready to paste into Webflow, WordPress, Next.js, or static landing pages.",
      "The generated code includes intelligent hidden inputs for campaign attribution and return redirect URLs (`retURL`), alongside invisible honeypot traps that neutralize automated web crawlers without frustrating human visitors with CAPTCHAs.",
    ],
    keyCapabilities: [
      {
        title: "Zero-Dependency HTML Generation",
        description:
          "Generates clean, vanilla HTML and scoped CSS classes that render flawlessly across any browser, CMS, or website builder.",
        tag: "Embed Anywhere",
      },
      {
        title: "Silent Honeypot Anti-Spam",
        description:
          "Protects your lead queue from spam bots using hidden honeypot fields that bot scrapers fill but real humans never see.",
        tag: "Bot Protection",
      },
      {
        title: "Seamless retURL Redirection",
        description:
          "Automatically redirects visitors to your custom thank-you or confirmation page while passing the generated lead reference ID in the URL.",
        tag: "User Experience",
      },
      {
        title: "Campaign Source Tagging",
        description:
          "Embeds hidden campaign codes and lead source tags to guarantee 100% attribution for every inbound submission.",
        tag: "Attribution Link",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Field Configuration",
        subtitle: "Setup & customization",
        description: "Choose required and optional fields, enter your custom thank-you URL, and associate an active marketing campaign.",
      },
      {
        step: 2,
        title: "HTML Code Copy",
        subtitle: "One-click clipboard",
        description: "Click 'Copy HTML Code' to grab the self-contained embed snippet complete with modern responsive CSS.",
      },
      {
        step: 3,
        title: "Website Embedding",
        subtitle: "Publish anywhere",
        description: "Paste the code into your marketing site, landing pages, or documentation portals with zero external JavaScript dependencies.",
      },
      {
        step: 4,
        title: "Instant Ingestion & Triage",
        subtitle: "Automated routing",
        description: "Visitor submissions instantly spawn lead records in the CRM, calculate AI scores, and notify the designated sales reps.",
      },
    ],
    deepDive: {
      title: "Why Web-to-Lead is the Gold Standard",
      description:
        "Engineered to match the bulletproof reliability of enterprise Web-to-Lead while removing the legacy complexity.",
      points: [
        { label: "Framework Agnostic", text: "Works out of the box with React, Vue, Svelte, Hugo, Webflow, WordPress, Shopify, or plain HTML." },
        { label: "Configurable Rate Limits", text: "Built-in token bucket rate limiting prevents abuse without rejecting legitimate peak-traffic surges." },
        { label: "Immediate Redirection", text: "Delivers a smooth, professional visitor journey without jarring full-page refreshes or delays." },
      ],
    },
    targetRole: "Demand Generation Managers, Marketing Web Developers & RevOps Specialists",
    liveConsoleRoute: "/admin/web-to-lead",
    relatedSlugs: ["sales-pipeline", "marketing-attribution", "service-cloud"],
  },

  "deals-forecasting": {
    slug: "deals-forecasting",
    category: "Revenue Operations & Forecasting",
    badge: "Revenue Cloud",
    title: "Deals Management & Revenue Forecasting",
    headline: "Forecast quarterly earnings with precision probability-weighted pipeline analytics.",
    summary:
      "A comprehensive deal execution and revenue forecasting engine. Track contract milestones across Discovery, Proposal, Negotiation, Won, and Lost stages with automated weighted values, currency tracking, and expected close dates.",
    screenshot: "/images/features/deals-forecasting.png",
    screenshotCaption:
      "Deals and Revenue Forecasting dashboard showing stage pipelines, deal amounts, win probabilities, and total expected values.",
    stats: [
      { label: "Pipeline Value", value: "$411,000", detail: "Total active pipeline tracked in current fiscal period" },
      { label: "Forecast Accuracy", value: "94.6%", detail: "Probability-weighted earnings projection model" },
      { label: "Cycle Time Reduction", value: "-22%", detail: "Automated stage tracking eliminates stalled contract phases" },
    ],
    overviewParagraphs: [
      "Revenue predictability is the hallmark of high-growth software and service enterprises. LeadCRM's Deals Management module equips revenue leaders and account executives with complete visibility into the revenue funnel.",
      "Deals represent qualified sales opportunities with explicit contractual values, associated customer contacts, and target close dates. As opportunities advance through stages—from initial Discovery through Proposal Sent and Contract Negotiation—win probabilities automatically adjust to reflect realistic revenue expectations.",
      "With multi-currency support, stage change audit tracking, and automated marketing campaign attribution, finance and sales leadership can generate reliable quarterly earnings forecasts that executive boards can count on.",
    ],
    keyCapabilities: [
      {
        title: "Probability-Weighted Pipeline",
        description:
          "Calculates weighted revenue for each deal based on stage completion percentage, delivering realistic forecasting models.",
        tag: "Predictive Analytics",
      },
      {
        title: "Multi-Stage Deal Lifecycle",
        description:
          "Progress opportunities through Discovery (20%), Proposal (50%), Negotiation (80%), and Won (100%) or Lost (0%).",
        tag: "Stage Governance",
      },
      {
        title: "Customer 360 Account Linkage",
        description:
          "Every deal is deeply linked to the primary contact record, providing a complete history of customer communications and inquiries.",
        tag: "Account Intelligence",
      },
      {
        title: "Expected Close Date Alerts",
        description:
          "Visual alerts highlight upcoming milestone deadlines, keeping sales reps focused on closing deals before quarter-end.",
        tag: "Deal Velocity",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Opportunity Creation",
        subtitle: "Lead conversion or direct entry",
        description: "Opportunities originate either from qualified Lead conversion or direct creation by Account Executives.",
      },
      {
        step: 2,
        title: "Discovery & Qualification",
        subtitle: "Scoping & stakeholder mapping",
        description: "Reps document customer pain points, budget authority, and timeline constraints, logging activities directly on the deal.",
      },
      {
        step: 3,
        title: "Proposal & Negotiation",
        subtitle: "Contract drafting",
        description: "Proposals are submitted with formal pricing. Probability increases to 80% as commercial terms are finalized.",
      },
      {
        step: 4,
        title: "Closed Won Realization",
        subtitle: "Revenue attribution",
        description: "Upon signing, the deal marks Closed Won (100%), crediting the originating marketing campaign and updating executive KPIs.",
      },
    ],
    deepDive: {
      title: "Precision Revenue Intelligence",
      description:
        "Designed to eliminate discrepancies between sales pipeline reports and actual accounting revenue recognition.",
      points: [
        { label: "Campaign Revenue Recapture", text: "Instantly see which marketing campaigns yielded the highest closed deal value." },
        { label: "Historical Stage Duration", text: "Identify operational bottlenecks where deals spend excessive time before advancing." },
        { label: "Executive Reporting Views", text: "Clean summaries formatted for executive briefings and investor updates." },
      ],
    },
    targetRole: "Account Executives, Sales Directors, VP of Revenue & Chief Financial Officers",
    liveConsoleRoute: "/admin/deals",
    relatedSlugs: ["sales-pipeline", "customer-360", "marketing-attribution"],
  },

  "customer-360": {
    slug: "customer-360",
    category: "Relationship & Activity Management",
    badge: "Customer 360",
    title: "Complete Customer 360 & Activity Management",
    headline: "Unify every customer interaction, communication touchpoint, and deal across the company.",
    summary:
      "A complete single-pane-of-glass record for every customer contact. Consolidates contact profiles, communication timelines, logged sales calls, meeting notes, pending support cases, and active deals into one cohesive workspace.",
    screenshot: "/images/features/customer-360.png",
    screenshotCaption:
      "Customer 360 directory showing contacts, company affiliations, associated open deals, and unified activity histories.",
    stats: [
      { label: "Cross-Team Visibility", value: "100%", detail: "Shared history across sales, marketing, and support teams" },
      { label: "Context Switching", value: "Zero", detail: "All tickets, deals, and notes accessible in a single view" },
      { label: "Relationship Retention", value: "+31%", detail: "Proactive account reviews and timely milestone reminders" },
    ],
    overviewParagraphs: [
      "Customer relationships are multifaceted. When an account executive doesn't know that their prospective client has an open critical support ticket, deals fall apart. When support engineers cannot see that an account is up for renewal, opportunities are lost.",
      "LeadCRM Customer 360 solves this organizational fragmentation by providing a single source of truth for every contact in your ecosystem. From the first website submission through dozens of support queries and multiple contract renewals, every interaction is permanently recorded.",
      "The integrated Activity Timeline empowers reps to schedule follow-up tasks, log client phone calls, record meeting summaries, and set milestone due dates—ensuring your team never drops the ball on a strategic relationship.",
    ],
    keyCapabilities: [
      {
        title: "Unified Interaction Timeline",
        description:
          "Chronological stream of emails, support tickets, deal stage advancements, and internal staff notes in one clean timeline.",
        tag: "Activity Stream",
      },
      {
        title: "Task & Meeting Scheduler",
        description:
          "Create actionable tasks with target due dates and completion checkboxes linked directly to customer accounts.",
        tag: "Task Management",
      },
      {
        title: "Account Health & Deal Linkage",
        description:
          "View all historical and active deals belonging to an account alongside their win/loss status and total lifetime value.",
        tag: "Account Intelligence",
      },
      {
        title: "Universal Search & Filtering",
        description:
          "Find any contact instantly by name, email domain, company, or job title with instant sub-millisecond search.",
        tag: "Fast Navigation",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Contact Creation & Synthesis",
        subtitle: "Automatic profile building",
        description: "Contacts are automatically generated upon lead qualification or created manually for key enterprise stakeholders.",
      },
      {
        step: 2,
        title: "Omnichannel Engagement Logging",
        subtitle: "Multi-touch recording",
        description: "Calls, emails, WhatsApp messages, and meetings are logged with clear summaries and action items.",
      },
      {
        step: 3,
        title: "Cross-Functional Collaboration",
        subtitle: "Sales & support alignment",
        description: "Support reps check active sales conversations before replying; account executives review ticket health before renewal calls.",
      },
      {
        step: 4,
        title: "Account Expansion & QBRs",
        subtitle: "Long-term customer success",
        description: "Schedule recurring Quarterly Business Reviews and log roadmap alignment notes to drive enterprise account retention.",
      },
    ],
    deepDive: {
      title: "Eliminating Corporate Data Silos",
      description:
        "When sales and support share the same customer reality, enterprise customers receive consistent, white-glove treatment.",
      points: [
        { label: "Zero Disjointed Systems", text: "No more syncing errors between separate CRM, ticketing, and marketing databases." },
        { label: "Complete Organizational Memory", text: "When an account executive departs, the new rep picks up with full historical relationship context." },
        { label: "Data Privacy & Governance", text: "Strict role-based access control prevents unauthorized viewing of sensitive account notes." },
      ],
    },
    targetRole: "Account Managers, Customer Success Managers, Sales Engineers & Solutions Architects",
    liveConsoleRoute: "/admin/contacts",
    relatedSlugs: ["sales-pipeline", "service-cloud", "deals-forecasting"],
  },
};
