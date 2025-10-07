import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, AlertCircle } from "lucide-react";

interface StreamingAnalyticsCardProps {
  title: string;
  description?: string;
  loading: boolean;
  error?: string;
  ready: boolean;
  data?: any;
  timing?: number;
  children?: React.ReactNode;
}

export const StreamingAnalyticsCard: React.FC<StreamingAnalyticsCardProps> = ({
  title,
  description,
  loading,
  error,
  ready,
  data,
  timing,
  children,
}) => {
  const getStatusBadge = () => {
    if (loading) {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Clock className="h-3 w-3 animate-spin" />
          Loading...
        </Badge>
      );
    }

    if (error) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          Error
        </Badge>
      );
    }

    if (ready && data) {
      return (
        <Badge variant="default" className="flex items-center gap-1">
          <CheckCircle className="h-3 w-3" />
          {timing ? `${timing.toFixed(1)}s` : "Ready"}
        </Badge>
      );
    }

    return null;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            {description && (
              <CardDescription className="mt-1">{description}</CardDescription>
            )}
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {loading && (
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        )}

        {error && (
          <div className="text-center py-6">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        )}

        {ready && data && children}

        {!loading && !error && !ready && (
          <div className="text-center py-6">
            <div className="text-sm text-muted-foreground">
              Waiting for data...
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default StreamingAnalyticsCard;
