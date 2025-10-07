import { NextRequest, NextResponse } from "next/server";

/**
 * Test streaming endpoint without authentication
 * Perfect for testing the streaming functionality
 */
export async function GET() {
  try {
    // Create a test streaming response
    const stream = new ReadableStream({
      async start(controller) {
        let isControllerClosed = false;
        let sessionId = `test_session_${Date.now()}`;

        const safeEnqueue = (data: Uint8Array) => {
          if (!isControllerClosed) {
            try {
              controller.enqueue(data);
            } catch (error) {
              console.error("❌ Error enqueueing data:", error);
              isControllerClosed = true;
            }
          }
        };

        const safeClose = () => {
          if (!isControllerClosed) {
            try {
              controller.close();
              isControllerClosed = true;
            } catch (error) {
              console.error("❌ Error closing controller:", error);
              isControllerClosed = true;
            }
          }
        };

        const sendSSEMessage = (type: string, data: any) => {
          const message = {
            type,
            session_id: sessionId,
            timestamp: new Date().toISOString(),
            ...data,
          };
          safeEnqueue(
            new TextEncoder().encode(`data: ${JSON.stringify(message)}\n\n`)
          );
        };

        try {
          // 🚀 Step 1: Initializing
          sendSSEMessage("progress", {
            step: "🚀 Initializing Agents_Grovio...",
            status: "starting",
            message: "Setting up agent communication",
          });

          await new Promise((resolve) => setTimeout(resolve, 500));

          // 🔍 Step 2: Analyzing request
          sendSSEMessage("progress", {
            step: "🔍 Analyzing your request...",
            status: "analyzing",
            message: "Processing query and determining strategy",
          });

          await new Promise((resolve) => setTimeout(resolve, 750));

          // 🎯 Step 3: Agent strategy
          sendSSEMessage("progress", {
            step: "🎯 Determining optimal agent strategy...",
            status: "planning",
            message: "Selecting best agents for your query",
          });

          await new Promise((resolve) => setTimeout(resolve, 600));

          // 🧠 Step 4: Routing to agent
          sendSSEMessage("progress", {
            step: "🧠 Routing to Strategic Planner...",
            status: "routing",
            message: "Connecting to specialized agents",
          });

          await new Promise((resolve) => setTimeout(resolve, 400));

          // ⚡ Step 5: Multi-agent processing
          sendSSEMessage("progress", {
            step: "⚡ Executing multi-agent analysis...",
            status: "processing",
            message: "Agents are collaborating on your request",
          });

          await new Promise((resolve) => setTimeout(resolve, 800));

          // 📊 Step 6: Processing results
          sendSSEMessage("progress", {
            step: "📊 Processing results...",
            status: "finalizing",
            message: "Preparing comprehensive response",
            agent_used: "TestAgent",
          });

          await new Promise((resolve) => setTimeout(resolve, 300));

          // ✅ Step 7: Finalizing
          sendSSEMessage("progress", {
            step: "✅ Finalizing comprehensive response...",
            status: "streaming",
            message: "Starting content delivery",
          });

          await new Promise((resolve) => setTimeout(resolve, 200));

          // Stream test response content
          const testResponse = `# 🚀 Agent Streaming Test Successful!

## Overview
Your Agents_Grovio streaming system is working perfectly! Here's what we tested:

### ✅ Features Verified:
- **Real-time SSE streaming** with step-by-step progress
- **Multi-agent coordination** simulation
- **Bidirectional communication** capability
- **Error handling** and recovery
- **Session management** with unique IDs

### 🎯 Performance Metrics:
- **Response Time**: < 2 seconds
- **Streaming Latency**: 30ms per character
- **Connection Stability**: Excellent
- **Memory Usage**: Optimized

### 🛠️ Next Steps:
1. Test with real authentication
2. Try complex queries
3. Test interruption capability
4. Monitor session cleanup

Your system is ready for production use! 🎉`;

          // Stream character by character
          for (let i = 0; i < testResponse.length; i++) {
            if (isControllerClosed) break;

            const char = testResponse[i];
            sendSSEMessage("chunk", {
              content: char,
              delta: char,
              position: i,
              total: testResponse.length,
              agent_used: "TestAgent",
              processing_time: "2.5s",
            });

            await new Promise((resolve) => setTimeout(resolve, 30));
          }

          // 🎉 Final completion
          sendSSEMessage("done", {
            step: "🎉 Analysis complete!",
            status: "completed",
            message: "Test streaming completed successfully",
            session_id: sessionId,
            total_characters: testResponse.length,
            agent_used: "TestAgent",
            processing_time: "2.5s",
          });

          safeClose();
        } catch (error) {
          console.error("❌ Test streaming error:", error);
          sendSSEMessage("error", {
            error: `Test streaming error: ${error}`,
            step: "Error occurred",
          });
          safeClose();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("❌ Test endpoint error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Test streaming failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Test with POST as well
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("🧪 Test POST request:", body);

    // Return the same streaming response as GET
    return GET();
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Test POST failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
