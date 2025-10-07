import mongoose, { Schema, Document } from "mongoose";

export interface ICacheRefreshSchedule extends Document {
  org_id: string;
  external_org_id: string;
  refresh_time: string; // Format: "HH:MM" (e.g., "08:00")
  timezone: string; // Timezone identifier (e.g., "Asia/Kolkata")
  enabled: boolean;
  platforms: string[]; // ["discord", "telegram", "twitter"]
  date_ranges: string[]; // ["1d", "7d", "30d", "90d"]
  next_refresh: Date;
  last_refresh?: Date;
  last_refresh_status?: "success" | "error";
  last_refresh_error?: string;
  total_refreshes: number;
  created_at: Date;
  updated_at: Date;

  // Instance methods
  markRefreshComplete(error?: string): Promise<ICacheRefreshSchedule>;
  calculateNextRefresh(): Date;
}

const CacheRefreshScheduleSchema: Schema = new Schema(
  {
    org_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    external_org_id: {
      type: String,
      required: true,
      index: true,
    },
    refresh_time: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/, // Validate HH:MM format
    },
    timezone: {
      type: String,
      required: true,
      enum: [
        "UTC",
        "Asia/Kolkata",
        "America/New_York",
        "America/Chicago",
        "America/Denver",
        "America/Los_Angeles",
        "Europe/London",
        "Europe/Paris",
        "Europe/Berlin",
        "Asia/Tokyo",
        "Asia/Shanghai",
        "Australia/Sydney",
        "Asia/Dubai",
        "Asia/Singapore",
      ],
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    platforms: {
      type: [String],
      required: true,
      default: ["discord", "telegram", "twitter"],
      validate: {
        validator: function (platforms: string[]) {
          const validPlatforms = ["discord", "telegram", "twitter"];
          return platforms.every((platform) =>
            validPlatforms.includes(platform)
          );
        },
        message: "Invalid platform specified",
      },
    },
    date_ranges: {
      type: [String],
      required: true,
      default: ["1d", "7d", "30d", "90d"],
      validate: {
        validator: function (ranges: string[]) {
          const validRanges = ["1d", "7d", "30d", "90d"];
          return ranges.every((range) => validRanges.includes(range));
        },
        message: "Invalid date range specified",
      },
    },
    next_refresh: {
      type: Date,
      required: true,
      index: true,
    },
    last_refresh: {
      type: Date,
      default: null,
    },
    last_refresh_status: {
      type: String,
      enum: ["success", "error"],
      default: null,
    },
    last_refresh_error: {
      type: String,
      default: null,
    },
    total_refreshes: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "cache_refresh_schedules",
  }
);

// Instance method to mark refresh as complete
CacheRefreshScheduleSchema.methods.markRefreshComplete = async function (
  error?: string
): Promise<ICacheRefreshSchedule> {
  this.last_refresh = new Date();
  this.last_refresh_status = error ? "error" : "success";
  this.last_refresh_error = error || null;

  if (!error) {
    this.total_refreshes += 1;
  }

  // Calculate next refresh time (same time tomorrow)
  this.next_refresh = this.calculateNextRefresh();

  return await this.save();
};

// Instance method to calculate next refresh time
CacheRefreshScheduleSchema.methods.calculateNextRefresh = function (): Date {
  const [hours, minutes] = this.refresh_time.split(":").map(Number);

  // Get current time
  const now = new Date();

  // Create a date object for the scheduled time today
  const nextRefresh = new Date();

  // Convert timezone-specific time to UTC using the same logic as CacheSchedulerService
  const utcTime = convertToUTC(hours, minutes, this.timezone);
  nextRefresh.setUTCHours(utcTime.hours, utcTime.minutes, 0, 0);

  // Handle day overflow/underflow from timezone conversion
  if (utcTime.dayOffset !== 0) {
    nextRefresh.setUTCDate(nextRefresh.getUTCDate() + utcTime.dayOffset);
  }

  // If the scheduled time has already passed today, set for tomorrow
  if (nextRefresh <= now) {
    nextRefresh.setUTCDate(nextRefresh.getUTCDate() + 1);
  }

  // Log for debugging
  console.log(
    `Calculated next refresh: ${nextRefresh.toISOString()} for timezone: ${
      this.timezone
    }, scheduled time: ${this.refresh_time}`
  );

  return nextRefresh;
};

// Helper function for timezone conversion (same as in CacheSchedulerService)
function convertToUTC(
  hours: number,
  minutes: number,
  timezone: string
): { hours: number; minutes: number; dayOffset: number } {
  let utcHours = hours;
  let utcMinutes = minutes;
  let dayOffset = 0;

  // Timezone offset mappings (hours from UTC)
  const timezoneOffsets: { [key: string]: number } = {
    UTC: 0,
    "Asia/Kolkata": 5.5, // IST: UTC+5:30
    "America/New_York": -5, // EST: UTC-5 (winter) / EDT: UTC-4 (summer)
    "America/Chicago": -6, // CST: UTC-6 (winter) / CDT: UTC-5 (summer)
    "America/Denver": -7, // MST: UTC-7 (winter) / MDT: UTC-6 (summer)
    "America/Los_Angeles": -8, // PST: UTC-8 (winter) / PDT: UTC-7 (summer)
    "Europe/London": 0, // GMT: UTC+0 (winter) / BST: UTC+1 (summer)
    "Europe/Paris": 1, // CET: UTC+1 (winter) / CEST: UTC+2 (summer)
    "Europe/Berlin": 1, // CET: UTC+1 (winter) / CEST: UTC+2 (summer)
    "Asia/Tokyo": 9, // JST: UTC+9
    "Asia/Shanghai": 8, // CST: UTC+8
    "Australia/Sydney": 10, // AEST: UTC+10 (winter) / AEDT: UTC+11 (summer)
    "Asia/Dubai": 4, // GST: UTC+4
    "Asia/Singapore": 8, // SGT: UTC+8
  };

  const offset = timezoneOffsets[timezone];
  if (offset === undefined) {
    console.warn(`Unknown timezone: ${timezone}, defaulting to UTC`);
    return { hours: utcHours, minutes: utcMinutes, dayOffset: 0 };
  }

  // Convert offset to hours and minutes
  const offsetHours = Math.floor(Math.abs(offset));
  const offsetMinutes = Math.round((Math.abs(offset) - offsetHours) * 60);

  if (offset >= 0) {
    // Positive offset: subtract from local time to get UTC
    utcMinutes -= offsetMinutes;
    utcHours -= offsetHours;
  } else {
    // Negative offset: add to local time to get UTC
    utcMinutes += offsetMinutes;
    utcHours += offsetHours;
  }

  // Handle minute overflow/underflow
  if (utcMinutes < 0) {
    utcMinutes += 60;
    utcHours -= 1;
  } else if (utcMinutes >= 60) {
    utcMinutes -= 60;
    utcHours += 1;
  }

  // Handle hour overflow/underflow
  if (utcHours < 0) {
    utcHours += 24;
    dayOffset = -1;
  } else if (utcHours >= 24) {
    utcHours -= 24;
    dayOffset = 1;
  }

  return { hours: utcHours, minutes: utcMinutes, dayOffset };
}

// Compound indexes for efficient queries
CacheRefreshScheduleSchema.index({ enabled: 1, next_refresh: 1 });
CacheRefreshScheduleSchema.index({ org_id: 1, enabled: 1 });

// Clear any existing model to ensure schema changes take effect
if (mongoose.models.CacheRefreshSchedule) {
  delete mongoose.models.CacheRefreshSchedule;
}

export default mongoose.model<ICacheRefreshSchedule>(
  "CacheRefreshSchedule",
  CacheRefreshScheduleSchema
);
