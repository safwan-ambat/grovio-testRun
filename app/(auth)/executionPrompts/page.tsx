"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Play,
  Eye,
  ChevronDown,
  ChevronUp,
  X,
  Code,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";

// Add line-clamp utility
const styles = `
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .responsive-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1rem;
    align-items: start;
  }
  @media (min-width: 768px) {
    .responsive-grid {
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    }
  }
  @media (min-width: 1024px) {
    .responsive-grid {
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    }
  }
  @media (min-width: 1280px) {
    .responsive-grid {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  @media (min-width: 1536px) {
    .responsive-grid {
      grid-template-columns: repeat(4, 1fr);
    }
  }
`;
import {
  executionPrompts,
  categories,
  type ExecutionPrompt,
} from "./sampleData";
import { useVioNavigation } from "@/lib/vioNavigation";

export default function ExecutionPromptsDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set());
  const [expandedPrompts, setExpandedPrompts] = useState<Set<number>>(
    new Set()
  );
  const [selectedPrompt, setSelectedPrompt] = useState<ExecutionPrompt | null>(
    null
  );

  // Use VIO navigation hook
  const { navigateWithPrompt } = useVioNavigation();

  // Remove window-based column calculation to prevent hydration issues

  const filteredPrompts = useMemo(() => {
    return executionPrompts.filter((prompt) => {
      const matchesSearch =
        prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prompt.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "All" || prompt.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory]);

  // Use filteredPrompts directly without column distribution

  const handleRunPrompt = async (prompt: string) => {
    console.log("Executing prompt:", prompt);

    // Navigate to VIO mode with the selected prompt
    try {
      await navigateWithPrompt(prompt, "Custom Execution Prompt");
    } catch (error) {
      console.error("Failed to navigate to VIO mode:", error);
    }
  };

  const handleViewDetails = (prompt: ExecutionPrompt) => {
    setSelectedPrompt(prompt);
  };

  const handleCloseDetails = () => {
    setSelectedPrompt(null);
  };

  const toggleCardExpansion = (id: number) => {
    const newExpanded = new Set(expandedCards);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedCards(newExpanded);
  };

  const togglePromptExpansion = (id: number) => {
    const newExpanded = new Set(expandedPrompts);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedPrompts(newExpanded);
  };

  return (
    <>
      <style>{styles}</style>
      <div className="min-h-screen text-white pt-6 px-10">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-10">
            <p className="text-muted-foreground mt-2">
              Ready-to-use prompts for marketing, content creation, and business
              growth
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/50 h-4 w-4" />
              <Input
                placeholder="Search prompts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10  text-white placeholder:text-muted-foreground"
              />
            </div>
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
            >
              <SelectTrigger className="w-full sm:w-48  text-white">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent className="">
                {categories.map((category) => (
                  <SelectItem
                    key={category}
                    value={category}
                    className=" hover:bg-gray-800"
                  >
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Results Count */}
          <div className="mb-6">
            <p className="text-muted-foreground">
              Showing {filteredPrompts.length} of {executionPrompts.length}{" "}
              prompts
            </p>
          </div>

          {/* Cards Grid */}
          <div className="responsive-grid">
            {filteredPrompts.map((prompt) => (
              <Card
                key={prompt.id}
                className="p-0 group flex flex-col min-h-[500px] bg-ggray shadow-sm backdrop-blur-sm border rounded-2xl overflow-hidden hover:shadow-2xl hover:shadow-gray-500/10 transition-all duration-300 hover:scale-[1.01] relative"
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
                {/* Gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-purple-600/5 opacity-0 group-hover:opacity-40 transition-opacity duration-300" />

                <CardHeader className="pb-4 relative z-10 ">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <CardTitle className="text-lg font-bold leading-tight text-white transition-colors">
                      {prompt.title}
                    </CardTitle>
                    <Badge
                      variant="secondary"
                      className="shrink-0 text-xs bg-gblack/50 border px-2 py-1 rounded-full font-medium"
                    >
                      {prompt.category}
                    </Badge>
                  </div>
                  <CardDescription className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {prompt.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex-1 space-y-4 relative z-10">
                  {/* Subtasks */}
                  <div>
                    <h4 className="text-sm font-semibold mb-3 text-white flex items-center gap-2">
                      <div className="w-1 h-4 bg-blue-500 rounded-full" />
                      Key Features
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {prompt.subtasks.slice(0, 3).map((task, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="text-xs border border-white/20"
                        >
                          {task}
                        </Badge>
                      ))}
                      {prompt.subtasks.length > 3 && (
                        <Badge variant="outline" className="text-xs border">
                          +{prompt.subtasks.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3">
                    {/* What You'll Get - Expandable */}
                    <Collapsible>
                      <CollapsibleTrigger
                        onClick={() => toggleCardExpansion(prompt.id)}
                        className="flex items-center justify-between w-full text-left hover:text-blue-300 transition-colors group/trigger"
                      >
                        <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                          <div className="w-1 h-4 bg-ggreen rounded-full" />
                          What You'll Get
                        </h4>
                        <div className="p-1 rounded-full group-hover/trigger:bg-gblack transition-colors">
                          {expandedCards.has(prompt.id) ? (
                            <ChevronUp className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-3">
                        <div className="space-y-2">
                          {prompt.whatYouGet.slice(0, 3).map((item, index) => (
                            <div
                              key={index}
                              className="flex items-start gap-3 text-sm "
                            >
                              <div className="w-1.5 h-1.5 bg-white/50 rounded-full mt-2 flex-shrink-0" />
                              <span className="leading-relaxed">{item}</span>
                            </div>
                          ))}
                          {prompt.whatYouGet.length > 3 && (
                            <div className="text-xs text-muted-foreground ml-5">
                              +{prompt.whatYouGet.length - 3} more benefits
                            </div>
                          )}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>

                    {/* Prompt Preview - Expandable */}
                    <div className="mt-4">
                      <Collapsible>
                        <CollapsibleTrigger
                          onClick={() => togglePromptExpansion(prompt.id)}
                          className="flex items-center justify-between w-full text-left hover:text-purple-300 transition-colors group/trigger"
                        >
                          <h4 className="text-sm font-semibold flex items-center gap-2 text-white">
                            <Code className="h-4 w-4 text-gmid" />
                            View Prompt
                          </h4>
                          <div className="p-1 rounded-full group-hover/trigger:bg-gblack transition-colors">
                            {expandedPrompts.has(prompt.id) ? (
                              <ChevronUp className="h-4 w-4 " />
                            ) : (
                              <ChevronDown className="h-4 w-4 " />
                            )}
                          </div>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-3">
                          <div className="bg-gblack border rounded-lg p-3 backdrop-blur-sm">
                            <code className="text-xs text-gray-300 break-words leading-relaxed font-mono">
                              {prompt.prompt.length > 150
                                ? `${prompt.prompt.slice(0, 150)}...`
                                : prompt.prompt}
                            </code>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="pt-4 pb-6 flex flex-col gap-3 relative z-10 ">
                  <Button
                    onClick={() => handleRunPrompt(prompt.prompt)}
                    className="w-full "
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Run Prompt
                  </Button>
                  <Button
                    onClick={() => handleViewDetails(prompt)}
                    variant="outline"
                    className="w-full"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>

        {/* No Results */}
        {filteredPrompts.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">
              No prompts found matching your criteria.
            </p>
            <p className="text-muted-foreground text-sm mt-2">
              Try adjusting your search or filter settings.
            </p>
          </div>
        )}
      </div>

      {selectedPrompt && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="border bg-ggray rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 p-6 pb-2 flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold text-white">
                    {selectedPrompt.title}
                  </h2>
                  <Badge variant="secondary" className="bg-black/50">
                    {selectedPrompt.category}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  {selectedPrompt.description}
                </p>
              </div>
              <Button
                onClick={handleCloseDetails}
                variant="ghost"
                size="sm"
                className=""
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Key Features */}
              <div>
                <h3 className="text-lg font-semibold  mb-3">Key Features</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedPrompt.subtasks.map((task, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="border-white/30"
                    >
                      {task}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator className="bg-gray-800" />

              {/* What You'll Get */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">
                  What You'll Get
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedPrompt.whatYouGet.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 bg-gblack rounded-lg"
                    >
                      <span className="text-ggray-400 mt-1">•</span>
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Separator className="bg-gray-800" />

              {/* Full Prompt */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                  <Code className="h-5 w-5 text-muted-foreground" />
                  Complete Prompt
                </h3>
                <div className="bg-gblack border rounded-lg p-4">
                  <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                    {selectedPrompt.prompt}
                  </pre>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => handleRunPrompt(selectedPrompt.prompt)}
                  className="flex-1"
                >
                  <Play className="h-4 w-4 mr-2 text-black/50" />
                  Run This Prompt
                </Button>
                <Button
                  onClick={handleCloseDetails}
                  variant="outline"
                  className=""
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
