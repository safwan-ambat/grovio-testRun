import {
  executionPrompts as growthPrompts,
  type ExecutionPrompt as GrowthPrompt,
} from "../executionPrompts/sampleData";
import { insightsData } from "./insightsData";

export interface InsightWithGrowthPrompt {
  id: string;
  title: string;
  summary: string;
  confidence: number;
  priority: "urgent" | "strategic";
  type:
    | "engagement"
    | "sentiment"
    | "content"
    | "retention"
    | "predictive"
    | "competitive"
    | "conversion";
  platform: string;
  metric: string;
  trend: "up" | "down";
  sparklineData: number[];
  impact: string;
  timeframe: string;
  affectedUsers: number;
  predictedOutcome: string;
  urgencyScore: number;
  category: string;
  tags: string[];
  recommendedActions: string[];
  dataBreakdown: Record<string, number>;
  reasoning: string;
  growthPromptId?: number;
  growthPromptTitle?: string;
  growthPromptDescription?: string;
  growthPrompt?: GrowthPrompt;
}

export class GrowthMappingService {
  /**
   * Get growth prompt by ID
   */
  static getGrowthPromptById(id: number): GrowthPrompt | undefined {
    return growthPrompts.find((prompt) => prompt.id === id);
  }

  /**
   * Get insights with their mapped growth prompts
   */
  static getInsightsWithGrowthPrompts(): InsightWithGrowthPrompt[] {
    return insightsData.map((insight) => ({
      ...insight,
      growthPrompt: insight.growthPromptId
        ? this.getGrowthPromptById(insight.growthPromptId)
        : undefined,
    }));
  }

  /**
   * Get insights that have growth prompts mapped
   */
  static getInsightsWithMappedPrompts(): InsightWithGrowthPrompt[] {
    return this.getInsightsWithGrowthPrompts().filter(
      (insight) => insight.growthPrompt
    );
  }

  /**
   * Get growth prompts by category
   */
  static getGrowthPromptsByCategory(category: string): GrowthPrompt[] {
    if (category === "All") return growthPrompts;
    return growthPrompts.filter((prompt) => prompt.category === category);
  }

  /**
   * Get recommended growth prompts based on insight type
   */
  static getRecommendedPromptsForInsightType(type: string): GrowthPrompt[] {
    const typeToPromptMapping: Record<string, number[]> = {
      engagement: [1, 17, 16], // Social Media Campaign, Community Engagement, Content Repurposing
      content: [2, 8, 16], // SEO Blog Article, Video Script, Content Repurposing
      retention: [3, 10, 18], // Email Newsletter, Customer Onboarding, Survey & Feedback
      conversion: [4, 5, 20], // Landing Page Optimizer, Ad Creative, Webinar Marketing
      sentiment: [22, 17, 6], // Crisis Communication, Community Engagement, Brand Voice
      competitive: [12, 21, 11], // Competitor Analysis, Brand Positioning, Product Launch
      predictive: [3, 18, 14], // Email Newsletter, Survey & Feedback, Event Marketing
    };

    const promptIds = typeToPromptMapping[type] || [];
    return promptIds
      .map((id) => this.getGrowthPromptById(id))
      .filter((prompt): prompt is GrowthPrompt => prompt !== undefined);
  }

  /**
   * Get growth prompts by platform
   */
  static getGrowthPromptsByPlatform(platform: string): GrowthPrompt[] {
    return growthPrompts.filter(
      (prompt) =>
        prompt.platforms.includes(platform) ||
        prompt.platforms.includes("All Platforms")
    );
  }

  /**
   * Search growth prompts by tags
   */
  static searchGrowthPromptsByTags(tags: string[]): GrowthPrompt[] {
    return growthPrompts.filter((prompt) =>
      tags.some((tag) => prompt.tags.includes(tag))
    );
  }

  /**
   * Get growth prompt suggestions for an insight
   */
  static getGrowthPromptSuggestions(
    insight: InsightWithGrowthPrompt
  ): GrowthPrompt[] {
    // Primary: Use mapped prompt if available
    if (insight.growthPrompt) {
      return [insight.growthPrompt];
    }

    // Secondary: Get prompts by insight type
    const typePrompts = this.getRecommendedPromptsForInsightType(insight.type);

    // Tertiary: Get prompts by platform
    const platformPrompts = this.getGrowthPromptsByPlatform(insight.platform);

    // Quaternary: Get prompts by tags
    const tagPrompts = this.searchGrowthPromptsByTags(insight.tags);

    // Combine and deduplicate
    const allSuggestions = [...typePrompts, ...platformPrompts, ...tagPrompts];
    const uniqueSuggestions = allSuggestions.filter(
      (prompt, index, array) =>
        array.findIndex((p) => p.id === prompt.id) === index
    );

    // Return top 3 suggestions
    return uniqueSuggestions.slice(0, 3);
  }

  /**
   * Get growth statistics
   */
  static getGrowthStatistics() {
    const insights = this.getInsightsWithGrowthPrompts();
    const mappedInsights = insights.filter((insight) => insight.growthPrompt);

    return {
      totalInsights: insights.length,
      mappedInsights: mappedInsights.length,
      mappingPercentage: Math.round(
        (mappedInsights.length / insights.length) * 100
      ),
      totalGrowthPrompts: growthPrompts.length,
      categoriesCount: [...new Set(growthPrompts.map((p) => p.category))]
        .length,
      urgentInsightsWithPrompts: mappedInsights.filter(
        (i) => i.priority === "urgent"
      ).length,
      strategicInsightsWithPrompts: mappedInsights.filter(
        (i) => i.priority === "strategic"
      ).length,
    };
  }
}

export default GrowthMappingService;
