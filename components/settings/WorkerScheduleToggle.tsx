"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Cpu, Zap, Info, CheckCircle, AlertCircle } from "lucide-react";

export function WorkerScheduleToggle() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [workerMode, setWorkerMode] = useState(false);
  const [workerSupported, setWorkerSupported] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    checkWorkerStatus();
  }, []);

  const checkWorkerStatus = async () => {
    try {
      const response = await fetch("/api/cache-schedule/worker");
      const data = await response.json();

      if (data.success) {
        setWorkerSupported(data.worker_threads_supported);
        setWorkerMode(data.current_mode === "worker");
      }
    } catch (error) {
      console.error("Failed to check worker status:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleWorkerMode = async () => {
    setSwitching(true);
    try {
      const action = workerMode ? "disable" : "enable";

      const response = await fetch("/api/cache-schedule/worker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();

      if (data.success) {
        setWorkerMode(!workerMode);
        toast({
          title: "Success",
          description: data.message,
        });
      } else {
        throw new Error(data.error || "Failed to toggle worker mode");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to toggle worker mode",
        variant: "destructive",
      });
    } finally {
      setSwitching(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-5 w-5" />
              Multi-Threading for Cache Refresh
            </CardTitle>
            <CardDescription>
              Use worker threads to reduce latency during cache refresh
              operations
            </CardDescription>
          </div>
          <Badge variant={workerMode ? "default" : "secondary"}>
            {workerMode ? "Worker Mode" : "Regular Mode"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Worker Support Status */}
        <div className="flex items-center gap-3 p-4 rounded-lg border">
          {workerSupported ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600" />
          )}
          <div>
            <p className="font-medium">
              Worker Threads: {workerSupported ? "Supported" : "Not Supported"}
            </p>
            <p className="text-sm text-muted-foreground">
              {workerSupported
                ? "Your environment supports multi-threading for better performance"
                : "Worker threads are not available in your current environment"}
            </p>
          </div>
        </div>

        {/* Benefits */}
        <div className="space-y-3">
          <h4 className="font-medium flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Worker Thread Benefits
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Reduced main thread blocking</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Better website responsiveness</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Parallel cache processing</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Isolated error handling</span>
            </div>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <div>
            <h4 className="font-medium">Enable Worker Thread Mode</h4>
            <p className="text-sm text-muted-foreground">
              Use dedicated worker threads for cache refresh operations
            </p>
          </div>
          <Switch
            checked={workerMode}
            onCheckedChange={toggleWorkerMode}
            disabled={!workerSupported || switching}
          />
        </div>

        {/* Information */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-medium text-blue-900 dark:text-blue-100">
                How Worker Threads Help
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Worker threads run cache refresh operations in separate
                processes, preventing them from blocking your main application.
                This means your website stays responsive even during intensive
                cache refresh operations that call multiple analytics APIs.
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                <strong>Regular Mode:</strong> Cache refresh runs on main thread
                (may cause temporary slowdowns)
                <br />
                <strong>Worker Mode:</strong> Cache refresh runs in background
                threads (website stays fast)
              </p>
            </div>
          </div>
        </div>

        {/* Current Status */}
        {workerMode && (
          <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <h4 className="font-medium text-green-900 dark:text-green-100">
                  Worker Mode Active
                </h4>
                <p className="text-sm text-green-700 dark:text-green-300">
                  Cache refresh operations are running in dedicated worker
                  threads (3 workers)
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
