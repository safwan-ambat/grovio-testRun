# Farcaster Caching Implementation

## Overview
This document outlines the complete implementation of Redis caching for the Farcaster analytics platform, following the same patterns used by Discord and Telegram platforms.

## Issues Fixed

### 1. Missing Platform Enum
**Problem**: `Platform.FARCASTER` was not defined in `CacheKeyConfig.ts`
**Solution**: Added `FARCASTER = "farcaster"` to the Platform enum

### 2. Missing Platform Configuration
**Problem**: No `PlatformCacheConfig` entry for Farcaster
**Solution**: Added comprehensive Farcaster configuration:
```typescript
[Platform.FARCASTER]: {
  defaultTTL: CacheTTL.STANDARD,
  endpoints: [
    AnalyticsEndpoint.FOUNDATION,
    AnalyticsEndpoint.COMMUNITY,
    AnalyticsEndpoint.CONTENT,
    AnalyticsEndpoint.SENTIMENT,
  ],
  supportedDateRanges: Object.values(DateRange),
}
```

### 3. Incorrect Cache Options
**Problem**: Farcaster API used string `"farcaster"` instead of `Platform.FARCASTER` enum
**Solution**: Updated to use proper Platform enum and date range determination

### 4. Incomplete Background Caching
**Problem**: `silentFetchFarcaster` was just a placeholder
**Solution**: Implemented actual API calls with proper error handling

### 5. Missing Background Cache Logic
**Problem**: No Farcaster-specific logic in `useBackgroundCache.tsx`
**Solution**: Added Farcaster background caching logic following Telegram pattern

## Files Modified

### 1. `lib/services/CacheKeyConfig.ts`
- ✅ Added `Platform.FARCASTER` enum
- ✅ Added `PlatformCacheConfig` for Farcaster
- ✅ Configured supported endpoints and date ranges

### 2. `app/api/analytics/farcaster/route.ts`
- ✅ Added proper imports for Platform, DateRange, getOptimalTTL
- ✅ Added `determineDateRange` function
- ✅ Updated request body parsing to include timeframe parameters
- ✅ Fixed cache options to use `Platform.FARCASTER` enum
- ✅ Added proper cache logging and error handling
- ✅ Updated response to include cache metadata

### 3. `app/(auth)/analytics/page.tsx`
- ✅ Implemented actual API calls in `silentFetchFarcaster`
- ✅ Added proper request body construction
- ✅ Added error handling and logging

### 4. `hooks/useBackgroundCache.tsx`
- ✅ Added Farcaster background caching logic
- ✅ Follows same pattern as Telegram caching
- ✅ Supports both default (7d) and custom date ranges

## Cache Key Structure

The cache keys now follow the standard pattern:
```
analytics:farcaster:{dateRange}:{orgId}:{serverId}
```

Examples:
- `analytics:farcaster:7d:org123:fid12142`
- `analytics:farcaster:30d:org123:fid12142`
- `analytics:farcaster:90d:org123:fid12142`

## Testing

### Manual Testing

1. **First Request** (Cache Miss):
   ```bash
   curl -X POST http://localhost:3000/api/analytics/farcaster \
     -H "Content-Type: application/json" \
     -d '{"identifier": "12142", "date_range": "7d"}'
   ```

2. **Second Request** (Cache Hit):
   ```bash
   curl -X POST http://localhost:3000/api/analytics/farcaster \
     -H "Content-Type: application/json" \
     -d '{"identifier": "12142", "date_range": "7d"}'
   ```

3. **Force Refresh**:
   ```bash
   curl -X POST http://localhost:3000/api/analytics/farcaster \
     -H "Content-Type: application/json" \
     -d '{"identifier": "12142", "date_range": "7d", "force_refresh": true}'
   ```

4. **Error Handling - No Identifier**:
   ```bash
   curl -X POST http://localhost:3000/api/analytics/farcaster \
     -H "Content-Type: application/json" \
     -d '{"date_range": "7d"}'
   # Expected: 400 Bad Request - "identifier, account_id, or server_id is required"
   ```

5. **Error Handling - Invalid Identifier**:
   ```bash
   curl -X POST http://localhost:3000/api/analytics/farcaster \
     -H "Content-Type: application/json" \
     -d '{"identifier": "invalid-fid", "date_range": "7d"}'
   # Expected: 400 Bad Request - "Farcaster identifier must be a valid numeric FID"
   ```

## Expected Behavior

### Cache Miss (First Request)
- Response time: ~2-5 seconds (external API calls)
- `cached: false`
- Data fetched from external Farcaster dashboard APIs
- Data stored in Redis cache

### Cache Hit (Subsequent Requests)
- Response time: ~50-200ms (Redis lookup)
- `cached: true`
- `cache_timestamp` included
- Data served from Redis cache

### Force Refresh
- Response time: ~2-5 seconds (bypasses cache)
- `cached: false`
- Cache entry deleted and refreshed
- New data stored in Redis

## Background Caching

The background caching system now properly supports Farcaster:

1. **Automatic Cache Warming**: When user loads analytics page, background caching starts
2. **Multiple Date Ranges**: Caches 1d, 30d, 90d in background while user sees 7d
3. **Silent Fetching**: Uses `silentFetchFarcaster` function for background requests
4. **Error Handling**: Graceful failure handling for background cache operations

## Redis Cache Management

### Cache TTL
- **Infinite TTL**: Cache persists until manually refreshed (via refresh button)
- **Manual Refresh**: Users can force refresh via UI button
- **Background Refresh**: Automatic background caching for better UX

### Cache Invalidation
- **Force Refresh**: Deletes specific cache entry
- **Organization-wide**: Can invalidate all Farcaster cache for an org
- **Platform-wide**: Can invalidate all Farcaster cache globally

## Monitoring

### Logs to Watch
```
Farcaster Analytics - Checking cache: {cacheOptions}
Farcaster Analytics - Cache hit! Returning cached data
Farcaster Analytics - Cache miss, making API calls
Farcaster Analytics - Data cached successfully
Silent Farcaster cache warm for {server_id} - {date_range}
✅ Silent Farcaster cache warm completed for {server_id} - {date_range}
```

### Redis Commands for Debugging
```bash
# Check all Farcaster cache keys
redis-cli KEYS "analytics:farcaster:*"

# Check specific cache entry
redis-cli GET "analytics:farcaster:7d:org123:fid12142"

# Check cache TTL
redis-cli TTL "analytics:farcaster:7d:org123:fid12142"

# Delete specific cache entry
redis-cli DEL "analytics:farcaster:7d:org123:fid12142"
```

## Performance Expectations

### Before Implementation
- Every request: ~2-5 seconds (external API calls)
- No caching benefits
- High external API usage

### After Implementation
- First request: ~2-5 seconds (cache miss)
- Subsequent requests: ~50-200ms (cache hit)
- 90%+ performance improvement for cached requests
- Reduced external API usage

## Troubleshooting

### Common Issues

1. **Cache Not Working**
   - Check Redis connection
   - Verify cache key generation
   - Check Platform enum usage

2. **Background Caching Not Working**
   - Verify `silentFetchFarcaster` implementation
   - Check `useBackgroundCache` logic
   - Monitor console logs

3. **Force Refresh Not Working**
   - Check `force_refresh` parameter handling
   - Verify cache deletion logic
   - Check request body parsing

### Debug Steps

1. Check Redis connection:
   ```bash
   redis-cli ping
   ```

2. Check cache keys:
   ```bash
   redis-cli KEYS "analytics:farcaster:*"
   ```

3. Check application logs for cache-related messages

4. Test API endpoints directly with curl

## Conclusion

The Farcaster caching implementation now follows the same robust patterns used by Discord and Telegram platforms. It provides:

- ✅ Proper Redis caching with infinite TTL
- ✅ Background cache warming for better UX
- ✅ Force refresh capability
- ✅ Comprehensive error handling
- ✅ Performance monitoring and logging
- ✅ Support for all date ranges (1d, 7d, 30d, 90d)

The implementation is ready for production use and should provide significant performance improvements for Farcaster analytics users.
