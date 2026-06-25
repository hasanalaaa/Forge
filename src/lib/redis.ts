import Redis, { type RedisOptions } from "ioredis";

/**
 * Redis Client Singleton
 *
 * Uses ioredis with a capped reconnection strategy and error handling.
 * If REDIS_URL is not set, the module exports `null` and logs a warning
 * so the application can still start without a Redis dependency.
 *
 * Like the Prisma singleton, the client is cached on `globalThis` during
 * development to survive Next.js HMR without opening duplicate connections.
 */

const REDIS_URL = process.env.REDIS_URL;

const globalForRedis = globalThis as unknown as {
  redis: Redis | null | undefined;
};

function createRedisClient(): Redis | null {
  if (!REDIS_URL) {
    console.warn(
      "[forge:redis] REDIS_URL is not set — Redis features will be unavailable."
    );
    return null;
  }

  const options: RedisOptions = {
    maxRetriesPerRequest: 3,
    retryStrategy(times: number): number | null {
      // Exponential back-off capped at 30 s, give up after 10 attempts.
      if (times > 10) {
        console.error(
          "[forge:redis] Maximum reconnection attempts reached. Giving up."
        );
        return null; // stop retrying
      }
      const delay = Math.min(times * 500, 30_000);
      return delay;
    },
    reconnectOnError(err: Error): boolean {
      // Reconnect on READONLY errors (e.g. failover in Redis Sentinel / Cluster)
      const targetErrors = ["READONLY"];
      return targetErrors.some((e) => err.message.includes(e));
    },
    enableReadyCheck: true,
    lazyConnect: false,
  };

  let client: Redis;

  try {
    client = new Redis(REDIS_URL, options);
  } catch (err) {
    console.error("[forge:redis] Failed to create Redis client:", err);
    return null;
  }

  client.on("connect", () => {
    console.info("[forge:redis] Connected to Redis.");
  });

  client.on("ready", () => {
    console.info("[forge:redis] Redis client ready.");
  });

  client.on("error", (err: Error) => {
    console.error("[forge:redis] Redis error:", err.message);
  });

  client.on("close", () => {
    console.warn("[forge:redis] Redis connection closed.");
  });

  client.on("reconnecting", (delay: number) => {
    console.info(`[forge:redis] Reconnecting in ${delay}ms…`);
  });

  return client;
}

/**
 * The singleton Redis client.
 * Will be `null` if REDIS_URL is not configured or if connection fails.
 */
export const redis: Redis | null =
  globalForRedis.redis !== undefined
    ? globalForRedis.redis
    : createRedisClient();

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

/* ============================================================================
   Convenience Helpers
   ============================================================================ */

/**
 * Set a value with an optional TTL (in seconds).
 * Returns `true` on success, `false` if Redis is unavailable.
 */
export async function cacheSet(
  key: string,
  value: string,
  ttlSeconds?: number
): Promise<boolean> {
  if (!redis) return false;
  try {
    if (ttlSeconds && ttlSeconds > 0) {
      await redis.set(key, value, "EX", ttlSeconds);
    } else {
      await redis.set(key, value);
    }
    return true;
  } catch (err) {
    console.error("[forge:redis] cacheSet error:", err);
    return false;
  }
}

/**
 * Get a cached value by key.
 * Returns `null` if the key doesn't exist or Redis is unavailable.
 */
export async function cacheGet(key: string): Promise<string | null> {
  if (!redis) return null;
  try {
    return await redis.get(key);
  } catch (err) {
    console.error("[forge:redis] cacheGet error:", err);
    return null;
  }
}

/**
 * Delete a cached value by key.
 * Returns `true` on success, `false` if Redis is unavailable.
 */
export async function cacheDel(key: string): Promise<boolean> {
  if (!redis) return false;
  try {
    await redis.del(key);
    return true;
  } catch (err) {
    console.error("[forge:redis] cacheDel error:", err);
    return false;
  }
}

/**
 * Set a JSON-serializable value with an optional TTL.
 */
export async function cacheSetJSON<T>(
  key: string,
  value: T,
  ttlSeconds?: number
): Promise<boolean> {
  return cacheSet(key, JSON.stringify(value), ttlSeconds);
}

/**
 * Get and parse a JSON-serializable value.
 */
export async function cacheGetJSON<T>(key: string): Promise<T | null> {
  const raw = await cacheGet(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    console.error(
      `[forge:redis] cacheGetJSON: failed to parse value for key "${key}"`
    );
    return null;
  }
}

export default redis;
