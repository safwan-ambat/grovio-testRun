export interface BrandSummary {
  _id: string;
  organization_id: string;
  organization_name: string;
  brand_core_and_vision: {
    mission_statement: string;
    vision_statement: string;
  };
  brand_identity_and_communication: {
    tone_and_voice?: string;
    brand_personality?: string;
    avoid_phrases?: string;
    preferred_phrases?: string;
    formality_level?: string;
    emoji_usage?: string;
  };
  target_market_analysis: string;
  competitive_landscape: string;
  market_positioning: string;
  market_opportunity: string;
  strategic_keywords_seo: {
    Primary_keywords?: string;
    Content_keywords?: string;
    avoid_keywords?: string;
  };
  recommendations_insights: string;
  summary: string;
  customer_profiles: {
    id?: string;
    name: string;
    description: string;
    key_needs: string;
    preferred_content: string;
  }[];
  metadata: {
    website_url?: string;
    mission?: string;
    social_links?: {
      discord?: string;
      telegram?: string;
      x?: string;
      linkedin?: string;
    };
    documents_count?: number;
    brand_assets_count?: number;
    brand_assets_processed?: number;
    categories?: string[];
    brand_asset_types?: string[];
  };
  created_at: Date;
  updated_at: Date;
}

export interface BrandSummaryResponse {
  success: boolean;
  data?: BrandSummary;
  message?: string;
  error?: string;
}