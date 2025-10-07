export const insightsData = [
  {
    id: "1",
    title: "Discord engagement dropped 25% this week",
    summary:
      "Active member participation has declined significantly, with voice channel usage down 40%.",
    confidence: 92,
    priority: "urgent" as const,
    type: "engagement" as const,
    platform: "discord",
    metric: "-25%",
    trend: "down" as const,
    sparklineData: [85, 82, 78, 75, 72, 68, 64],
    impact: "High",
    timeframe: "This week",
    affectedUsers: 2847,
    predictedOutcome:
      "Potential 15% churn increase if not addressed within 7 days",
    urgencyScore: 95,
    category: "Community Health",
    tags: ["voice-channels", "engagement", "retention"],
    recommendedActions: [
      "Host emergency community AMA session",
      "Launch targeted re-engagement campaign",
      "Implement voice channel incentives",
    ],
    dataBreakdown: {
      voiceChannelUsage: -40,
      textMessages: -18,
      newJoiners: -32,
      dailyActiveUsers: -25,
    },
    reasoning:
      "Decline correlates with recent platform update and competitor product launch. Voice channel drop suggests technical issues or user preference shift.",
    growthPromptId: 17, // Community Engagement Playbook
    growthPromptTitle: "Community Engagement Playbook",
    growthPromptDescription:
      "Build a 14-day community engagement sprint with daily prompts, events, gamification, rules",
  },
  {
    id: "2",
    title: "Telegram peak activity shifted to 2-4 PM",
    summary:
      "User activity patterns have changed, with 60% more engagement during afternoon hours.",
    confidence: 87,
    priority: "strategic" as const,
    type: "engagement" as const,
    platform: "telegram",
    metric: "+60%",
    trend: "up" as const,
    sparklineData: [45, 52, 68, 75, 82, 78, 71],
    impact: "Medium",
    timeframe: "Last 2 weeks",
    affectedUsers: 1923,
    predictedOutcome: "30% engagement boost if content schedule is optimized",
    urgencyScore: 65,
    category: "Content Strategy",
    tags: ["scheduling", "optimization", "engagement"],
    recommendedActions: [
      "Adjust posting schedule to 2-4 PM window",
      "Increase content frequency during peak hours",
      "Test live sessions during new peak time",
    ],
    dataBreakdown: {
      afternoonEngagement: +60,
      morningEngagement: -25,
      eveningEngagement: -10,
      weekendActivity: +15,
    },
    reasoning:
      "Shift aligns with global timezone changes in user base and increased mobile usage during lunch hours.",
    growthPromptId: 1, // Social Media Campaign Generator
    growthPromptTitle: "Social Media Campaign Generator",
    growthPromptDescription:
      "Create a 30-day Web3 social campaign plan with daily calendar, creative directions, engagement plays",
  },
  {
    id: "3",
    title: "X engagement up 35% — double post frequency",
    summary:
      "Twitter engagement rates are at an all-time high with viral content performing exceptionally well.",
    confidence: 94,
    priority: "strategic" as const,
    type: "content" as const,
    platform: "twitter",
    metric: "+35%",
    trend: "up" as const,
    sparklineData: [65, 68, 72, 78, 85, 89, 94],
    impact: "High",
    timeframe: "Last week",
    affectedUsers: 3456,
    predictedOutcome:
      "Potential 50% reach increase with doubled posting frequency",
    urgencyScore: 75,
    category: "Growth Opportunity",
    tags: ["viral-content", "frequency", "reach"],
    recommendedActions: [
      "Double daily posting frequency",
      "Focus on viral content formats",
      "Increase video content production",
    ],
    dataBreakdown: {
      retweets: +45,
      likes: +38,
      comments: +42,
      impressions: +35,
    },
    reasoning:
      "Algorithm changes favor consistent posting. Current content resonates well with trending topics and user interests.",
    growthPromptId: 1, // Social Media Campaign Generator
    growthPromptTitle: "Social Media Campaign Generator",
    growthPromptDescription:
      "Create a 30-day Web3 social campaign plan with daily calendar, creative directions, engagement plays",
  },
  {
    id: "4",
    title: "Negative sentiment spike in Discord — immediate AMA needed",
    summary:
      "Community sentiment has turned negative following recent policy changes.",
    confidence: 89,
    priority: "urgent" as const,
    type: "sentiment" as const,
    platform: "discord",
    metric: "-32%",
    trend: "down" as const,
    sparklineData: [78, 75, 68, 62, 55, 48, 42],
    impact: "Critical",
    timeframe: "Last 3 days",
    affectedUsers: 1234,
    predictedOutcome: "Risk of 20% member churn without immediate intervention",
    urgencyScore: 98,
    category: "Crisis Management",
    tags: ["sentiment", "policy", "communication"],
    recommendedActions: [
      "Schedule emergency AMA within 24 hours",
      "Address policy concerns directly",
      "Implement community feedback loop",
    ],
    dataBreakdown: {
      negativeKeywords: +180,
      positiveKeywords: -45,
      neutralSentiment: -15,
      complaintsVolume: +220,
    },
    reasoning:
      "Sentiment decline triggered by policy announcement. Keywords analysis shows concerns about transparency and communication.",
    growthPromptId: 22, // Crisis Communication Plan
    growthPromptTitle: "Crisis Communication Plan",
    growthPromptDescription:
      "Draft a crisis communication plan with decision tree, checklist, holding statements, Q&A",
  },
  {
    id: "5",
    title: "AMA recap thread 5x higher engagement",
    summary:
      "Community Q&A content significantly outperforms regular posts and should be expanded.",
    confidence: 96,
    priority: "strategic" as const,
    type: "content" as const,
    platform: "discord",
    metric: "+500%",
    trend: "up" as const,
    sparklineData: [20, 25, 30, 45, 78, 95, 100],
    impact: "Medium",
    timeframe: "Yesterday",
    affectedUsers: 789,
    predictedOutcome: "40% engagement boost with weekly AMA format",
    urgencyScore: 55,
    category: "Content Strategy",
    tags: ["ama", "engagement", "format"],
    recommendedActions: [
      "Convert to evergreen guide format",
      "Schedule weekly AMA sessions",
      "Create searchable Q&A database",
    ],
    dataBreakdown: {
      readTime: +340,
      shares: +520,
      bookmarks: +480,
      comments: +600,
    },
    reasoning:
      "High engagement indicates strong demand for transparent communication and educational content.",
    growthPromptId: 16, // Content Repurposing Plan
    growthPromptTitle: "Content Repurposing Plan",
    growthPromptDescription:
      "Repurpose one asset into thread, LI posts, tweets, carousel, video, email with calendar",
  },
  {
    id: "6",
    title: "7-day retention dropped to 55%",
    summary:
      "New user retention has fallen below target threshold, indicating onboarding issues.",
    confidence: 91,
    priority: "urgent" as const,
    type: "retention" as const,
    platform: "all",
    metric: "-15%",
    trend: "down" as const,
    sparklineData: [70, 68, 65, 62, 58, 55, 55],
    impact: "High",
    timeframe: "Last 2 weeks",
    affectedUsers: 456,
    predictedOutcome: "30% reduction in long-term user base if trend continues",
    urgencyScore: 88,
    category: "User Experience",
    tags: ["retention", "onboarding", "ux"],
    recommendedActions: [
      "Simplify onboarding process",
      "Add interactive welcome sequence",
      "Implement early engagement triggers",
    ],
    dataBreakdown: {
      dayOneRetention: 85,
      dayThreeRetention: 72,
      daySevenRetention: 55,
      completionRate: 68,
    },
    reasoning:
      "Drop correlates with recent onboarding changes. Users are dropping off at verification step.",
    growthPromptId: 10, // Customer Onboarding Flow
    growthPromptTitle: "Customer Onboarding Flow",
    growthPromptDescription:
      "Build a 5-step onboarding flow with emails, Discord welcome, rescue email, checklist",
  },
  {
    id: "7",
    title: "Predicted churn spike next week",
    summary:
      "AI models predict 25% increase in user churn based on engagement patterns.",
    confidence: 78,
    priority: "strategic" as const,
    type: "predictive" as const,
    platform: "all",
    metric: "+25%",
    trend: "down" as const,
    sparklineData: [15, 18, 22, 28, 35, 42, 48],
    impact: "High",
    timeframe: "Next 7 days",
    affectedUsers: 234,
    predictedOutcome: "Proactive intervention could reduce churn by 60%",
    urgencyScore: 72,
    category: "Predictive Analytics",
    tags: ["churn", "prediction", "intervention"],
    recommendedActions: [
      "Launch surprise community event",
      "Send personalized retention messages",
      "Offer exclusive content access",
    ],
    dataBreakdown: {
      riskScore: 78,
      engagementDecline: -35,
      inactivityDays: 5.2,
      lastInteraction: 72,
    },
    reasoning:
      "Predictive model identifies users showing early churn signals based on historical patterns.",
    growthPromptId: 3, // Email Newsletter Creator
    growthPromptTitle: "Email Newsletter Creator",
    growthPromptDescription:
      "Draft a Web3 email newsletter with subject lines, hero block, 3–5 sections, CTAs, PS",
  },
  {
    id: "8",
    title: "Competitor sentiment dropped 25%",
    summary:
      "Major competitor experiencing negative sentiment — opportunity for user acquisition.",
    confidence: 85,
    priority: "strategic" as const,
    type: "competitive" as const,
    platform: "all",
    metric: "-25%",
    trend: "down" as const,
    sparklineData: [80, 75, 68, 62, 58, 55, 52],
    impact: "Medium",
    timeframe: "Last week",
    affectedUsers: 0,
    predictedOutcome:
      "Potential 15% user acquisition increase with targeted campaign",
    urgencyScore: 60,
    category: "Market Intelligence",
    tags: ["competitor", "acquisition", "opportunity"],
    recommendedActions: [
      "Launch competitive acquisition campaign",
      "Highlight unique value propositions",
      "Offer migration incentives",
    ],
    dataBreakdown: {
      competitorMentions: +45,
      negativeSentiment: +25,
      userComplaints: +180,
      migrationQueries: +67,
    },
    reasoning:
      "Competitor facing product issues and community backlash. Window of opportunity for strategic positioning.",
    growthPromptId: 12, // Competitor Analysis Report
    growthPromptTitle: "Competitor Analysis Report",
    growthPromptDescription:
      "Write competitor analysis with comparison table, SWOT, cadence insights, counter-moves",
  },
  {
    id: "9",
    title:
      "Content performance shows 300% higher engagement on educational posts",
    summary:
      "Educational content significantly outperforms promotional content across all platforms.",
    confidence: 89,
    priority: "strategic" as const,
    type: "content" as const,
    platform: "all",
    metric: "+300%",
    trend: "up" as const,
    sparklineData: [25, 32, 45, 67, 89, 95, 100],
    impact: "High",
    timeframe: "Last month",
    affectedUsers: 4521,
    predictedOutcome:
      "Shifting content strategy could increase overall engagement by 150%",
    urgencyScore: 70,
    category: "Content Strategy",
    tags: ["educational", "content-strategy", "engagement"],
    recommendedActions: [
      "Increase educational content ratio to 70%",
      "Create comprehensive tutorial series",
      "Develop thought leadership content",
    ],
    dataBreakdown: {
      educationalPosts: +300,
      promotionalPosts: -15,
      entertainmentPosts: +45,
      newsPosts: +80,
    },
    reasoning:
      "Educational content addresses user pain points and provides immediate value, leading to higher engagement and sharing rates.",
    growthPromptId: 2, // SEO Blog Article Writer
    growthPromptTitle: "SEO Blog Article Writer",
    growthPromptDescription:
      "Write a fully SEO-optimized Web3 article with title, meta, H1/H2/H3, links, TL;DR",
  },
  {
    id: "10",
    title: "Email open rates dropped 40% - subject lines need optimization",
    summary:
      "Recent email campaigns show declining performance with poor subject line engagement.",
    confidence: 94,
    priority: "urgent" as const,
    type: "retention" as const,
    platform: "email",
    metric: "-40%",
    trend: "down" as const,
    sparklineData: [78, 72, 65, 58, 52, 45, 47],
    impact: "High",
    timeframe: "Last 3 weeks",
    affectedUsers: 8934,
    predictedOutcome:
      "Optimized subject lines could recover 25% of lost engagement",
    urgencyScore: 85,
    category: "Email Marketing",
    tags: ["email", "subject-lines", "optimization"],
    recommendedActions: [
      "A/B test new subject line formats",
      "Implement personalization tokens",
      "Create urgency-based subject lines",
    ],
    dataBreakdown: {
      openRate: -40,
      clickRate: -25,
      unsubscribeRate: +15,
      deliverabilityRate: -5,
    },
    reasoning:
      "Subject line fatigue and lack of personalization contributing to declining email performance.",
    growthPromptId: 3, // Email Newsletter Creator
    growthPromptTitle: "Email Newsletter Creator",
    growthPromptDescription:
      "Draft a Web3 email newsletter with subject lines, hero block, 3–5 sections, CTAs, PS",
  },
  {
    id: "11",
    title:
      "Landing page conversion rate at 1.2% - significantly below industry average",
    summary:
      "Current landing page performance is 60% below Web3 industry standard of 3%.",
    confidence: 96,
    priority: "urgent" as const,
    type: "conversion" as const,
    platform: "website",
    metric: "-60%",
    trend: "down" as const,
    sparklineData: [3.2, 2.8, 2.4, 2.0, 1.6, 1.4, 1.2],
    impact: "Critical",
    timeframe: "Last 6 weeks",
    affectedUsers: 12450,
    predictedOutcome:
      "Optimization could increase conversions by 150% within 30 days",
    urgencyScore: 92,
    category: "Conversion Optimization",
    tags: ["landing-page", "conversion", "optimization"],
    recommendedActions: [
      "Redesign hero section with clearer value prop",
      "Add social proof and testimonials",
      "Optimize call-to-action buttons",
    ],
    dataBreakdown: {
      conversionRate: -60,
      bounceRate: +35,
      timeOnPage: -45,
      ctaClicks: -50,
    },
    reasoning:
      "Landing page lacks clear value proposition and trust signals, causing visitors to leave without converting.",
    growthPromptId: 4, // Landing Page Copy Optimizer
    growthPromptTitle: "Landing Page Copy Optimizer",
    growthPromptDescription:
      "Rewrite landing page copy for conversions with hero, proof strip, value props, FAQs, CTAs",
  },
  {
    id: "12",
    title: "Brand voice inconsistency across platforms detected",
    summary:
      "Analysis shows 45% variation in brand voice and messaging across different platforms.",
    confidence: 87,
    priority: "strategic" as const,
    type: "content" as const,
    platform: "all",
    metric: "-45%",
    trend: "down" as const,
    sparklineData: [85, 82, 78, 72, 68, 62, 55],
    impact: "Medium",
    timeframe: "Ongoing",
    affectedUsers: 15000,
    predictedOutcome:
      "Consistent brand voice could improve brand recognition by 80%",
    urgencyScore: 65,
    category: "Brand Strategy",
    tags: ["brand-voice", "consistency", "messaging"],
    recommendedActions: [
      "Develop comprehensive brand voice guide",
      "Train content creators on voice standards",
      "Implement content review process",
    ],
    dataBreakdown: {
      voiceConsistency: -45,
      brandRecognition: -30,
      messageClarity: -25,
      audienceConnection: -20,
    },
    reasoning:
      "Inconsistent brand voice confuses audience and weakens brand identity across touchpoints.",
    growthPromptId: 6, // Brand Voice Style Guide
    growthPromptTitle: "Brand Voice Style Guide",
    growthPromptDescription:
      "Build a Web3 brand voice guide with voice pillars, examples, emoji/hashtag rules, glossary",
  },
  {
    id: "13",
    title:
      "Organic search traffic potential: 400% increase opportunity identified",
    summary:
      "SEO audit reveals massive untapped keyword opportunities in Web3 space.",
    confidence: 91,
    priority: "strategic" as const,
    type: "content" as const,
    platform: "website",
    metric: "+400%",
    trend: "up" as const,
    sparklineData: [20, 25, 35, 50, 70, 85, 100],
    impact: "High",
    timeframe: "Next 6 months",
    affectedUsers: 25000,
    predictedOutcome:
      "Strategic SEO implementation could quadruple organic traffic",
    urgencyScore: 75,
    category: "SEO Opportunity",
    tags: ["seo", "keywords", "organic-traffic"],
    recommendedActions: [
      "Conduct comprehensive keyword research",
      "Create content pillar strategy",
      "Optimize existing pages for target keywords",
    ],
    dataBreakdown: {
      keywordOpportunities: +400,
      competitorGap: +250,
      contentGaps: +180,
      technicalSEO: +90,
    },
    reasoning:
      "Web3 keyword landscape shows low competition for high-value terms with significant search volume.",
    growthPromptId: 7, // Keyword Research Report
    growthPromptTitle: "Keyword Research Report",
    growthPromptDescription:
      "Create an SEO keyword plan with clusters, long-tails, linking map in Markdown tables",
  },
];
