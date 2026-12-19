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
    category: "Sales & Leads",
    badge: "Sales",
    title: "Leads & Sales Pipeline",
    headline: "Turn new inquiries into organized sales conversations.",
    summary:
      "Track leads with simple Board and List views. Automatic lead scoring rates each inquiry as Hot, Warm, or Cold with a short explanation so your team knows who to follow up with first.",
    screenshot: "/images/features/sales-pipeline.png",
    screenshotCaption:
      "Sales Board showing lead stages, estimated values, and clear priority ratings.",
    stats: [
      { label: "Views", value: "Board & List", detail: "Switch between visual stages and searchable rows" },
      { label: "Scoring", value: "Hot / Warm / Cold", detail: "Clear explanations with every score" },
      { label: "Next Step", value: "1-Click Deals", detail: "Convert ready leads into active deals" },
    ],
    overviewParagraphs: [
      "Responding quickly to interested buyers makes it easier to close sales. LeadCRM brings lead capture, scoring, and follow-up tracking together in one workspace.",
      "Whenever a new lead arrives from a website form or is added by your team, the AI assistant reviews the details, gives it a score from 0 to 100, and explains why it was rated Hot, Warm, or Cold.",
      "Move leads through your custom stages by dragging cards on the Board or picking a stage from the dropdown menu. When a lead is ready, convert it into a Deal with one click.",
    ],
    keyCapabilities: [
      {
        title: "Clear Lead Scoring",
        description:
          "Each lead receives a 0–100 score and a short reason based on company details, estimated budget, and message context.",
        tag: "Lead Score",
      },
      {
        title: "Board & List Views",
        description:
          "See every lead at a glance across customizable stages, filter by rating, or search by name and company.",
        tag: "Pipeline",
      },
      {
        title: "One-Click Deal Conversion",
        description:
          "Turn a qualified lead into a Deal while keeping the contact profile and campaign source linked.",
        tag: "Deals",
      },
      {
        title: "Campaign Tracking",
        description:
          "See which marketing campaign or website form brought in each lead.",
        tag: "Attribution",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Lead Arrives",
        subtitle: "Automatic capture",
        description: "New inquiries arrive from your website forms or campaign links and are checked for spam.",
      },
      {
        step: 2,
        title: "Score & Explanation",
        subtitle: "Prioritize faster",
        description: "The AI assistant rates the lead as Hot, Warm, or Cold and suggests a practical next step.",
      },
      {
        step: 3,
        title: "Follow Up",
        subtitle: "Stay organized",
        description: "Reps reach out, log notes and calls, and move leads through each stage.",
      },
      {
        step: 4,
        title: "Convert to a Deal",
        subtitle: "Close the sale",
        description: "Move qualified leads into Deals to track pricing, expected close dates, and outcomes.",
      },
    ],
    deepDive: {
      title: "Why Teams Like This Pipeline",
      description:
        "Everything is designed to be simple to learn and quick to use every day.",
      points: [
        { label: "Connected Records", text: "Leads, contacts, and deals stay linked so nothing gets duplicated." },
        { label: "Transparent Scoring", text: "Always see the reason behind a lead's score before reaching out." },
        { label: "Custom Stages", text: "Name and order stages to match how your team actually sells." },
      ],
    },
    targetRole: "Sales Reps, Account Managers & Team Leads",
    liveConsoleRoute: "/admin/leads",
    relatedSlugs: ["deals-forecasting", "web-to-lead", "customer-360"],
  },

  "service-cloud": {
    slug: "service-cloud",
    category: "Customer Support",
    badge: "Support",
    title: "Support Inquiries & Shared Inbox",
    headline: "Help customers faster with organized threads and draft replies.",
    summary:
      "Manage incoming customer questions in one shared inbox. The AI assistant summarizes each message, flags urgency, and drafts replies grounded in your company knowledge base.",
    screenshot: "/images/features/service-inquiries.png",
    screenshotCaption:
      "Shared inbox showing customer threads, AI summary, and reply composer.",
    stats: [
      { label: "Inbox", value: "Shared Queue", detail: "Keep every customer conversation in one place" },
      { label: "Replies", value: "AI Drafts", detail: "Review and edit drafts before sending" },
      { label: "Tracking", value: "Ticket Numbers", detail: "Customers can check status anytime" },
    ],
    overviewParagraphs: [
      "Good customer support keeps customers coming back. LeadCRM gives your team one shared inbox to read, organize, and reply to incoming questions.",
      "When a customer submits an inquiry, it is saved under their contact profile with a unique ticket number. The AI assistant creates a short summary, detects customer tone and priority, and prepares a suggested reply.",
      "Staff can leave private internal notes for teammates, update status and priority, and edit every draft before sending it to the customer.",
    ],
    keyCapabilities: [
      {
        title: "Shared Inbox",
        description:
          "View open and resolved inquiries with full conversation history and contact details side by side.",
        tag: "Inbox",
      },
      {
        title: "AI Summary & Tone",
        description:
          "Quickly understand what a customer needs and spot urgent messages right away.",
        tag: "AI Summary",
      },
      {
        title: "Draft Replies",
        description:
          "Generate a polite, concise draft reply from your conversation history and company FAQ. You always stay in control before sending.",
        tag: "Reply Drafts",
      },
      {
        title: "Private Team Notes",
        description:
          "Share context with colleagues inside the ticket thread without sending notes to the customer.",
        tag: "Collaboration",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Customer Sends Inquiry",
        subtitle: "Instant ticket number",
        description: "Visitors submit a question through the support form and immediately receive a ticket number.",
      },
      {
        step: 2,
        title: "Automatic Summary",
        subtitle: "Ready to review",
        description: "The AI assistant summarizes the message, assigns a topic and priority, and drafts a first reply.",
      },
      {
        step: 3,
        title: "Edit & Reply",
        subtitle: "Human review first",
        description: "Agents review the thread, leave internal notes if needed, and edit the draft before sending.",
      },
      {
        step: 4,
        title: "Resolve & Track",
        subtitle: "Clear status updates",
        description: "Update the ticket status so both your team and the customer see the latest progress.",
      },
    ],
    deepDive: {
      title: "Built for Clear, Reliable Support",
      description:
        "Keep response times low without losing the personal touch.",
      points: [
        { label: "Ticket Status Lookup", text: "Customers can check their ticket status anytime using their ticket number." },
        { label: "Full Customer Context", text: "See linked leads and deals alongside the support conversation." },
        { label: "Complete History", text: "Every status change, note, and message is timestamped and easy to follow." },
      ],
    },
    targetRole: "Support Agents & Customer Success Teams",
    liveConsoleRoute: "/admin/inbox",
    relatedSlugs: ["customer-360", "sales-pipeline", "web-to-lead"],
  },

  "marketing-attribution": {
    slug: "marketing-attribution",
    category: "Marketing & Campaigns",
    badge: "Marketing",
    title: "Campaigns & Revenue Tracking",
    headline: "See which marketing campaigns actually bring in customers.",
    summary:
      "Track campaign budgets, actual spend, and traffic source tags in one place. When a lead linked to a campaign becomes a won deal, the revenue is credited automatically.",
    screenshot: "/images/features/marketing-attribution.png",
    screenshotCaption:
      "Campaign overview showing budgets, spend, linked leads, and revenue results.",
    stats: [
      { label: "Budgets", value: "Spend vs. Revenue", detail: "Compare campaign cost with won deals" },
      { label: "Tagging", value: "Campaign Tags", detail: "Track traffic source and channel on each lead" },
      { label: "Groups", value: "Contact Segments", detail: "Organize contacts for follow-up campaigns" },
    ],
    overviewParagraphs: [
      "Knowing which campaigns work helps you spend your marketing budget wisely. LeadCRM connects your campaigns directly to leads and won deals.",
      "Set up campaigns for search ads, social media, email, webinars, or events. Track budgets and actual spend, and attach campaign tags to your website forms.",
      "When a lead from a campaign converts into a Deal and closes as Won, the deal amount is automatically credited back to that campaign.",
    ],
    keyCapabilities: [
      {
        title: "Automatic Revenue Credit",
        description:
          "Compare campaign spend against revenue from won deals without manual spreadsheets.",
        tag: "Results",
      },
      {
        title: "Simple Source Tracking",
        description:
          "Track Traffic Source, Channel, and Campaign Tag on every website form submission.",
        tag: "Tracking",
      },
      {
        title: "Contact Groups",
        description:
          "Build saved groups of contacts based on status, company, or deal value.",
        tag: "Segments",
      },
      {
        title: "Channel Organization",
        description:
          "Manage paid ads, email, events, and organic campaigns side by side.",
        tag: "Campaigns",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Create a Campaign",
        subtitle: "Set goals & budget",
        description: "Add the campaign name, dates, channel, and planned budget.",
      },
      {
        step: 2,
        title: "Link Your Forms",
        subtitle: "Automatic tagging",
        description: "Attach the campaign to a website form so incoming leads are tagged automatically.",
      },
      {
        step: 3,
        title: "Track Deals",
        subtitle: "Keep the link intact",
        description: "When a lead converts into a Deal, the originating campaign stays connected.",
      },
      {
        step: 4,
        title: "Measure Results",
        subtitle: "Real revenue totals",
        description: "When a deal is marked Won, its value updates the campaign totals automatically.",
      },
    ],
    deepDive: {
      title: "Clear Answers on Marketing Performance",
      description:
        "See what drives real revenue instead of relying on clicks alone.",
      points: [
        { label: "Linked to Real Sales", text: "Campaign results reflect actual won deals." },
        { label: "Consistent Tracking", text: "Form tags carry through automatically from first visit to final deal." },
        { label: "Easy Group Filtering", text: "Organize high-value contacts for future outreach." },
      ],
    },
    targetRole: "Marketing Managers, Founders & Growth Teams",
    liveConsoleRoute: "/admin/campaigns",
    relatedSlugs: ["deals-forecasting", "sales-pipeline", "web-to-lead"],
  },

  "web-to-lead": {
    slug: "web-to-lead",
    category: "Website Forms",
    badge: "Forms",
    title: "Website Forms",
    headline: "Capture leads from any page with a shareable link or embed code.",
    summary:
      "Create customizable contact forms with the fields you need, hidden spam protection, campaign tracking, and a custom thank-you page redirect.",
    screenshot: "/images/features/web-to-lead-setup.png",
    screenshotCaption:
      "Website Forms builder showing field selection, thank-you page settings, and sharing options.",
    stats: [
      { label: "Sharing", value: "Link or Embed", detail: "Share a hosted link or embed on your site" },
      { label: "Protection", value: "Spam Filter", detail: "Hidden spam protection with no puzzles" },
      { label: "Follow-Up", value: "Auto Scoring", detail: "New submissions become scored leads" },
    ],
    overviewParagraphs: [
      "Contact forms are often the first step in a customer relationship. With Website Forms, every submission goes straight into your workspace instead of getting lost in an inbox.",
      "Choose which fields to show, write your heading and button text, and optionally link a campaign or custom Thank-You Page URL.",
      "Share the form using its direct link or copy the embed snippet into your website. Built-in hidden spam protection filters out automated bots without slowing down real visitors.",
    ],
    keyCapabilities: [
      {
        title: "Hosted Link & Embed Options",
        description:
          "Use the direct hosted form link right away, or embed the form on your own website.",
        tag: "Easy Sharing",
      },
      {
        title: "Hidden Spam Protection",
        description:
          "Filters automated spam submissions quietly in the background without annoying visitors.",
        tag: "Spam Protection",
      },
      {
        title: "Custom Thank-You Page",
        description:
          "Send visitors to your own thank-you page after submitting, along with their new reference number.",
        tag: "Redirects",
      },
      {
        title: "Automatic Campaign Tagging",
        description:
          "Every form submission remembers which campaign and traffic source brought the visitor in.",
        tag: "Tracking",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Build Your Form",
        subtitle: "Pick your fields",
        description: "Choose the fields you want to collect, add a heading, and optionally link a campaign.",
      },
      {
        step: 2,
        title: "Share or Embed",
        subtitle: "Publish quickly",
        description: "Open the hosted link directly or copy the embed code into your website.",
      },
      {
        step: 3,
        title: "Visitor Submits",
        subtitle: "Instant confirmation",
        description: "Submissions are checked for spam, saved as a Lead and Contact, and confirmed immediately.",
      },
      {
        step: 4,
        title: "AI Scores the Lead",
        subtitle: "Ready for follow-up",
        description: "Your team sees the new lead in the pipeline with a clear rating and reason.",
      },
    ],
    deepDive: {
      title: "Simple Lead Capture Without Extra Tools",
      description:
        "Save time by connecting your website directly to your sales pipeline.",
      points: [
        { label: "Works With Any Site", text: "Share a hosted link or embed on WordPress, Webflow, Shopify, or custom pages." },
        { label: "Submission Limits", text: "Built-in request limits help protect your inbox from sudden bursts of spam." },
        { label: "Consistent Follow-Up", text: "Every visitor receives a clear confirmation and reference number." },
      ],
    },
    targetRole: "Marketing Teams, Small Business Owners & Web Managers",
    liveConsoleRoute: "/admin/web-to-lead",
    relatedSlugs: ["sales-pipeline", "marketing-attribution", "service-cloud"],
  },

  "deals-forecasting": {
    slug: "deals-forecasting",
    category: "Deals & Pipeline",
    badge: "Deals",
    title: "Deals & Revenue",
    headline: "Keep track of active deals, values, and expected close dates.",
    summary:
      "Manage opportunities across customizable stages—from Discovery through Proposal, Negotiation, Won, and Lost—with clear totals and linked contacts.",
    screenshot: "/images/features/deals-forecasting.png",
    screenshotCaption:
      "Deals workspace showing stages, deal values, and expected close dates.",
    stats: [
      { label: "Stages", value: "Customizable", detail: "Match stages to your sales process" },
      { label: "Values", value: "Multi-Currency", detail: "Track deal amounts and probabilities" },
      { label: "Linked", value: "Contacts & Campaigns", detail: "Keep full history on every deal" },
    ],
    overviewParagraphs: [
      "Staying on top of active deals helps your team plan ahead with confidence. LeadCRM gives you a clear view of every opportunity in progress.",
      "Deals can be created from qualified leads with one click or added directly by your team. As a deal moves forward, update its stage, value, probability, and expected close date.",
      "When a deal is marked Won, its linked marketing campaign is updated automatically so your reporting stays accurate.",
    ],
    keyCapabilities: [
      {
        title: "Expected Revenue View",
        description:
          "See total pipeline value alongside expected revenue based on each deal's stage and probability.",
        tag: "Forecasting",
      },
      {
        title: "Custom Deal Stages",
        description:
          "Configure ordered stages to fit how your team moves from first call to signed deal.",
        tag: "Stages",
      },
      {
        title: "Linked Contact History",
        description:
          "Open the contact profile from any deal to review past messages, notes, and tickets.",
        tag: "Contacts",
      },
      {
        title: "Close Date Tracking",
        description:
          "Keep target close dates visible so follow-ups stay on schedule.",
        tag: "Planning",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Create a Deal",
        subtitle: "From a lead or directly",
        description: "Convert a ready lead or add a new opportunity manually.",
      },
      {
        step: 2,
        title: "Track Progress",
        subtitle: "Keep notes updated",
        description: "Record calls, meetings, and next steps directly on the deal.",
      },
      {
        step: 3,
        title: "Send Proposal",
        subtitle: "Update value & date",
        description: "Adjust deal amounts and expected close dates as conversations progress.",
      },
      {
        step: 4,
        title: "Mark Won or Lost",
        subtitle: "Automatic updates",
        description: "Closing a deal as Won automatically updates linked campaign revenue.",
      },
    ],
    deepDive: {
      title: "Clear Visibility Into What's Closing",
      description:
        "No more guessing which deals are moving forward and which need attention.",
      points: [
        { label: "Campaign Credit", text: "Instantly see which campaigns produced won deals." },
        { label: "Accessible Stage Controls", text: "Move deals by drag and drop or using the stage dropdown." },
        { label: "Simple Overview", text: "Focus on deal values, dates, and next actions without clutter." },
      ],
    },
    targetRole: "Account Managers, Sales Teams & Founders",
    liveConsoleRoute: "/admin/deals",
    relatedSlugs: ["sales-pipeline", "customer-360", "marketing-attribution"],
  },

  "customer-360": {
    slug: "customer-360",
    category: "Contacts & Activity",
    badge: "Contacts",
    title: "Contacts & Activity History",
    headline: "One profile for every customer's inquiries, leads, deals, and notes.",
    summary:
      "Stop jumping between tools to find context. Every contact record combines messages, support tickets, sales leads, deals, and team notes in one timeline.",
    screenshot: "/images/features/customer-360.png",
    screenshotCaption:
      "Contacts directory showing linked companies, deals, and activity history.",
    stats: [
      { label: "History", value: "One Timeline", detail: "Emails, notes, tickets, and deals together" },
      { label: "Search", value: "Quick Lookup", detail: "Find contacts by name, email, or company" },
      { label: "Teamwork", value: "Shared Context", detail: "Sales and support see the same record" },
    ],
    overviewParagraphs: [
      "Great customer relationships depend on context. When sales knows about an open support issue—or support sees an active deal—everyone gives better service.",
      "LeadCRM automatically links inquiries, leads, deals, and notes to a single contact profile so nothing falls through the cracks.",
      "Use the activity timeline to log calls, emails, meetings, and follow-up tasks right on the customer record.",
    ],
    keyCapabilities: [
      {
        title: "Unified Timeline",
        description:
          "Browse emails, support inquiries, stage updates, and team notes in chronological order.",
        tag: "Timeline",
      },
      {
        title: "Notes & Follow-Ups",
        description:
          "Record call summaries, meeting notes, and next steps directly on each contact.",
        tag: "Activities",
      },
      {
        title: "Linked Leads & Deals",
        description:
          "See every active and past opportunity connected to a customer in one place.",
        tag: "Context",
      },
      {
        title: "Simple Search",
        description:
          "Quickly look up any contact by name, email address, or company.",
        tag: "Search",
      },
    ],
    workflow: [
      {
        step: 1,
        title: "Contact Is Created",
        subtitle: "Automatic matching",
        description: "Contacts are created and matched automatically by email when inquiries or leads arrive.",
      },
      {
        step: 2,
        title: "Log Interactions",
        subtitle: "Keep everyone informed",
        description: "Calls, replies, and internal notes are added to the shared timeline.",
      },
      {
        step: 3,
        title: "Share Context",
        subtitle: "Sales & support aligned",
        description: "Anyone on your team can catch up on the full history in seconds.",
      },
      {
        step: 4,
        title: "Build Long-Term Relationships",
        subtitle: "Reliable handoffs",
        description: "Even when accounts change hands, the full conversation history stays intact.",
      },
    ],
    deepDive: {
      title: "Everything About a Customer, Together",
      description:
        "Give your entire team a single, accurate view of every customer.",
      points: [
        { label: "No Duplicate Profiles", text: "Inquiries and leads match existing contacts automatically." },
        { label: "Smooth Handoffs", text: "New team members can pick up any account with complete context." },
        { label: "Controlled Access", text: "Role-based permissions keep workspace settings protected." },
      ],
    },
    targetRole: "Sales Reps, Support Teams & Account Managers",
    liveConsoleRoute: "/admin/contacts",
    relatedSlugs: ["sales-pipeline", "service-cloud", "deals-forecasting"],
  },
};
