"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, RefreshCw, Settings, User, Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

interface MonitoredUser {
  _id: string;
  username: string;
  name: string;
  twitterUserId: string;
  authorId: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  isActive: boolean;
  created_at: string;
  updated_at: string;
  botApiResponse?: {
    data?: {
      tweet_refresh_rate_in_minutes?: number;
      user_data_refresh_rate_in_minutes?: number;
    };
  };
}

interface MonitoringStats {
  totalUsers: number;
  activeUsers: number;
  totalFollowers: number;
  averageTweetRefreshRate: number;
}

export function TwitterMonitoringManager() {
  const [users, setUsers] = useState<MonitoredUser[]>([]);
  const [stats, setStats] = useState<MonitoringStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalFollowers: 0,
    averageTweetRefreshRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [tweetRefreshRate, setTweetRefreshRate] = useState(30);
  const [userDataRefreshRate, setUserDataRefreshRate] = useState(10080);
  const [forceAdd, setForceAdd] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/twitter/monitoring");

      if (!response.ok) {
        throw new Error("Failed to fetch monitored users");
      }

      const result = await response.json();
      setUsers(result.data || []);

      // Also fetch debug info if in debug mode
      if (debugMode) {
        try {
          const debugResponse = await fetch(
            "/api/debug/test-twitter-auth-save"
          );
          if (debugResponse.ok) {
            const debugResult = await debugResponse.json();
            console.log("Debug info:", debugResult);
          }
        } catch (debugError) {
          console.log("Debug fetch failed:", debugError);
        }
      }
    } catch (error) {
      console.error("Error fetching monitored users:", error);
      toast({
        title: "Error",
        description: "Failed to fetch monitored users",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addUser = async () => {
    if (!newUsername.trim()) {
      toast({
        title: "Error",
        description: "Please enter a username",
        variant: "destructive",
      });
      return;
    }

    setIsAdding(true);
    try {
      const response = await fetch("/api/twitter/monitoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim(),
          tweet_refresh_rate_in_minutes: tweetRefreshRate,
          user_data_refresh_rate_in_minutes: userDataRefreshRate,
          force_add: forceAdd,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to add user");
      }

      toast({
        title: "Success",
        description:
          result.message || `User @${newUsername} added successfully`,
      });

      setAddUserModalOpen(false);
      setNewUsername("");
      setTweetRefreshRate(30);
      setUserDataRefreshRate(10080);
      setForceAdd(false);
      fetchUsers();
    } catch (error: any) {
      console.error("Error adding user:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add user",
        variant: "destructive",
      });
    } finally {
      setIsAdding(false);
    }
  };

  const removeUser = async (username: string) => {
    if (!confirm(`Are you sure you want to stop monitoring @${username}?`)) {
      return;
    }

    try {
      const response = await fetch(
        `/api/twitter/monitoring?username=${encodeURIComponent(username)}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Failed to remove user");
      }

      toast({
        title: "Success",
        description: `Stopped monitoring @${username}`,
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove user",
        variant: "destructive",
      });
    }
  };

  const testSave = async () => {
    try {
      const response = await fetch("/api/debug/test-twitter-auth-save", {
        method: "POST",
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "Debug Test Success",
          description: `Test record saved with ID: ${result.data?.savedId}`,
        });
      } else {
        toast({
          title: "Debug Test Failed",
          description: result.error || "Unknown error",
          variant: "destructive",
        });
      }

      console.log("Debug test result:", result);
    } catch (error: any) {
      toast({
        title: "Debug Test Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const validateUsername = (username: string) => {
    const cleaned = username.startsWith("@") ? username.slice(1) : username;
    return /^[A-Za-z0-9_]{1,15}$/.test(cleaned);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{stats.activeUsers}</p>
                <p className="text-xs text-muted-foreground">Active Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">
                  {formatNumber(stats.totalFollowers)}
                </p>
                <p className="text-xs text-muted-foreground">Total Followers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">
                  {stats.averageTweetRefreshRate}m
                </p>
                <p className="text-xs text-muted-foreground">
                  Avg Refresh Rate
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Settings className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-xs text-muted-foreground">Total Monitored</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Management Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Twitter User Monitoring</CardTitle>
            <div className="flex gap-2">
              <Button
                onClick={fetchUsers}
                disabled={loading}
                variant="outline"
                size="sm"
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
              <Button
                onClick={testSave}
                variant="outline"
                size="sm"
                className="bg-yellow-50 border-yellow-200 hover:bg-yellow-100"
              >
                Test Save
              </Button>
              <Dialog
                open={addUserModalOpen}
                onOpenChange={setAddUserModalOpen}
              >
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Twitter User to Monitoring</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="username">Twitter Username</Label>
                      <Input
                        id="username"
                        placeholder="@username or username"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className={
                          !validateUsername(newUsername) && newUsername
                            ? "border-red-500"
                            : ""
                        }
                      />
                      {newUsername && !validateUsername(newUsername) && (
                        <p className="text-sm text-red-500 mt-1">
                          Invalid username format. Use only letters, numbers,
                          and underscores (1-15 chars).
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="tweetRate">
                          Tweet Refresh (minutes)
                        </Label>
                        <Input
                          id="tweetRate"
                          type="number"
                          min="1"
                          max="10080"
                          value={tweetRefreshRate}
                          onChange={(e) =>
                            setTweetRefreshRate(Number(e.target.value))
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="userRate">
                          User Data Refresh (minutes)
                        </Label>
                        <Input
                          id="userRate"
                          type="number"
                          min="1"
                          max="43200"
                          value={userDataRefreshRate}
                          onChange={(e) =>
                            setUserDataRefreshRate(Number(e.target.value))
                          }
                        />
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="forceAdd"
                        checked={forceAdd}
                        onCheckedChange={setForceAdd}
                      />
                      <Label htmlFor="forceAdd">
                        Force add (overwrite existing)
                      </Label>
                    </div>
                    <div className="flex gap-2 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setAddUserModalOpen(false)}
                        className="flex-1"
                        disabled={isAdding}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={addUser}
                        disabled={isAdding || !validateUsername(newUsername)}
                        className="flex-1"
                      >
                        {isAdding ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          "Add User"
                        )}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No users being monitored</p>
              <p className="text-sm">
                Add a Twitter user to start monitoring their activity
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Followers</TableHead>
                  <TableHead>Tweets</TableHead>
                  <TableHead>Refresh Rate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell className="font-medium">
                      @{user.username}
                    </TableCell>
                    <TableCell>{user.name || "N/A"}</TableCell>
                    <TableCell>
                      {formatNumber(user.followersCount || 0)}
                    </TableCell>
                    <TableCell>{formatNumber(user.tweetCount || 0)}</TableCell>
                    <TableCell>
                      {user.botApiResponse?.data
                        ?.tweet_refresh_rate_in_minutes || 30}
                      m
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? "default" : "secondary"}>
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(user.created_at)}</TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => removeUser(user.username)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
