import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";

// Function to call Twitter trends endpoint
async function callTrendsEndpoint(
  identifier: string,
  period: string,
  metric: string
): Promise<{ data: any; error?: string; timing: number }> {
  const startTime = Date.now();
  const baseUrl = "https://dashboard.grovio.ai/twitter_dashboard";
  const fullUrl = `${baseUrl}/user/${identifier}/trends?period=${period}&metric=${metric}`;

  try {
    console.log(`Twitter Trends - Calling ${fullUrl}`);

    const response = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "X-API-Key": "twitter-analytics-secure-key-2025",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${fullUrl} error:`, errorText);
      return {
        data: null,
        error: `HTTP ${response.status}: ${errorText}`,
        timing,
      };
    }

    const data = await response.json();
    console.log(`Twitter Trends - ${fullUrl} completed in ${timing}s`);
    console.log("🔍 Raw API Response:", JSON.stringify(data, null, 2));

    return {
      data,
      timing,
    };
  } catch (error) {
    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    console.error(`${fullUrl} fetch error:`, error);
    return {
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
      timing,
    };
  }
}

// Transform trends data for chart display
function transformTrendsData(trendsData: any, metric: string, period: string) {
  console.log(
    "🔍 Raw trends data received:",
    JSON.stringify(trendsData, null, 2)
  );

  if (!trendsData) {
    return {
      chartData: [],
      trendsInfo: {
        metric,
        period,
        total: 0,
        status: "No data",
      },
    };
  }

  // Handle the correct API response structure based on your documentation
  let dataArray: any[] = [];
  let totalValue = 0;

  // The correct structure is: trendsData.data.trend_data (array)
  if (trendsData.data && Array.isArray(trendsData.data.trend_data)) {
    dataArray = trendsData.data.trend_data;
    totalValue = trendsData.data.summary?.total_value || 0;
    console.log(
      `✅ Found trend_data array with ${dataArray.length} points, total: ${totalValue}`
    );
  } else if (trendsData.trend_data && Array.isArray(trendsData.trend_data)) {
    // Alternative structure
    dataArray = trendsData.trend_data;
    totalValue = trendsData.summary?.total_value || 0;
  } else {
    console.log("❌ Could not find trend_data array in response");
    console.log("Available keys:", Object.keys(trendsData));
    if (trendsData.data) {
      console.log("Data keys:", Object.keys(trendsData.data));
    }
    return {
      chartData: [],
      trendsInfo: {
        metric,
        period,
        total: 0,
        status: "Invalid data structure",
      },
    };
  }

  console.log(
    `📊 Found ${dataArray.length} data points for ${metric} (${period})`
  );

  // Transform API data to chart format using correct structure
  const chartData = dataArray.map((item: any) => {
    const chartPoint: any = {
      date: item.label || item.date || `${item.month} ${item.day}` || "Unknown",
    };

    // Map metric names to chart keys
    const metricKeyMap: { [key: string]: string } = {
      impressions: "impressions",
      bookmarks: "bookmarks",
      engagements: "engagements",
      likes: "likes",
      new_follows: "newFollows",
      posts: "posts",
      profile_visits: "profileVisits",
      replies: "replies",
      reposts: "reposts",
      shares: "shares",
    };

    const chartKey = metricKeyMap[metric] || metric;
    chartPoint[chartKey] = item.value || 0;

    // Add other metrics as zeros for chart compatibility
    Object.values(metricKeyMap).forEach((key) => {
      if (key !== chartKey) {
        chartPoint[key] = 0;
      }
    });

    return chartPoint;
  });

  // Use the total from summary if available, otherwise calculate from data
  const total =
    totalValue ||
    dataArray.reduce((sum: number, item: any) => sum + (item.value || 0), 0);

  console.log(`✅ Final transformation complete:`, {
    chartDataLength: chartData.length,
    total: total,
    metric: metric,
    period: period,
    sampleChartPoint: chartData[0],
  });

  return {
    chartData,
    trendsInfo: {
      metric,
      period,
      total,
      status: "Working",
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { identifier, period, metric } = body;

    if (!identifier || !period || !metric) {
      return NextResponse.json(
        { error: "identifier, period, and metric are required" },
        { status: 400 }
      );
    }

    console.log(
      `Twitter Trends API - Getting ${metric} trends for ${period} period`
    );

    const startTime = Date.now();
    const result = await callTrendsEndpoint(identifier, period, metric);
    const endTime = Date.now();
    const totalTime = (endTime - startTime) / 1000;

    console.log("🔍 Trends API Result:", {
      hasData: !!result.data,
      hasError: !!result.error,
      timing: result.timing,
      dataKeys: result.data ? Object.keys(result.data) : [],
    });

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          identifier,
          period,
          metric,
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }

    const transformedData = transformTrendsData(result.data, metric, period);

    const responseData = {
      success: true,
      data: transformedData,
      raw_data: result.data,
      identifier,
      period,
      metric,
      timestamp: new Date().toISOString(),
      execution_time: totalTime,
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Twitter Trends API Error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
