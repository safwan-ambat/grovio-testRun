"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, RefreshCw, Trash2, Download } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface TwitterAuthDataItem {
  _id: string;
  userId: string;
  twitterUserId: string;
  username: string;
  name: string;
  followersCount: number;
  isActive: boolean;
  created_at: string;
}

export function TwitterAuthDataManager() {
  const [authData, setAuthData] = useState<TwitterAuthDataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTokens, setShowTokens] = useState(false);
  const { toast } = useToast();

  const fetchAuthData = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/auth/twitter-auth-data?includeTokens=${showTokens}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch Twitter auth data");
      }

      const result = await response.json();
      setAuthData(result.data || []);
    } catch (error) {
      console.error("Error fetching Twitter auth data:", error);
      toast({
        title: "Error",
        description: "Failed to fetch Twitter auth data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleActiveStatus = async (item: TwitterAuthDataItem) => {
    try {
      const response = await fetch("/api/auth/twitter-auth-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          twitterUserId: item.twitterUserId,
          isActive: !item.isActive,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update status");
      }

      toast({
        title: "Success",
        description: `Connection ${
          !item.isActive ? "activated" : "deactivated"
        } successfully`,
      });

      fetchAuthData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update connection status",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchAuthData();
  }, [showTokens]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Twitter OAuth Data Management</CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTokens(!showTokens)}
              className="flex items-center gap-2"
            >
              {showTokens ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
              {showTokens ? "Hide Tokens" : "Show Tokens"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAuthData}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
        ) : authData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No Twitter OAuth data found
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Followers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {authData.map((item) => (
                <TableRow key={item._id}>
                  <TableCell className="font-medium">
                    @{item.username}
                  </TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>
                    {item.followersCount?.toLocaleString() || 0}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.isActive ? "default" : "secondary"}>
                      {item.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(item.created_at)}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleActiveStatus(item)}
                    >
                      {item.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
