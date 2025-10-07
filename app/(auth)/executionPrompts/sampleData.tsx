export interface ExecutionPrompt {
  id: number;
  title: string;
  description: string;
  category: string;
  subtasks: string[];
  prompt: string;
  whatYouGet: string[];
}

export const executionPrompts: ExecutionPrompt[] = [
  {
    id: 1,
    title: "Social Media Campaign Generator",
    description:
      "Create a 30-day Web3 social campaign plan with daily calendar, creative directions, engagement plays, cross-post rewrites, and KPI plan in Markdown.",
    category: "Social Media",
    subtasks: [
      "Daily calendar creation",
      "Creative direction",
      "Engagement strategies",
      "Cross-platform rewrites",
      "KPI planning",
    ],
    prompt:
      "Create a 30-day Web3 social campaign plan with daily calendar, creative directions, engagement plays, cross-post rewrites, and KPI plan in Markdown.",
    whatYouGet: [
      "Complete 30-day content calendar",
      "Platform-specific content strategies",
      "Engagement and community building tactics",
      "Cross-platform content adaptation guide",
      "Comprehensive KPI tracking system",
      "Creative direction and brand guidelines",
      "Actionable daily tasks and objectives",
    ],
  },
  {
    id: 2,
    title: "SEO Blog Article Writer",
    description:
      "Write a fully SEO-optimized Web3 article with title, meta, H1/H2/H3, links, TL;DR in Markdown.",
    category: "Content Marketing",
    subtasks: [
      "SEO research",
      "Content structure",
      "Meta optimization",
      "Internal linking",
      "TL;DR creation",
    ],
    prompt:
      "Write a fully SEO-optimized Web3 article with title, meta, H1/H2/H3, links, TL;DR in Markdown.",
    whatYouGet: [
      "SEO-optimized article (2000-3000 words)",
      "Keyword-rich title and meta description",
      "Proper H1/H2/H3 structure",
      "Internal and external linking strategy",
      "TL;DR summary for quick consumption",
      "Web3-specific insights and terminology",
      "Featured snippet optimization",
    ],
  },
  {
    id: 3,
    title: "Email Newsletter Creator",
    description:
      "Draft a Web3 email newsletter with subject lines, hero block, 3–5 sections, CTAs, PS, in Markdown.",
    category: "Email Marketing",
    subtasks: [
      "Subject line creation",
      "Hero section design",
      "Content sections",
      "CTA optimization",
      "PS addition",
    ],
    prompt:
      "Draft a Web3 email newsletter with subject lines, hero block, 3–5 sections, CTAs, PS, in Markdown.",
    whatYouGet: [
      "5 optimized subject line options",
      "Compelling hero section with CTA",
      "3-5 content sections with Web3 focus",
      "Strategic CTA placement",
      "Engaging PS section",
      "A/B testing recommendations",
      "HTML-ready newsletter structure",
    ],
  },
  {
    id: 4,
    title: "Landing Page Copy Optimizer",
    description:
      "Rewrite landing page copy for conversions with hero, proof strip, value props, FAQs, CTAs in Markdown.",
    category: "Conversion Optimization",
    subtasks: [
      "Hero optimization",
      "Proof elements",
      "Value proposition",
      "FAQ creation",
      "CTA enhancement",
    ],
    prompt:
      "Rewrite landing page copy for conversions with hero, proof strip, value props, FAQs, CTAs in Markdown.",
    whatYouGet: [
      "High-converting hero section",
      "Social proof and trust indicators",
      "Clear value propositions",
      "Comprehensive FAQ section",
      "Strategic CTA placement",
      "Objection-handling copy",
      "Conversion optimization recommendations",
    ],
  },
  {
    id: 5,
    title: "Ad Creative Generator",
    description:
      "Generate ad creatives (hooks, ad texts, headlines, descriptions, visuals, RSA assets, UTM notes) in CSV-style text.",
    category: "Paid Advertising",
    subtasks: [
      "Hook creation",
      "Ad copy writing",
      "Headline optimization",
      "Visual planning",
      "UTM setup",
    ],
    prompt:
      "Generate ad creatives (hooks, ad texts, headlines, descriptions, visuals, RSA assets, UTM notes) in CSV-style text.",
    whatYouGet: [
      "15 compelling ad hooks",
      "10 optimized headlines",
      "8 conversion-focused descriptions",
      "Visual concept descriptions",
      "Complete RSA asset library",
      "UTM tracking parameters",
      "CSV-formatted output for easy import",
    ],
  },
  {
    id: 6,
    title: "Brand Voice Style Guide",
    description:
      "Build a Web3 brand voice guide with voice pillars, examples, emoji/hashtag rules, glossary, localization notes.",
    category: "Brand Strategy",
    subtasks: [
      "Voice definition",
      "Tone examples",
      "Usage guidelines",
      "Glossary creation",
      "Localization planning",
    ],
    prompt:
      "Build a Web3 brand voice guide with voice pillars, examples, emoji/hashtag rules, glossary, localization notes.",
    whatYouGet: [
      "Complete brand voice definition",
      "4-5 detailed voice pillars",
      "Tone and style guidelines",
      "Practical writing examples",
      "Emoji and hashtag usage rules",
      "Web3-specific glossary",
      "Localization recommendations",
    ],
  },
  {
    id: 7,
    title: "Keyword Research Report",
    description:
      "Create an SEO keyword plan with clusters, long-tails, linking map in Markdown tables.",
    category: "SEO",
    subtasks: [
      "Keyword research",
      "Cluster creation",
      "Long-tail identification",
      "Link mapping",
      "Competition analysis",
    ],
    prompt:
      "Create an SEO keyword plan with clusters, long-tails, linking map in Markdown tables.",
    whatYouGet: [
      "10-15 primary keyword targets",
      "Organized keyword clusters",
      "50+ long-tail keyword opportunities",
      "Content-to-keyword mapping strategy",
      "Competitive analysis insights",
      "Internal linking architecture",
      "Markdown tables for easy reference",
    ],
  },
  {
    id: 8,
    title: "Video Script Writer",
    description:
      "Write 3 short-form video scripts (hook, beats, visuals, CTA, captions) in Markdown.",
    category: "Video Marketing",
    subtasks: [
      "Script writing",
      "Hook creation",
      "Visual planning",
      "CTA integration",
      "Caption optimization",
    ],
    prompt:
      "Write 3 short-form video scripts (hook, beats, visuals, CTA, captions) in Markdown.",
    whatYouGet: [
      "3 complete video scripts",
      "Attention-grabbing hooks for each",
      "Detailed visual descriptions",
      "Strategic CTA placement",
      "Caption and hashtag suggestions",
      "Production notes and timing",
      "Platform-specific adaptations",
    ],
  },
  {
    id: 9,
    title: "Influencer Outreach Email/DM",
    description:
      "Draft influencer outreach templates with subject lines, email, DM alt, and follow-up in Markdown.",
    category: "Influencer Marketing",
    subtasks: [
      "Email templates",
      "DM alternatives",
      "Subject lines",
      "Follow-up sequences",
      "Personalization",
    ],
    prompt:
      "Draft influencer outreach templates with subject lines, email, DM alt, and follow-up in Markdown.",
    whatYouGet: [
      "Complete email outreach template",
      "5 subject line variations",
      "DM alternatives for different platforms",
      "3-part follow-up sequence",
      "Personalization research guide",
      "Multiple collaboration proposal options",
      "Response handling templates",
    ],
  },
  {
    id: 10,
    title: "Customer Onboarding Flow",
    description:
      "Build a 5-step onboarding flow with emails, Discord welcome, rescue email, checklist in Markdown.",
    category: "Customer Experience",
    subtasks: [
      "Flow design",
      "Email sequence",
      "Discord integration",
      "Rescue campaigns",
      "Checklist creation",
    ],
    prompt:
      "Build a 5-step onboarding flow with emails, Discord welcome, rescue email, checklist in Markdown.",
    whatYouGet: [
      "Complete 5-step onboarding flow",
      "Email templates for each step",
      "Discord welcome integration",
      "Rescue email campaign",
      "Interactive onboarding checklist",
      "Success metrics and KPIs",
      "Implementation timeline",
    ],
  },
  {
    id: 11,
    title: "Product Launch Campaign Plan",
    description:
      "Create a T-7 to T+3 Web3 launch plan with timeline, channel actions, partners, follow-up in Markdown.",
    category: "Product Marketing",
    subtasks: [
      "Timeline planning",
      "Channel strategy",
      "Partner coordination",
      "Launch execution",
      "Post-launch follow-up",
    ],
    prompt:
      "Create a T-7 to T+3 Web3 launch plan with timeline, channel actions, partners, follow-up in Markdown.",
    whatYouGet: [
      "Complete T-7 to T+3 launch timeline",
      "Channel-specific action plans",
      "Partner coordination strategy",
      "Launch day execution guide",
      "Post-launch follow-up plan",
      "Success metrics and KPIs",
      "Risk mitigation strategies",
    ],
  },
  {
    id: 12,
    title: "Competitor Analysis Report",
    description:
      "Write competitor analysis with comparison table, SWOT, cadence insights, counter-moves in Markdown.",
    category: "Market Research",
    subtasks: [
      "Competitor identification",
      "SWOT analysis",
      "Content analysis",
      "Strategy comparison",
      "Counter-strategies",
    ],
    prompt:
      "Write competitor analysis with comparison table, SWOT, cadence insights, counter-moves in Markdown.",
    whatYouGet: [
      "Comprehensive competitor landscape",
      "Detailed comparison tables",
      "SWOT analysis for each competitor",
      "Content and marketing insights",
      "Strategic counter-move recommendations",
      "Ongoing monitoring framework",
      "Actionable competitive intelligence",
    ],
  },
  {
    id: 13,
    title: "Press Release Generator",
    description:
      "Draft a press release with headline, body, quotes, boilerplate, and media contact in Markdown.",
    category: "Public Relations",
    subtasks: [
      "Headline creation",
      "Body writing",
      "Quote integration",
      "Boilerplate",
      "Media contacts",
    ],
    prompt:
      "Draft a press release with headline, body, quotes, boilerplate, and media contact in Markdown.",
    whatYouGet: [
      "AP-style press release",
      "Compelling headline and subhead",
      "Professional body content",
      "Strategic executive quotes",
      "Company boilerplate",
      "Media kit recommendations",
      "Distribution strategy guide",
    ],
  },
  {
    id: 14,
    title: "Event Marketing Plan",
    description:
      "Build an event marketing runbook with T-14 to T+3 timeline, posts, agenda, KPIs in Markdown.",
    category: "Event Marketing",
    subtasks: [
      "Timeline planning",
      "Content creation",
      "Agenda design",
      "KPI setting",
      "Promotion strategy",
    ],
    prompt:
      "Build an event marketing runbook with T-14 to T+3 timeline, posts, agenda, KPIs in Markdown.",
    whatYouGet: [
      "Complete T-14 to T+3 marketing timeline",
      "Detailed event agenda structure",
      "30+ promotional content pieces",
      "Comprehensive KPI framework",
      "Registration and landing page strategy",
      "Post-event follow-up plan",
      "ROI tracking and analysis guide",
    ],
  },
  {
    id: 15,
    title: "Affiliate Program Kit",
    description:
      "Create an affiliate kit with one-pager, recruitment email, LP copy, creatives, tracking guide in Markdown.",
    category: "Affiliate Marketing",
    subtasks: [
      "Program design",
      "Recruitment materials",
      "Creative assets",
      "Tracking setup",
      "Documentation",
    ],
    prompt:
      "Create an affiliate kit with one-pager, recruitment email, LP copy, creatives, tracking guide in Markdown.",
    whatYouGet: [
      "Complete affiliate program overview",
      "Recruitment email templates",
      "Landing page copy",
      "Creative asset descriptions",
      "Tracking and analytics guide",
      "Legal framework templates",
      "Communication sequence templates",
    ],
  },
  {
    id: 16,
    title: "Content Repurposing Plan",
    description:
      "Repurpose one asset into thread, LI posts, tweets, carousel, video, email with calendar in Markdown.",
    category: "Content Strategy",
    subtasks: [
      "Content analysis",
      "Format adaptation",
      "Platform optimization",
      "Calendar creation",
      "Distribution planning",
    ],
    prompt:
      "Repurpose one asset into thread, LI posts, tweets, carousel, video, email with calendar in Markdown.",
    whatYouGet: [
      "Multi-platform content adaptations",
      "30-day content calendar",
      "Platform-specific optimization",
      "Distribution strategy guide",
      "Performance tracking framework",
      "Cross-promotion tactics",
      "ROI measurement plan",
    ],
  },
  {
    id: 17,
    title: "Community Engagement Playbook",
    description:
      "Build a 14-day community engagement sprint with daily prompts, events, gamification, rules in Markdown.",
    category: "Community Management",
    subtasks: [
      "Sprint planning",
      "Daily activities",
      "Gamification design",
      "Event planning",
      "Rule creation",
    ],
    prompt:
      "Build a 14-day community engagement sprint with daily prompts, events, gamification, rules in Markdown.",
    whatYouGet: [
      "Complete 14-day engagement sprint",
      "Daily activity plans and prompts",
      "Gamification system design",
      "Event planning framework",
      "Community rules and guidelines",
      "50+ engagement prompts",
      "Success metrics and tracking",
    ],
  },
  {
    id: 18,
    title: "Survey & Feedback Form",
    description:
      "Draft a Web3 survey with 8–12 questions, branching, incentive, reminder, and analysis plan in Markdown.",
    category: "Market Research",
    subtasks: [
      "Question design",
      "Branching logic",
      "Incentive planning",
      "Reminder strategy",
      "Analysis framework",
    ],
    prompt:
      "Draft a Web3 survey with 8–12 questions, branching, incentive, reminder, and analysis plan in Markdown.",
    whatYouGet: [
      "Complete 8-12 question survey",
      "Advanced branching logic",
      "Comprehensive incentive strategy",
      "4-part reminder campaign",
      "Detailed analysis framework",
      "Technical implementation guide",
      "Reporting and insights plan",
    ],
  },
  {
    id: 19,
    title: "Podcast Episode Planner",
    description:
      "Plan a podcast with outline, intro, 12–15 questions, clip notes, titles, show notes, promo posts in Markdown.",
    category: "Podcast Marketing",
    subtasks: [
      "Episode planning",
      "Question development",
      "Clip identification",
      "Title creation",
      "Promotion strategy",
    ],
    prompt:
      "Plan a podcast with outline, intro, 12–15 questions, clip notes, titles, show notes, promo posts in Markdown.",
    whatYouGet: [
      "Complete episode structure and outline",
      "12-15 strategic interview questions",
      "5-7 clip notes with timestamps",
      "10 SEO-optimized title options",
      "Comprehensive show notes",
      "10+ promotional social posts",
      "Cross-platform promotion strategy",
    ],
  },
  {
    id: 20,
    title: "Webinar Marketing Kit",
    description:
      "Build a webinar kit with LP copy, email sequence, posts, thread, run-of-show, follow-up in Markdown.",
    category: "Webinar Marketing",
    subtasks: [
      "Landing page copy",
      "Email sequences",
      "Social promotion",
      "Event planning",
      "Follow-up strategy",
    ],
    prompt:
      "Build a webinar kit with LP copy, email sequence, posts, thread, run-of-show, follow-up in Markdown.",
    whatYouGet: [
      "Complete landing page copy",
      "7-email marketing sequence",
      "Social media promotion strategy",
      "Detailed run-of-show guide",
      "Comprehensive follow-up plan",
      "Twitter thread and LinkedIn strategy",
      "Performance tracking framework",
    ],
  },
  {
    id: 21,
    title: "Brand Positioning Statement",
    description:
      "Craft brand positioning with formula, elevator pitches, and tagline options in Markdown.",
    category: "Brand Strategy",
    subtasks: [
      "Positioning formula",
      "Elevator pitches",
      "Tagline creation",
      "Value proposition",
      "Differentiation",
    ],
    prompt:
      "Craft brand positioning with formula, elevator pitches, and tagline options in Markdown.",
    whatYouGet: [
      "Complete brand positioning formula",
      "5 different elevator pitch variations",
      "15 tagline options across 3 categories",
      "Brand personality definition",
      "Competitive differentiation strategy",
      "Application guidelines",
      "Testing and validation framework",
    ],
  },
  {
    id: 22,
    title: "Crisis Communication Plan",
    description:
      "Draft a crisis communication plan with decision tree, checklist, holding statements, Q&A in Markdown.",
    category: "Crisis Management",
    subtasks: [
      "Crisis assessment",
      "Decision framework",
      "Response templates",
      "Q&A preparation",
      "Recovery planning",
    ],
    prompt:
      "Draft a crisis communication plan with decision tree, checklist, holding statements, Q&A in Markdown.",
    whatYouGet: [
      "Complete crisis assessment framework",
      "Decision tree for response planning",
      "Comprehensive action checklists",
      "Ready-to-use holding statements",
      "Detailed Q&A preparation",
      "Stakeholder communication plans",
      "Recovery and reputation restoration strategy",
    ],
  },
];

export const categories = [
  "All",
  "Social Media",
  "Content Marketing",
  "Email Marketing",
  "Conversion Optimization",
  "Paid Advertising",
  "Brand Strategy",
  "SEO",
  "Video Marketing",
  "Influencer Marketing",
  "Customer Experience",
  "Product Marketing",
  "Market Research",
  "Public Relations",
  "Event Marketing",
  "Affiliate Marketing",
  "Content Strategy",
  "Community Management",
  "Podcast Marketing",
  "Webinar Marketing",
  "Crisis Management",
];
