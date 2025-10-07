// components/memory/AISummary.tsx
"use client";

import React from "react";
import { Sparkles, Brain, Download } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface AISummaryProps {
  rawSummary: string;
}

export default function AISummary({ rawSummary }: AISummaryProps) {
  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden ">
        <CardHeader className="pb-6  px-5 pt-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#2D2F2F] rounded-lg">
              <img src="/images/general/ai.svg" className="h-8 w-8" />
            </div>
            <div>
              <CardTitle className="text-xl">AI-Generated Summary</CardTitle>
              <CardDescription className="text-base">
                Comprehensive brand analysis and insights
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-5">
          <div className="space-y-4  ">
            {rawSummary ? (
              <div className="relative group">
                <div className="min-h-[200px] p-5 rounded-2xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden">
                  {/* Subtle gradients */}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
                  
                  <div className="relative z-10">
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      {rawSummary.split("\n").map((line, index) => {
                        // Handle headers
                        if (line.startsWith("### ")) {
                          return (
                            <h3
                              key={index}
                              className="text-lg font-bold mt-6 mb-3 border-b pb-2 text-white/90"
                            >
                              {line.replace("### ", "")}
                            </h3>
                          );
                        }
                        if (line.startsWith("#### ")) {
                          return (
                            <h4
                              key={index}
                              className="text-base font-semibold mt-4 mb-2 text-white/90"
                            >
                              {line.replace("#### ", "")}
                            </h4>
                          );
                        }
                        // Handle bold text
                        if (line.includes("**")) {
                          const parts = line.split(/(\*\*.*?\*\*)/);
                          return (
                            <p
                              key={index}
                              className="mb-2 text-[14px] leading-relaxed text-white/90"
                            >
                              {parts.map((part, partIndex) => {
                                if (
                                  part.startsWith("**") &&
                                  part.endsWith("**")
                                ) {
                                  return (
                                    <strong
                                      key={partIndex}
                                      className="font-semibold text-white/95"
                                    >
                                      {part.replace(/\*\*/g, "")}
                                    </strong>
                                  );
                                }
                                return part;
                              })}
                            </p>
                          );
                        }
                        // Handle list items
                        if (line.startsWith("- ")) {
                          return (
                            <li
                              key={index}
                              className="ml-4 mb-1 text-[14px] leading-relaxed text-white/90"
                            >
                              {line.replace("- ", "")}
                            </li>
                          );
                        }
                        // Handle empty lines
                        if (line.trim() === "") {
                          return <div key={index} className="mb-2"></div>;
                        }
                        // Regular text
                        return (
                          <p
                            key={index}
                            className="mb-2 text-[14px] leading-relaxed text-white/90"
                          >
                            {line}
                          </p>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom gradient border */}
                  <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  No AI summary available yet. Update and re-analyze to
                  generate insights.
                </p>
              </div>
            )}

            {rawSummary && (
              <div className="flex justify-end">
                <Button
                  onClick={() => navigator.clipboard.writeText(rawSummary)}
                  variant="outline"
                  className=""
                >
                  <Download className="h-4 w-4 mr-2" />
                  Copy Summary
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}