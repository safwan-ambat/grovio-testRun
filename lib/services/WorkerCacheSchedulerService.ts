import { Worker } from "worker_threads";
import path from "path";
import CacheRefreshSchedule from "@/app/database/models/CacheRefreshSchedule";
import dbConnect from "@/app/database";

interface RefreshResult {
  org_id: string;
  success: boolean;
  error?: string;
  refreshed_at: Date;
  platforms_refreshed: string[];
  date_ranges_refreshed: string[];
  worker_id?: number;
}

interface WorkerTask {
  org_id: string;
  external_org_id: string;
  platforms: string[];
  date_ranges: string[];
  worker_id: number;
}

export class WorkerCacheSchedulerService {
  private static isRunning = false;
  private static intervalId: NodeJS.Timeout | null = null;
  private static CHECK_INTERVAL = 300000; // Check every 5 minutes
  private static workers: Worker[] = [];
  private static MAX_WORKERS = 3; // Maximum number of worker threads
  private static refreshingOrgs = new Set<string>();
  private static workerQueue: WorkerTask[] = [];

  /**
   * Start the scheduler service with worker threads
   */
  static async start(): Promise<void> {
    if (this.isRunning) {
      console.log("Worker Cache Scheduler: Already running");
      return;
    }

    console.log(
      "Worker Cache Scheduler: Starting service with worker threads..."
    );
    this.isRunning = true;

    // Initialize worker pool
    await this.initializeWorkers();

    // Run immediately on start
    await this.checkAndRefreshSchedules();

    // Set up interval to check every 5 minutes
    this.intervalId = setInterval(async () => {
      await this.checkAndRefreshSchedules();
    }, this.CHECK_INTERVAL);

    console.log("Worker Cache Scheduler: Service started successfully");
  }

  /**
   * Stop the scheduler service and cleanup workers
   */
  static async stop(): Promise<void> {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;

    // Terminate all workers
    await this.terminateWorkers();

    console.log("Worker Cache Scheduler: Service stopped");
  }

  /**
   * Initialize worker thread pool
   */
  private static async initializeWorkers(): Promise<void> {
    const workerScript = path.join(
      process.cwd(),
      "lib/workers/cache-refresh-worker.js"
    );

    for (let i = 0; i < this.MAX_WORKERS; i++) {
      try {
        const worker = new Worker(workerScript, {
          workerData: { workerId: i },
        });

        worker.on("message", (result: RefreshResult) => {
          this.handleWorkerResult(result);
        });

        worker.on("error", (error) => {
          console.error(`Worker ${i} error:`, error);
          this.restartWorker(i);
        });

        worker.on("exit", (code) => {
          if (code !== 0) {
            console.error(`Worker ${i} exited with code ${code}`);
            this.restartWorker(i);
          }
        });

        this.workers[i] = worker;
        console.log(`Worker Cache Scheduler: Initialized worker ${i}`);
      } catch (error) {
        console.error(`Failed to initialize worker ${i}:`, error);
      }
    }
  }

  /**
   * Terminate all workers
   */
  private static async terminateWorkers(): Promise<void> {
    const terminationPromises = this.workers.map(async (worker, index) => {
      if (worker) {
        try {
          await worker.terminate();
          console.log(`Worker ${index} terminated`);
        } catch (error) {
          console.error(`Error terminating worker ${index}:`, error);
        }
      }
    });

    await Promise.all(terminationPromises);
    this.workers = [];
  }

  /**
   * Restart a specific worker
   */
  private static async restartWorker(workerId: number): Promise<void> {
    if (this.workers[workerId]) {
      try {
        await this.workers[workerId].terminate();
      } catch (error) {
        console.error(`Error terminating worker ${workerId}:`, error);
      }
    }

    // Reinitialize the worker
    const workerScript = path.join(
      process.cwd(),
      "lib/workers/cache-refresh-worker.js"
    );

    try {
      const worker = new Worker(workerScript, {
        workerData: { workerId },
      });

      worker.on("message", (result: RefreshResult) => {
        this.handleWorkerResult(result);
      });

      worker.on("error", (error) => {
        console.error(`Worker ${workerId} error:`, error);
        this.restartWorker(workerId);
      });

      this.workers[workerId] = worker;
      console.log(`Worker ${workerId} restarted`);
    } catch (error) {
      console.error(`Failed to restart worker ${workerId}:`, error);
    }
  }

  /**
   * Handle result from worker thread
   */
  private static handleWorkerResult(result: RefreshResult): void {
    console.log(
      `Worker Cache Scheduler: Worker ${result.worker_id} completed refresh for org ${result.org_id}`
    );

    if (result.success) {
      console.log(`✅ Platforms: ${result.platforms_refreshed.join(", ")}`);
      console.log(`✅ Date ranges: ${result.date_ranges_refreshed.join(", ")}`);
    } else {
      console.error(`❌ Error: ${result.error}`);
    }

    // Remove from refreshing set
    this.refreshingOrgs.delete(result.org_id);
  }

  /**
   * Check all schedules and distribute work to workers
   */
  private static async checkAndRefreshSchedules(): Promise<RefreshResult[]> {
    try {
      await dbConnect();

      const now = new Date();

      // Find all enabled schedules that are due for refresh (with 5 minute buffer)
      const bufferTime = new Date(now.getTime() - 5 * 60 * 1000);
      const dueSchedules = await CacheRefreshSchedule.find({
        enabled: true,
        next_refresh: { $lte: now, $gte: bufferTime },
      });

      if (dueSchedules.length === 0) {
        return [];
      }

      console.log(
        `Worker Cache Scheduler: Found ${dueSchedules.length} schedules due for refresh`
      );

      const results: RefreshResult[] = [];

      // Distribute work to available workers
      for (const schedule of dueSchedules) {
        if (this.refreshingOrgs.has(schedule.org_id)) {
          console.log(
            `Worker Cache Scheduler: Skipping ${schedule.org_id} - already refreshing`
          );
          continue;
        }

        // Find available worker
        const availableWorkerId = this.findAvailableWorker();

        if (availableWorkerId === -1) {
          console.log(
            `Worker Cache Scheduler: No available workers, queuing ${schedule.org_id}`
          );
          this.workerQueue.push({
            org_id: schedule.org_id,
            external_org_id: schedule.external_org_id,
            platforms: schedule.platforms,
            date_ranges: schedule.date_ranges,
            worker_id: -1,
          });
          continue;
        }

        // Mark as refreshing
        this.refreshingOrgs.add(schedule.org_id);

        // Send task to worker
        const task: WorkerTask = {
          org_id: schedule.org_id,
          external_org_id: schedule.external_org_id,
          platforms: schedule.platforms,
          date_ranges: schedule.date_ranges,
          worker_id: availableWorkerId,
        };

        this.workers[availableWorkerId].postMessage(task);
        console.log(
          `Worker Cache Scheduler: Assigned org ${schedule.org_id} to worker ${availableWorkerId}`
        );
      }

      return results;
    } catch (error) {
      console.error("Worker Cache Scheduler: Error checking schedules:", error);
      return [];
    }
  }

  /**
   * Find an available worker (simplified - just round robin)
   */
  private static findAvailableWorker(): number {
    // Simple round-robin assignment
    const workerId = Math.floor(Math.random() * this.MAX_WORKERS);
    return this.workers[workerId] ? workerId : -1;
  }

  /**
   * Process queued tasks when workers become available
   */
  private static processQueue(): void {
    while (this.workerQueue.length > 0) {
      const availableWorkerId = this.findAvailableWorker();

      if (availableWorkerId === -1) {
        break; // No available workers
      }

      const task = this.workerQueue.shift();
      if (task) {
        task.worker_id = availableWorkerId;
        this.workers[availableWorkerId].postMessage(task);
        console.log(
          `Worker Cache Scheduler: Processing queued task for org ${task.org_id} with worker ${availableWorkerId}`
        );
      }
    }
  }

  /**
   * Create or update a schedule for an organization
   */
  static async createOrUpdateSchedule(params: {
    org_id: string;
    external_org_id: string;
    refresh_time: string;
    timezone: string;
    enabled?: boolean;
    platforms?: string[];
    date_ranges?: string[];
  }): Promise<any> {
    await dbConnect();

    const {
      org_id,
      external_org_id,
      refresh_time,
      timezone,
      enabled = true,
      platforms = ["discord", "telegram", "twitter"],
      date_ranges = ["1d", "7d", "30d", "90d"],
    } = params;

    // Calculate initial next_refresh time
    const [hours, minutes] = refresh_time.split(":").map(Number);
    const nextRefresh = new Date();
    nextRefresh.setHours(hours, minutes, 0, 0);

    // If time has passed today, set for tomorrow
    if (nextRefresh <= new Date()) {
      nextRefresh.setDate(nextRefresh.getDate() + 1);
    }

    const schedule = await CacheRefreshSchedule.findOneAndUpdate(
      { org_id },
      {
        org_id,
        external_org_id,
        refresh_time,
        timezone,
        enabled,
        platforms,
        date_ranges,
        next_refresh: nextRefresh,
      },
      {
        new: true,
        upsert: true,
      }
    );

    console.log(
      `Worker Cache Scheduler: Schedule ${
        schedule ? "updated" : "created"
      } for org ${org_id}`
    );
    return schedule;
  }

  /**
   * Get schedule for an organization
   */
  static async getSchedule(org_id: string): Promise<any> {
    await dbConnect();
    return await CacheRefreshSchedule.findOne({ org_id });
  }

  /**
   * Delete schedule for an organization
   */
  static async deleteSchedule(org_id: string): Promise<boolean> {
    await dbConnect();
    const result = await CacheRefreshSchedule.deleteOne({ org_id });
    return result.deletedCount > 0;
  }

  /**
   * Get all active schedules
   */
  static async getAllActiveSchedules(): Promise<any[]> {
    await dbConnect();
    return await CacheRefreshSchedule.find({ enabled: true }).sort({
      next_refresh: 1,
    });
  }

  /**
   * Manually trigger refresh for an organization using workers
   */
  static async triggerManualRefresh(org_id: string): Promise<RefreshResult> {
    await dbConnect();

    const schedule = await CacheRefreshSchedule.findOne({ org_id });

    if (!schedule) {
      throw new Error("No schedule found for organization");
    }

    if (this.refreshingOrgs.has(org_id)) {
      throw new Error("Organization is already being refreshed");
    }

    // Find available worker
    const availableWorkerId = this.findAvailableWorker();

    if (availableWorkerId === -1) {
      throw new Error("No available workers for manual refresh");
    }

    // Mark as refreshing
    this.refreshingOrgs.add(org_id);

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.refreshingOrgs.delete(org_id);
        reject(new Error("Manual refresh timeout"));
      }, 300000); // 5 minute timeout

      // Listen for this specific org's result
      const originalHandler = this.handleWorkerResult.bind(this);
      this.handleWorkerResult = (result: RefreshResult) => {
        if (result.org_id === org_id) {
          clearTimeout(timeout);
          this.handleWorkerResult = originalHandler; // Restore original handler
          resolve(result);
        } else {
          originalHandler(result); // Handle other results normally
        }
      };

      // Send task to worker
      const task: WorkerTask = {
        org_id: schedule.org_id,
        external_org_id: schedule.external_org_id,
        platforms: schedule.platforms,
        date_ranges: schedule.date_ranges,
        worker_id: availableWorkerId,
      };

      this.workers[availableWorkerId].postMessage(task);
    });
  }
}

export default WorkerCacheSchedulerService;
