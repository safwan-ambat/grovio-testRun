# 📊 Farcaster Analytics API Documentation

## 🌐 API Overview

**Base URL**: `http://localhost:3400`  
**Version**: 1.0.0  
**Content-Type**: `application/json`  
**Interactive Docs**: `http://localhost:3400/docs`

## 📋 Quick Start

```bash
# Health Check
curl "http://localhost:3400/health"

# Complete Dashboard Analytics
curl "http://localhost:3400/dashboard?fid=12142&days=7"

# Chart Data for Visualization
curl "http://localhost:3400/charts?fid=12142&period=daily&duration=7"
```

---

## 🔌 API Endpoints

### 1. **Main Dashboard** - `GET /main_dashboard`

**Description**: Complete main dashboard with growth snapshot, suggested actions, recent activity, and channel health using real data analysis

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `days` | integer | ❌ No | 7 | Analysis period (1-90 days) |

**Example Request**:
```bash
curl "http://localhost:3400/main_dashboard?fid=12142&days=7"
```

**Response Example**:
```json
{
  "fid": 12142,
  "timeframe": "7d",
  "data": {
    "growth_snapshot": {
      "followers": {"value": 147482, "growth": 0.0},
      "following": {"value": 2700, "growth": 0.0},
      "engagement": {"value": 446, "growth": 452.7},
      "period": "2025-09-01→2025-09-08"
    },
    "suggested_actions": [
      {
        "action": "Optimize posting times",
        "priority": "Medium",
        "description": "Best posting time: 23:00:00 (100%)"
      }
    ],
    "recent_activity": [
      {
        "type": "Recent posts and casts",
        "period": "2025-09-01→2025-09-08",
        "count": 2
      },
      {
        "type": "Community growth",
        "period": "2025-09-01→2025-09-08", 
        "growth": "+0.0%"
      },
      {
        "type": "Engagement metrics",
        "period": "2025-09-01→2025-09-08",
        "growth": "+452.7%"
      }
    ],
    "channel_health": {
      "platform": "Farcaster",
      "engagement": "0.3%",
      "sentiment": "neutral",
      "new_joiners": 7
    }
  }
}
```

**Real Data Features**:
- **Growth Snapshot**: Real follower/engagement data from MongoDB
- **Suggested Actions**: Based on actual posting pattern analysis
- **Recent Activity**: Uses real top casts and engagement data
- **Channel Health**: AI-powered sentiment analysis of actual content

---

### 2. **Health Check** - `GET /health`

**Description**: System health and database connectivity status

**Parameters**: None

**Response Example**:
```json
{
  "status": "healthy",
  "database": "connected", 
  "timestamp": "2025-09-08T09:04:40.976569",
  "version": "1.0.0"
}
```

**Response Fields**:
- `status`: System status ("healthy" | "unhealthy")
- `database`: MongoDB connection status
- `timestamp`: Current server time
- `version`: API version

---

### 3. **Dashboard Analytics** - `GET /dashboard`

**Description**: Complete dashboard analytics with user metrics, growth analysis, and top performing content

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `days` | integer | ❌ No | 7 | Analysis period (1-90 days) |

**Example Request**:
```bash
curl "http://localhost:3400/dashboard?fid=12142&days=7"
```

**Response Structure**:
```json
{
  "fid": 12142,
  "username": "base.base.eth",
  "timeframe": "7d",
  "data": {
    "basic_metrics": {
      "user_metrics": {
        "initial_followers": 147475,
        "final_followers": 147482,
        "new_follows": 7
      },
      "engagement_metrics": {
        "total_likes": 327,
        "total_recasts": 68,
        "total_replies": 51,
        "total_casts": 2,
        "total_engagement_count": 446,
        "engagement_rate": 0.1512
      }
    },
    "growth_analysis": {
      "growth_comparison": {
        "followers": {"current": 147482, "previous": 0, "growth_rate": 100.0},
        "likes": {"current": 327, "previous": 0, "growth_rate": 100.0}
      }
    },
    "top_casts": [
      {
        "hash": "0x4b346018d03337c1ea1b68ce4969feb0fb75d0dc",
        "text": "Pick your client. Own your audience...",
        "total_engagement": 444,
        "likes": 325,
        "recasts": 68,
        "replies": 51
      }
    ],
    "summary": {
      "follower_growth": 7,
      "total_engagement": 446,
      "engagement_rate": 0.1512,
      "total_posts": 2
    }
  },
  "generated_at": "2025-09-08T09:05:23.145096"
}
```

**Key Metrics**:
- **User Growth**: Follower/following changes and growth rates
- **Engagement**: Likes, recasts, replies with engagement rate calculation
- **Top Content**: Best performing casts ranked by total engagement
- **Growth Comparison**: Period-over-period growth analysis

---

### 4. **Chart Data** - `GET /charts`

**Description**: Time-series data for analytics visualization and charting

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `period` | string | ❌ No | daily | Chart period ("daily", "weekly", "monthly") |
| `duration` | integer | ❌ No | 7 | Number of periods (1-30) |

**Example Request**:
```bash
curl "http://localhost:3400/charts?fid=12142&period=daily&duration=7"
```

**Response Example**:
```json
{
  "fid": 12142,
  "timeframe": "daily_7",
  "data": {
    "period": "daily",
    "duration": 7,
    "data": [
      {
        "period_label": "2025-09-08",
        "likes": 0,
        "recasts": 0,
        "replies": 0,
        "posts": 0,
        "new_follows": 0,
        "engagement": 0
      },
      {
        "period_label": "2025-09-02", 
        "likes": 325,
        "recasts": 68,
        "replies": 51,
        "posts": 1,
        "new_follows": 0,
        "engagement": 444
      }
    ]
  }
}
```

**Chart Data Fields**:
- `period_label`: Date/period identifier
- `likes/recasts/replies`: Engagement metrics for period
- `posts`: Number of casts published
- `new_follows`: New followers gained
- `engagement`: Total engagement count

---

### 5. **Performance Analysis** - `GET /performance`

**Description**: Advanced behavior analysis with growth metrics and optional AI insights

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `days` | integer | ❌ No | 7 | Analysis period (1-90 days) |
| `include_ai` | boolean | ❌ No | true | Include AI performance analysis |

**Example Request**:
```bash
curl "http://localhost:3400/performance?fid=12142&days=7&include_ai=false"
```

**Response Example**:
```json
{
  "fid": 12142,
  "timeframe": "7d",
  "data": {
    "behavior_matrix": {
      "current_period": {
        "posts": 2,
        "likes": 327,
        "recasts": 68,
        "replies": 51,
        "total_engagement": 446,
        "followers": 147482
      },
      "previous_period": {
        "posts": 0,
        "likes": 0,
        "total_engagement": 0,
        "followers": 147475
      },
      "growth_rates": {
        "posts": 100.0,
        "likes": 100.0,
        "total_engagement": 100.0,
        "followers": 0.0
      },
      "behavior_matrix": {
        "posting_frequency": 0.29,
        "engagement_rate": 0.3024,
        "interaction_ratio": 25.5,
        "virality_score": 197.5,
        "posting_pattern": "consistent"
      }
    }
  }
}
```

**Behavior Matrix Metrics**:
- `posting_frequency`: Posts per day
- `engagement_rate`: Engagement rate percentage
- `interaction_ratio`: Replies per post ratio
- `virality_score`: Average likes + recasts per post
- `posting_pattern`: Activity pattern classification

---

### 6. **Sentiment Analysis** - `GET /sentiment`

**Description**: Content sentiment analysis with optional AI content suggestions

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `days` | integer | ❌ No | 7 | Analysis period (1-90 days) |
| `include_suggestions` | boolean | ❌ No | true | Include AI content suggestions |

**Example Request**:
```bash
curl "http://localhost:3400/sentiment?fid=12142&days=7&include_suggestions=false"
```

**Response Example**:
```json
{
  "fid": 12142,
  "timeframe": "7d",
  "data": {
    "sentiment_analysis": {
      "fid": 12142,
      "sentiment": "neutral",
      "confidence": 0,
      "texts_analyzed": 1
    }
  }
}
```

**Sentiment Fields**:
- `sentiment`: Overall sentiment ("positive", "neutral", "negative")
- `confidence`: AI confidence score (0-1)
- `texts_analyzed`: Number of posts analyzed

---

### 7. **Posting Patterns** - `GET /posting`

**Description**: Optimal posting times, days, and engagement patterns analysis

**Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `fid` | integer | ✅ Yes | - | Farcaster user ID |
| `days` | integer | ❌ No | 7 | Analysis period (1-90 days) |

**Example Request**:
```bash
curl "http://localhost:3400/posting?fid=12142&days=7"
```

**Response Example**:
```json
{
  "fid": 12142,
  "timeframe": "7d", 
  "data": {
    "best_hours_to_post": {
      "based_on": "7d",
      "hours": [
        {
          "hour": "18:00:00",
          "post_count": 1,
          "engagement_score": 0.0
        },
        {
          "hour": "23:00:00", 
          "post_count": 1,
          "engagement_score": 100.0
        }
      ],
      "peak_time": "23:00:00 (100%)"
    },
    "best_days_to_post": {
      "days": [
        {
          "day": "Tue",
          "post_count": 1,
          "percentage": 100.0
        }
      ],
      "best_day": "Tue (100%)"
    },
    "engagement_metrics": {
      "avg_replies_per_post": 25.5,
      "total_posts": 2,
      "total_replies": 51
    },
    "top_hashtag_performance": {
      "hashtags": "No hashtags found",
      "total_unique_hashtags": 0
    }
  }
}
```

**Posting Pattern Insights**:
- `best_hours_to_post`: Optimal posting hours with engagement scores
- `best_days_to_post`: Best days of week with performance percentages
- `peak_time`: Highest performing time slot
- `hashtag_performance`: Top hashtags and usage statistics

---

## 🚨 Error Handling

### Standard Error Response:
```json
{
  "detail": "No data found for FID 12142"
}
```

### Common HTTP Status Codes:
- **200**: Success
- **404**: FID not found or no data available
- **422**: Invalid parameters (validation error)
- **500**: Internal server error

### Parameter Validation:
- `fid`: Must be a positive integer
- `days`: Must be between 1-90
- `period`: Must be "daily", "weekly", or "monthly"
- `duration`: Must be between 1-30

---

## 📈 Response Schema

### Standard Response Wrapper:
```typescript
interface AnalyticsResponse {
  fid: number;
  username?: string;
  timeframe: string;
  data: any;
  generated_at: string;
}
```

---

## 🔧 Integration Examples

### JavaScript/Frontend Integration:
```javascript
// Fetch dashboard data
const response = await fetch('http://localhost:3400/dashboard?fid=12142&days=7');
const data = await response.json();

// Extract key metrics
const {
  follower_growth,
  total_engagement,
  engagement_rate,
  total_posts
} = data.data.summary;

// Chart data for visualization
const chartResponse = await fetch('http://localhost:3400/charts?fid=12142&period=daily&duration=7');
const chartData = await chartResponse.json();
const timeSeriesData = chartData.data.data;
```

### Python Integration:
```python
import requests

# Get complete dashboard analytics
response = requests.get('http://localhost:3400/dashboard', 
                       params={'fid': 12142, 'days': 7})
dashboard_data = response.json()

# Extract performance metrics  
performance = requests.get('http://localhost:3400/performance',
                          params={'fid': 12142, 'days': 7, 'include_ai': True})
behavior_data = performance.json()
```

### cURL Examples:
```bash
# Main dashboard with all sections
curl -s "http://localhost:3400/main_dashboard?fid=12142&days=7" | jq '.data'

# Complete analytics suite
curl -s "http://localhost:3400/dashboard?fid=12142&days=7" | jq '.data.summary'

# Weekly chart data
curl -s "http://localhost:3400/charts?fid=12142&period=weekly&duration=4" | jq '.data.data'

# Performance with AI analysis
curl -s "http://localhost:3400/performance?fid=12142&days=30&include_ai=true" | jq '.data.behavior_matrix.behavior_matrix'
```

---

## 🏗️ Development Notes

### Database Collections Used:
- `cast_details`: Post content and engagement metrics
- `user_logs`: User profile changes and follower history

### MongoDB Aggregation:
- All endpoints use optimized MongoDB aggregation pipelines
- Single database queries for maximum performance
- Real-time calculations without pre-computed data

### AI Features:
- Powered by OpenAI GPT-4o-mini
- Optional AI analysis to reduce API costs
- Graceful fallback when AI is unavailable

---

## 📚 Additional Resources

- **Interactive API Docs**: `http://localhost:3400/docs`
- **OpenAPI Schema**: `http://localhost:3400/openapi.json`
- **Health Check**: `http://localhost:3400/health`
- **Root Info**: `http://localhost:3400/`

---

## 🎯 Production Ready

This API is optimized for production use with:
- ✅ Input validation and error handling
- ✅ Efficient database queries
- ✅ CORS support for frontend integration
- ✅ Docker containerization
- ✅ Health monitoring
- ✅ Comprehensive logging