import { createClient } from "redis";

declare global {
  var redis: ReturnType<typeof createClient> | undefined;
}

let redis: ReturnType<typeof createClient>;

if (process.env.NODE_ENV === "production") {
  redis = createClient({
    url: process.env.REDIS_URL || "redis://localhost:6379",
  });
} else {
  if (!global.redis) {
    global.redis = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
    });
  }
  redis = global.redis;
}

// Connect to Redis if not already connected
if (!redis.isOpen) {
  redis.connect().catch((err) => {
    console.error("Redis connection error:", err);
  });
}

// Handle Redis errors
redis.on("error", (err) => {
  console.error("Redis error:", err);
});

redis.on("connect", () => {
  console.log("Connected to Redis");
});

export default redis;
