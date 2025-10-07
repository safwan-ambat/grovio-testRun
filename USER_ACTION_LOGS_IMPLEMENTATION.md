# User Action Logs Implementation

## Overview
This document describes the implementation of user action logs for the moderation system, ensuring consistent data structure across all moderation actions.

## Data Structure
The user action logs now follow this standardized structure:

```json
{
  "_id": {
    "$oid": "68b1b4fb4e193d39a68571bb"
  },
  "user_id": 765629817,
  "username": 765629817,
  "message_id": 175,
  "action_type": "kick",
  "duration": null,
  "triggering_message": "I will kill you 3",
  "violations": [
    {
      "confidence": 90,
      "rule": "threat_or_violence"
    }
  ],
  "confidence_score": 90,
  "moderator": "dev.whatsay@gmail.com",
  "action_taken_by": "dev.whatsay@gmail.com",
  "reason": "User kicked for policy violation",
  "action_taken_at": {
    "$date": "2025-08-29T14:11:07.128Z"
  },
  "chat_id": -1002664434420
}
```

## Key Changes Made

### 1. Created UserActionLog Database Model
- **File**: `app/database/models/UserActionLog.ts`
- **Features**: 
  - Proper TypeScript interfaces
  - Mongoose schema with validation
  - Platform-specific fields (chat_id for Telegram, server_id/channel_id for Discord)
  - Indexes for efficient querying

### 2. Created Utility Functions
- **File**: `lib/userActionLogUtils.ts`
- **Functions**:
  - `createUserActionLogEntry()`: Creates consistent log entries
  - `parseDurationToSeconds()`: Converts duration strings to seconds

### 3. Updated Moderation Routes
All Telegram moderation routes now use the standardized structure:

- **Ban User**: `app/api/moderation/actions/moderation_telegram/ban-user/route.ts`
- **Kick User**: `app/api/moderation/actions/moderation_telegram/kick-user/route.ts`
- **Suspend User**: `app/api/moderation/actions/moderation_telegram/suspend-user/route.ts`

### 4. Updated User Action Logs API
- **File**: `app/api/moderation/user-action-logs/route.ts`
- **Changes**: Now uses the utility function for consistent log creation

## Field Descriptions

| Field | Type | Description | Required |
|-------|------|-------------|----------|
| `user_id` | number | ID of the user who performed the action | Yes |
| `username` | number | Username/display name of the user | Yes |
| `message_id` | number | ID of the message that triggered the action | Yes |
| `action_type` | string | Type of action taken (ban, kick, suspend, delete, warn) | Yes |
| `duration` | number \| null | Duration in seconds for temporary actions | No |
| `triggering_message` | string | Content of the message that triggered the action | Yes |
| `violations` | array | Array of violation objects with confidence and rule | Yes |
| `confidence_score` | number | Overall confidence score (0-100) | Yes |
| `moderator` | string | Email/ID of the moderator who took the action | Yes |
| `action_taken_by` | string | Email/ID of who actually performed the action | Yes |
| `reason` | string | Reason for taking the action | Yes |
| `action_taken_at` | Date | Timestamp when action was taken | Yes |
| `chat_id` | number | Telegram chat ID (for Telegram actions) | Conditional |
| `server_id` | string | Discord server ID (for Discord actions) | Conditional |
| `channel_id` | string | Discord channel ID (for Discord actions) | Conditional |

## Platform-Specific Fields

### Telegram
- `chat_id`: The Telegram chat where the action occurred
- `message_thread_id`: Thread ID if the message was in a thread

### Discord
- `server_id`: The Discord server where the action occurred
- `channel_id`: The Discord channel where the action occurred

## Usage Example

```typescript
import { createUserActionLogEntry } from "@/lib/userActionLogUtils";

const logEntry = createUserActionLogEntry({
  user_id: 123456789,
  username: 123456789,
  message_id: 987,
  action_type: "ban",
  duration: null,
  triggering_message: "Violating content here",
  violations: [{ confidence: 95, rule: "hate_speech" }],
  confidence_score: 95,
  moderator: "mod@example.com",
  action_taken_by: "mod@example.com",
  reason: "User banned for hate speech",
  chat_id: -1001234567890 // For Telegram
});
```

## Benefits

1. **Consistency**: All moderation actions now create logs with the same structure
2. **Type Safety**: Full TypeScript support with proper interfaces
3. **Maintainability**: Centralized utility functions reduce code duplication
4. **Flexibility**: Supports both Telegram and Discord platforms
5. **Validation**: Mongoose schema ensures data integrity
6. **Performance**: Proper indexing for efficient querying

## Database Collections

The logs are stored in the `useractionlogs` collection in the respective platform databases:
- Telegram: Uses `dbConnect_telegram` connection
- Discord: Uses `dbConnect_discord` connection

## Next Steps

1. **Testing**: Verify that all moderation actions create logs with the correct structure
2. **Monitoring**: Set up monitoring to ensure log creation is working properly
3. **Analytics**: Use the structured data for moderation analytics and reporting
4. **Audit Trail**: The logs provide a complete audit trail of all moderation actions
