# GrovioAI Master Orchestrator API Server - Simplified

A streamlined FastAPI server providing secure access to the GrovioAI Agent ecosystem with intelligent multi-agent routing and Google ADK session management.

## 🚀 Overview

The Master Orchestrator API Server is a minimal, high-performance gateway to GrovioAI's multi-agent system, providing:

- **🔐 Enterprise Authentication**: GID token validation with HMAC-SHA256 signatures
- **🤖 Multi-Agent Intelligence**: Automatic routing to 5 specialized AI agents
- **⚡ Real-Time Streaming**: Server-Sent Events (SSE) for live responses
- **💾 Session Persistence**: Google ADK InMemorySessionService for conversation continuity
- **🎯 Direct Agent Routing**: Prompts flow directly to master orchestrator for intelligent delegation

## 🎯 Core Agent Ecosystem

The API routes requests to specialized agents based on query intent:

1. **📊 Data Science Agent**: Discord/Telegram analytics, member insights, engagement metrics
2. **✍️ Content Creation Agent**: AI-powered content generation, templates, creative writing  
3. **🏘️ Community Management Agent**: Community health scoring, strategic recommendations
4. **📈 Growth Strategy Agent**: Community growth tactics, marketing strategies, campaign planning
5. **📢 Posting Agent**: Multi-platform publishing, poll creation, content distribution

## 📁 System Architecture

```
Frontend → GID Token Auth → Master Orchestrator → Specialized Agents
              ↓                    ↓                      ↓
         Session Management   Google ADK Session   Agent Response
         (Developer Controls   (InMemoryService)     (Streamed)
          session_id)
```

### Key Features:
- **🎯 Simplified Flow**: Direct prompt → agent routing without preprocessing
- **🔄 Session Continuity**: Google ADK manages conversation memory automatically
- **📱 Developer Control**: Frontend completely controls session_id
- **⚡ Streaming Response**: Real-time chunked responses via SSE

## 🔧 Setup Instructions

### 1. Install Dependencies

```bash
cd GrovioAIagents-main/master_orchestrator
pip install -r requirements.txt
```

### 2. Environment Configuration

Create a `.env` file or set environment variables:

```bash
# API Server Configuration
API_HOST=0.0.0.0
API_PORT=8000
API_RELOAD=true

# GID Token Configuration
GID_SECRET_KEY=your_secret_key_here

# Google ADK Configuration (if needed)
GOOGLE_GENAI_USE_VERTEXAI=1
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=us-central1
```

### 3. Start the Server

```bash
python api_server.py
```

Or with uvicorn:
```bash
uvicorn api_server:app --host 0.0.0.0 --port 8000 --reload
```

## 🔐 Enhanced Authentication Flow

### 1. Token Generation (Client-side)

**Using the GID Encoder:**
```python
from GID_Encrptor.encoder import TokenEncoder

encoder = TokenEncoder(secret_key="your_secret_key_here")
token_info = encoder.create_token_info(user_id="user123", validity_seconds=3600)
token = token_info["token"]  # Updated field name
```

**Token Structure:**
```json
{
  "token": "eyJwYXlsb2FkIjp7ImdfaWQiOiJ1c2VyMTIzIiwi...",
  "g_id": "user123",
  "issued_at": "2024-01-15T10:30:45",
  "expires_at": "2024-01-15T11:30:45",
  "validity_seconds": 3600
}
```

### 2. Enhanced API Authentication

**Headers:**
```python
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}
```

**Token Decryption (Server-side):**
The API server uses an enhanced `TokenDecryptor` class that:
- **Validates HMAC signatures** for token integrity
- **Checks expiration times** automatically  
- **Extracts user information** (g_id) for MongoDB storage
- **Provides detailed error messages** for debugging

**Environment Configuration:**
```bash
# Set the secret key for token validation
GID_SECRET_KEY=your_secret_key_here

# Should match the key used in token generation
```

## 📚 API Endpoints

### 🔵 POST /stream (Primary Endpoint)
**Real-time streaming chat with Server-Sent Events (SSE) and multimodal support**

This is the main endpoint for interacting with the AI agents. It provides real-time streaming responses with automatic conversation memory via Google ADK sessions and supports both text prompts and image uploads.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data (automatically set)
```

**Request Body (Form Data):**
```
prompt: "Analyze member engagement for my Discord server"
session_id: "your-session-id"
user_id: "your-user-id"
context: "optional additional context" (optional)
image_url: "https://example.com/image.jpg" (optional - single URL)
image: <file upload> (optional - single image, deprecated)
images: <multiple file uploads> (optional - up to 10 images)
max_images: 10 (optional - maximum images to process, default: 10)
```

**Response Stream (SSE Format):**
```
data: {"type": "session_start", "session_id": "your-session-id", "g_id": "user123"}
data: {"type": "processing", "message": "Processing 3 uploaded images..."}
data: {"type": "processing", "message": "Processing image 1/3: photo1.jpg..."}
data: {"type": "image_uploaded", "url": "https://s3.amazonaws.com/.../photo1.jpg", "filename": "photo1.jpg", "index": 1}
data: {"type": "image_processed", "source": "upload", "filename": "photo1.jpg", "size": 245760, "mime_type": "image/jpeg", "index": 1}
data: {"type": "processing", "message": "Processing image 2/3: screenshot.png..."}
data: {"type": "image_uploaded", "url": "https://s3.amazonaws.com/.../screenshot.png", "filename": "screenshot.png", "index": 2}
data: {"type": "image_processed", "source": "upload", "filename": "screenshot.png", "size": 892048, "mime_type": "image/png", "index": 2}
data: {"type": "analysis", "message": "Analyzing 2 image(s) with AI agents..."}
data: {"type": "content", "content": "## Image Analysis Results\n\nI can see 2 images you've uploaded:\n\n**Photo 1 (photo1.jpg)**: Shows a Discord server interface...", "session_id": "your-session-id", "g_id": "user123", "multimodal": true, "images_processed": 2, "images_uploaded": 3, "images_stored_s3": 2, "image_details": [{"filename": "photo1.jpg", "size": 245760, "mime_type": "image/jpeg", "index": 1}]}
data: {"type": "complete", "session_id": "your-session-id", "g_id": "user123"}
```

**Frontend Example (Form Data):**
```javascript
// Text-only request
const formData = new FormData();
formData.append('prompt', 'Show member activity patterns');
formData.append('session_id', 'frontend-session-123');
formData.append('user_id', 'user-456');

const response = await fetch('/stream', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${gid_token}`
        // Don't set Content-Type - browser handles multipart/form-data
    },
    body: formData
});

// With multiple image uploads (NEW!)
const formDataWithImages = new FormData();
formDataWithImages.append('prompt', 'Analyze these screenshots of my Discord server');
formDataWithImages.append('session_id', 'frontend-session-123');
formDataWithImages.append('user_id', 'user-456');
formDataWithImages.append('max_images', '5'); // Optional limit

// Multiple files with same field name
formDataWithImages.append('images', imageFile1); // File from input[0]
formDataWithImages.append('images', imageFile2); // File from input[1]
formDataWithImages.append('images', imageFile3); // File from input[2]

const responseWithImages = await fetch('/stream', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${gid_token}`
    },
    body: formDataWithImages
});

// Backward compatibility - single image upload
const formDataWithSingleImage = new FormData();
formDataWithSingleImage.append('prompt', 'Analyze this screenshot');
formDataWithSingleImage.append('session_id', 'frontend-session-123');
formDataWithSingleImage.append('user_id', 'user-456');
formDataWithSingleImage.append('image', imageFile); // Single file (deprecated but supported)

const responseWithSingleImage = await fetch('/stream', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${gid_token}`
    },
    body: formDataWithSingleImage
});

// Handle SSE stream with multiple image processing events
const eventSource = new EventSource(response.url);
eventSource.onmessage = function(event) {
    const data = JSON.parse(event.data);
    
    switch(data.type) {
        case 'session_start':
            console.log('Session started:', data.session_id);
            break;
        case 'processing':
            console.log('Processing status:', data.message);
            showStatus(data.message);
            break;
        case 'image_uploaded':
            console.log(`Image uploaded: ${data.filename} -> ${data.url}`);
            break;
        case 'image_processed':
            console.log(`Image processed: ${data.filename} (${data.size} bytes, ${data.mime_type})`);
            break;
        case 'warning':
            console.warn('Warning:', data.message);
            break;
        case 'analysis':
            console.log('Analysis status:', data.message);
            break;
        case 'content':
            console.log('Content chunk:', data.content);
            displayContent(data.content);
            // Check for multimodal response metadata
            if (data.multimodal) {
                console.log(`Multimodal response: ${data.images_processed} images processed`);
                console.log('Image details:', data.image_details);
            }
            break;
        case 'complete':
            console.log('Stream complete');
            break;
        case 'error':
            console.error('Error:', data.message);
            break;
    }
};
```

**Advanced Frontend Implementation:**
```javascript
async function streamChat(prompt, sessionId, imageFile = null) {
    try {
        const formData = new FormData();
        formData.append('prompt', prompt);
        formData.append('session_id', sessionId);
        formData.append('user_id', userId); // Required: Pass user ID for MongoDB storage
        
        if (imageFile) {
            formData.append('image', imageFile);
        }

        const response = await fetch('/stream', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${getGIDToken()}`
                // Don't set Content-Type for FormData
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop(); // Keep incomplete line in buffer
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const data = JSON.parse(line.slice(6));
                        handleStreamData(data);
                    } catch (e) {
                        console.warn('Failed to parse SSE data:', line);
                    }
                }
            }
        }
    } catch (error) {
        console.error('Streaming error:', error);
    }
}

function handleStreamData(data) {
    switch(data.type) {
        case 'session_start':
            showStatus(`Session ${data.session_id} started`);
            break;
        case 'content':
            appendContent(data.content);
            break;
        case 'complete':
            showStatus('Response complete');
            break;
        case 'error':
            showError(data.message);
            break;
    }
}
```

### 🟢 GET /health
**Health check endpoint (no authentication required)**

Verify the API server and all agent systems are operational.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00Z",
  "master_orchestrator": "active",
  "available_systems": {
    "data_science_gpt": "available",
    "content_gpt": "available", 
    "community_gpt": "available - analytics only",
    "growth_gpt": "available",
    "platform_detection": "enabled - supports Discord & Telegram",
    "mongodb_agent_chat_storage": "connected",
    "vector_search": "enabled",
    "embedding_model": "openai_ada_002"
  }
}
```

## 🧪 Testing the API

### Quick Test with curl

**Health Check:**
```bash
curl -X GET "http://localhost:8000/health"
```

**Generate Token and Test Streaming:**
```bash
# First, generate a token using the Python encoder
python -c "
from encoder import TokenEncoder
encoder = TokenEncoder()
token_info = encoder.create_token_info('test_user', 3600)
print('Token:', token_info['encoded_token'])
"

# Then use the token for streaming (form data)
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <your_token_here>" \
  -F "prompt=Hello! Can you help me analyze my Discord community?" \
  -F "session_id=test-session-123" \
  -F "user_id=test-user-456"
```

### Test with Different Session IDs

```bash
# First conversation
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <token>" \
  -F "prompt=What can you help me with?" \
  -F "session_id=session-1" \
  -F "user_id=test-user-123"

# Continue conversation (same session_id)
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <token>" \
  -F "prompt=Can you remember what I just asked?" \
  -F "session_id=session-1" \
  -F "user_id=test-user-123"

# New conversation (different session_id)
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <token>" \
  -F "prompt=This is a new conversation" \
  -F "session_id=session-2" \
  -F "user_id=test-user-123"

# With multiple image uploads (NEW!)
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <token>" \
  -F "prompt=Analyze these screenshots and images" \
  -F "session_id=session-3" \
  -F "user_id=test-user-123" \
  -F "max_images=5" \
  -F "images=@/path/to/image1.jpg" \
  -F "images=@/path/to/image2.png" \
  -F "images=@/path/to/image3.gif"

# Single image upload (backward compatibility)
curl -X POST "http://localhost:8000/stream" \
  -H "Authorization: Bearer <token>" \
  -F "prompt=Analyze this screenshot" \
  -F "session_id=session-4" \
  -F "user_id=test-user-123" \
  -F "image=@/path/to/your/image.png"
```

## 💾 Enhanced Session & Conversation Management

### Google ADK InMemorySessionService + MongoDB Persistence

The API uses a hybrid approach combining Google ADK's session management with MongoDB persistence:

### MongoDB Agent Chat Storage

**Enhanced conversation persistence with vector search capabilities:**

- **Conversation History**: All chat interactions are automatically saved to MongoDB
- **Vector Search Integration**: Context-aware responses using MongoDB Atlas Vector Search
- **Embedding Models**: Supports OpenAI ada-002 embeddings or local sentence-transformers
- **Context Enhancement**: Previous conversations enhance new responses with relevant context
- **User-Session Isolation**: Conversations are organized by user_id and session_id

### Configuration

**Environment Variables:**
```bash
# MongoDB Configuration
MONGODB_CONNECTION_STRING=mongodb+srv://user:pass@cluster.mongodb.net/
MONGODB_DATABASE=Agent_conversation

# Vector Search (Optional - enables context enhancement)
OPENAI_API_KEY=sk-...  # For OpenAI embeddings (recommended)
# If no OpenAI key, falls back to local sentence-transformers
```

**Vector Search Features:**
- **Context Retrieval**: Top 3 most similar conversations enhance responses
- **Semantic Search**: Vector similarity search using embeddings
- **Session Filtering**: Excludes current session to avoid circular context
- **User Scope**: Only includes conversations from the same user

### Google ADK InMemorySessionService

The API also uses Google ADK's native session management:

- **Automatic Memory**: Conversation history maintained per `(user_id, session_id)` combination
- **Developer Control**: Frontend completely controls `session_id`
- **Session Persistence**: Sessions persist until server restart (in-memory)
- **Context Propagation**: Session state flows automatically to specialized agents

### Session ID Best Practices

```javascript
// Generate unique session IDs per conversation
const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Reuse session ID for continuation
const sessionId = localStorage.getItem('currentSession') || generateNewSession();

// Create new session for fresh conversation
function startNewConversation() {
    const newSessionId = generateNewSession();
    localStorage.setItem('currentSession', newSessionId);
    return newSessionId;
}
```

## 🎯 Usage Examples

### Analytics Request (Form Data)
```javascript
const formData = new FormData();
formData.append('prompt', 'Show me engagement metrics for server 1234567890123456789');
formData.append('session_id', 'analytics-session-1');
formData.append('user_id', 'user-analytics-123');
```

### Content Creation with Multiple Images
```javascript
const formData = new FormData();
formData.append('prompt', 'Create an announcement about our new community event based on these images');
formData.append('session_id', 'content-session-1');
formData.append('user_id', 'user-content-456');
formData.append('max_images', '3');

// Multiple images for context
formData.append('images', eventImageFile1); // Event poster
formData.append('images', eventImageFile2); // Venue photo
formData.append('images', eventImageFile3); // Previous event photo
```

### Multi-Agent Workflow
```javascript
const formData = new FormData();
formData.append('prompt', 'Analyze our Discord server performance and create a summary report');
formData.append('session_id', 'workflow-session-1');
formData.append('user_id', 'user-workflow-789');
```

### Follow-up in Same Session (Vector Context Enhancement)
```javascript
const formData = new FormData();
formData.append('prompt', 'Based on that analysis, suggest 3 growth strategies');
formData.append('session_id', 'workflow-session-1'); // Same session for continuity
formData.append('user_id', 'user-workflow-789');
```

**Note**: The follow-up will now be enhanced with context from previous conversations thanks to MongoDB Atlas Vector Search integration.

## 🔍 Vector Search & Context Enhancement

### Advanced Conversation Context

The API now includes **MongoDB Atlas Vector Search** integration for intelligent context enhancement:

**How it Works:**
1. **Automatic Embedding**: All conversations are converted to vector embeddings using OpenAI ada-002 or local models
2. **Semantic Search**: When processing new queries, the system searches for semantically similar past conversations
3. **Context Injection**: Top 3 most relevant conversations are automatically included as context
4. **Smart Filtering**: Only includes conversations from the same user, excludes current session

**Example Context Enhancement:**
```
User Query: "How can I improve member engagement?"

Enhanced Query (automatically generated):
=== RELEVANT CONTEXT FROM PREVIOUS CONVERSATIONS ===

[CONTEXT 1] (Similarity: 0.847, From: 2024-01-15T10:30:00Z)
Previous User Query: What are our current engagement metrics?
Previous AI Response: Based on Discord analytics, your server has 67% active members...

[CONTEXT 2] (Similarity: 0.731, From: 2024-01-14T15:45:00Z)  
Previous User Query: What events work best for community building?
Previous AI Response: Events that perform well include...

=== END CONTEXT ===

=== CURRENT USER QUERY ===
How can I improve member engagement?
=== END CURRENT QUERY ===

Please use the above context from previous conversations to provide a more informed and contextually aware response.
```

**Benefits:**
- **Coherent Conversations**: Agents remember past discussions and build upon them
- **Contextual Recommendations**: Suggestions are based on your specific community data
- **Reduced Repetition**: Avoids re-explaining concepts covered in previous conversations
- **Personalized Insights**: Responses take into account your community's unique characteristics

**Configuration:**
```bash
# Enable vector search (recommended)
OPENAI_API_KEY=sk-your-key-here  # For best results
# Or use local embeddings (fallback)
# sentence-transformers will be used automatically
```

## 🔒 Security Features

### Token Security
- **HMAC Signatures**: All tokens are signed with HMAC-SHA256
- **Expiration**: Tokens have configurable expiration times
- **Validation**: Comprehensive token validation on each request

### API Security
- **Bearer Token Authentication**: Standard HTTP Bearer token authentication
- **CORS Protection**: Configurable CORS middleware
- **Error Handling**: Secure error responses without sensitive information leakage

## 🚀 Production Deployment

### Environment Variables for Production

```bash
API_HOST=0.0.0.0
API_PORT=8000
API_RELOAD=false
GID_SECRET_KEY=your_strong_secret_key
GOOGLE_CLOUD_PROJECT=your-production-project
GOOGLE_CLOUD_LOCATION=us-central1
```

### Nginx Configuration for SSE

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # SSE specific settings
        proxy_set_header Connection '';
        proxy_http_version 1.1;
        chunked_transfer_encoding off;
        proxy_buffering off;
        proxy_cache off;
    }
}
```

## 🛠️ Troubleshooting

### Common Issues

**1. Import Errors**
```bash
pip install -r requirements.txt
python -c "import google.adk; print('ADK installed')"
```

**2. Token Validation Failures**
- Ensure the same secret key is used for encoding and decoding
- Check token expiration time
- Verify token format (base64 encoded JSON)

**3. Streaming Issues**
- Ensure client supports Server-Sent Events
- Check for proxy buffering (disable for SSE)
- Verify CORS settings for your domain

**4. Session Issues**
- Each `(user_id, session_id)` combination creates a unique session
- Sessions persist in memory until server restart
- Use consistent session_id for conversation continuity

### Debug Mode

```bash
export API_RELOAD=true
python api_server.py
```

## 🔄 Integration Flow

### Complete Streaming Integration
```
1. User opens chat interface
2. Frontend generates unique session_id
3. Frontend authenticates with GID token
4. User sends message → POST /stream with session_id
5. API validates token and creates/retrieves ADK session
6. Master orchestrator routes to appropriate agent
7. Agent response streams back in real-time chunks
8. Frontend displays streaming content
9. Subsequent messages use same session_id for continuity
```

## 💡 Best Practices

1. **Use unique session IDs** for each conversation thread
2. **Handle SSE properly** with EventSource or fetch streams
3. **Implement error handling** for network issues and stream interruptions
4. **Cache session IDs** for conversation continuity
5. **Monitor token expiration** and refresh as needed

## 🎯 Key Advantages

- **Minimal Complexity**: Only 2 endpoints (`/stream` and `/health`)
- **Native Session Management**: Google ADK handles all conversation memory
- **Developer Freedom**: Complete control over session lifecycle
- **Real-time Experience**: Streaming responses with progress indicators
- **Automatic Agent Routing**: Master orchestrator intelligently delegates to specialists
- **Production Ready**: Built with FastAPI, CORS, error handling, and security

## 🚀 What's New in Version 3.1

### Major Enhancements Added:

1. **🖼️ Enhanced Multiple Image Upload Support (NEW!)**
   - **Upload up to 10 images** simultaneously in a single request
   - **Configurable limits** with `max_images` parameter (default: 10)
   - **Individual image validation** with graceful error handling
   - **Real-time processing feedback** with progress indicators
   - **Backward compatibility** with single image uploads
   - **Rich metadata** in responses with per-image details
   - **S3 storage persistence** for all uploaded images
   - **Batch processing** with concurrent image handling

2. **🔄 Improved Image Processing Pipeline**
   - **Pre-read validation** to prevent file closure issues during streaming
   - **Size and format validation** per image with skip-on-error logic
   - **Progress streaming** with individual image processing status
   - **Enhanced error reporting** with specific image failure details
   - **Memory optimization** for handling multiple large images

3. **📊 Enhanced Response Metadata**
   - **`images_uploaded`**: Total number of files received
   - **`images_processed`**: Successfully processed images
   - **`images_stored_s3`**: Successfully stored in S3
   - **`image_details`**: Array with filename, size, mime_type, and index per image
   - **Processing warnings**: For skipped/invalid images

2. **📝 Form Data API Migration**
   - **Breaking Change**: `/stream` endpoint now uses `multipart/form-data` instead of JSON
   - Enables file uploads while maintaining all existing functionality
   - Better support for mixed content (text + images)

3. **🔍 Enhanced MongoDB Atlas Vector Search Integration**
   - Automatic conversation context enhancement using semantic similarity
   - Intelligent retrieval of relevant past conversations
   - OpenAI ada-002 embeddings with local model fallback

4. **💾 Enhanced Conversation Persistence**
   - All chat interactions automatically saved to MongoDB
   - User-specific conversation history with session isolation  
   - Vector embeddings for semantic search capabilities

5. **📋 Updated Request Model**
   - **Breaking Change**: All requests now use form data format
   - `user_id` is required in all `/stream` requests
   - Optional `context`, `image_url`, and `image` fields added

6. **🏥 Enhanced Health Monitoring**
   - Detailed system status including MongoDB connection
   - Vector search availability indicators
   - Embedding model configuration status
   - Image processing capabilities reporting

### Migration Guide:

**If upgrading from v2.0 or earlier, update your requests from JSON to form data:**

```diff
- // Old JSON format
- const response = await fetch('/stream', {
-     method: 'POST',
-     headers: {
-         'Authorization': `Bearer ${token}`,
-         'Content-Type': 'application/json'
-     },
-     body: JSON.stringify({
-         prompt: "Your query here",
-         session_id: "your-session-id",
-         user_id: "your-user-id"
-     })
- });

+ // New form data format
+ const formData = new FormData();
+ formData.append('prompt', 'Your query here');
+ formData.append('session_id', 'your-session-id');
+ formData.append('user_id', 'your-user-id');
+ 
+ const response = await fetch('/stream', {
+     method: 'POST',
+     headers: {
+         'Authorization': `Bearer ${token}`
+         // Don't set Content-Type for FormData
+     },
+     body: formData
+ });
```

**Environment Variables to Add:**
```bash
# For enhanced vector search capabilities
OPENAI_API_KEY=sk-your-key-here  # Recommended
MONGODB_CONNECTION_STRING=mongodb+srv://...  # Required
```

## 🎨 Frontend Integration Guide

### Complete React Implementation Example

```jsx
import React, { useState, useRef } from 'react';

const GrovioChat = () => {
    const [messages, setMessages] = useState([]);
    const [prompt, setPrompt] = useState('');
    const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
    const [isStreaming, setIsStreaming] = useState(false);
    const [selectedImages, setSelectedImages] = useState([]); // Changed to array for multiple images
    const [maxImages, setMaxImages] = useState(10);
    const fileInputRef = useRef(null);
    
    const userId = 'your-user-id'; // Get from your auth system
    const gidToken = 'your-gid-token'; // Get from your token system

    const sendMessage = async () => {
        if (!prompt.trim() && selectedImages.length === 0) return;

        const userMessage = { role: 'user', content: prompt, images: selectedImages }; // Changed to images array
        setMessages(prev => [...prev, userMessage]);
        setIsStreaming(true);

        try {
            // Prepare form data
            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('session_id', sessionId);
            formData.append('user_id', userId);
            formData.append('max_images', maxImages.toString());
            
            // Add multiple images
            selectedImages.forEach(image => {
                formData.append('images', image);
            });

            // Make streaming request
            const response = await fetch('/stream', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${gidToken}`
                    // Don't set Content-Type - browser handles multipart/form-data
                },
                body: formData
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Handle streaming response
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let assistantMessage = { role: 'assistant', content: '' };
            
            setMessages(prev => [...prev, assistantMessage]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop(); // Keep incomplete line in buffer
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            handleStreamData(data, assistantMessage);
                        } catch (e) {
                            console.warn('Failed to parse SSE data:', line);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Streaming error:', error);
            setMessages(prev => [...prev, { 
                role: 'assistant', 
                content: `Error: ${error.message}` 
            }]);
        } finally {
            setIsStreaming(false);
            setPrompt('');
            setSelectedImages([]); // Clear images array
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleStreamData = (data, assistantMessage) => {
        switch(data.type) {
            case 'session_start':
                console.log('Session started:', data.session_id);
                break;
            case 'processing':
                console.log('Processing:', data.message);
                break;
            case 'image_uploaded':
                console.log(`Image uploaded: ${data.filename}`);
                break;
            case 'image_processed':
                console.log(`Image processed: ${data.filename} (${data.index}/${data.total || '?'})`);
                break;
            case 'warning':
                console.warn('Warning:', data.message);
                break;
            case 'content':
                assistantMessage.content = data.content;
                setMessages(prev => [...prev.slice(0, -1), { ...assistantMessage }]);
                // Log multimodal details
                if (data.multimodal) {
                    console.log(`Processed ${data.images_processed} images out of ${data.images_uploaded} uploaded`);
                }
                break;
            case 'complete':
                console.log('Stream complete');
                break;
            case 'error':
                console.error('Stream error:', data.message);
                assistantMessage.content = `Error: ${data.message}`;
                setMessages(prev => [...prev.slice(0, -1), { ...assistantMessage }]);
                break;
        }
    };

    const handleImageSelect = (event) => {
        const files = Array.from(event.target.files); // Get all selected files
        const validFiles = [];
        
        for (const file of files) {
            // Validate file type
            if (!file.type.startsWith('image/')) {
                alert(`${file.name} is not an image file`);
                continue;
            }
            // Validate file size (20MB limit)
            if (file.size > 20 * 1024 * 1024) {
                alert(`${file.name} is too large (must be < 20MB)`);
                continue;
            }
            validFiles.push(file);
        }
        
        // Limit total images
        const totalImages = selectedImages.length + validFiles.length;
        if (totalImages > maxImages) {
            const allowedCount = maxImages - selectedImages.length;
            alert(`Can only upload ${maxImages} images total. Adding first ${allowedCount} files.`);
            validFiles.splice(allowedCount);
        }
        
        setSelectedImages(prev => [...prev, ...validFiles]);
    };
    
    const removeImage = (index) => {
        setSelectedImages(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="grovio-chat">
            {/* Messages Display */}
            <div className="messages">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`message ${msg.role}`}>
                        <div className="content">
                            {msg.images && msg.images.length > 0 && (
                                <div className="message-images">
                                    {msg.images.map((image, imgIdx) => (
                                        <img 
                                            key={imgIdx}
                                            src={URL.createObjectURL(image)} 
                                            alt={`Upload ${imgIdx + 1}`} 
                                            className="message-image"
                                            title={image.name}
                                        />
                                    ))}
                                </div>
                            )}
                            <div className="text">{msg.content}</div>
                        </div>
                    </div>
                ))}
                {isStreaming && (
                    <div className="streaming-indicator">🤖 AI is analyzing your images...</div>
                )}
            </div>

            {/* Input Area */}
            <div className="input-area">
                {/* Multiple Image Previews */}
                {selectedImages.length > 0 && (
                    <div className="selected-images">
                        <div className="images-header">
                            <span>Selected Images ({selectedImages.length}/{maxImages})</span>
                            <button onClick={() => setSelectedImages([])}>Clear All</button>
                        </div>
                        <div className="images-grid">
                            {selectedImages.map((image, idx) => (
                                <div key={idx} className="selected-image">
                                    <img 
                                        src={URL.createObjectURL(image)} 
                                        alt={`Preview ${idx + 1}`} 
                                        className="preview-image"
                                        title={image.name}
                                    />
                                    <button onClick={() => removeImage(idx)}>✕</button>
                                    <div className="image-name">{image.name}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                
                <div className="input-row">
                    <input
                        type="text"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Ask about analytics, content creation, or upload images..."
                        onKeyPress={(e) => e.key === 'Enter' && !isStreaming && sendMessage()}
                        disabled={isStreaming}
                    />
                    
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageSelect}
                        accept="image/*"
                        multiple // Enable multiple file selection
                        style={{ display: 'none' }}
                    />
                    
                    <input
                        type="number"
                        value={maxImages}
                        onChange={(e) => setMaxImages(Math.max(1, Math.min(20, parseInt(e.target.value) || 10)))}
                        min="1"
                        max="20"
                        title="Max images"
                        disabled={isStreaming}
                        style={{ width: '60px' }}
                    />
                    
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isStreaming || selectedImages.length >= maxImages}
                        title={`Upload Images (${selectedImages.length}/${maxImages})`}
                    >
                        📷 ({selectedImages.length})
                    </button>
                    
                    <button 
                        onClick={sendMessage}
                        disabled={isStreaming || (!prompt.trim() && selectedImages.length === 0)}
                    >
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GrovioChat;
```

### Vue.js Implementation

```vue
<template>
  <div class="grovio-chat">
    <!-- Messages Display -->
    <div class="messages">
      <div 
        v-for="(msg, idx) in messages" 
        :key="idx" 
        :class="`message ${msg.role}`"
      >
        <div class="content">
          <img 
            v-if="msg.image" 
            :src="getImageUrl(msg.image)" 
            alt="User upload" 
            class="message-image"
          />
          <div class="text" v-html="msg.content"></div>
        </div>
      </div>
      <div v-if="isStreaming" class="streaming-indicator">
        🤖 AI is thinking...
      </div>
    </div>

    <!-- Input Area -->
    <div class="input-area">
      <div v-if="selectedImage" class="selected-image">
        <img 
          :src="getImageUrl(selectedImage)" 
          alt="Selected" 
          class="preview-image"
        />
        <button @click="selectedImage = null">✕</button>
      </div>
      
      <div class="input-row">
        <input
          v-model="prompt"
          type="text"
          placeholder="Ask about analytics, content creation, or upload an image..."
          @keypress.enter="!isStreaming && sendMessage()"
          :disabled="isStreaming"
        />
        
        <input
          ref="fileInput"
          type="file"
          @change="handleImageSelect"
          accept="image/*"
          style="display: none"
        />
        
        <button 
          @click="$refs.fileInput.click()"
          :disabled="isStreaming"
          title="Upload Image"
        >
          📷
        </button>
        
        <button 
          @click="sendMessage"
          :disabled="isStreaming || (!prompt.trim() && !selectedImage)"
        >
          Send
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'GrovioChat',
  data() {
    return {
      messages: [],
      prompt: '',
      sessionId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      isStreaming: false,
      selectedImage: null,
      userId: 'your-user-id', // Get from your auth system
      gidToken: 'your-gid-token' // Get from your token system
    };
  },
  methods: {
    async sendMessage() {
      if (!this.prompt.trim() && !this.selectedImage) return;

      const userMessage = { 
        role: 'user', 
        content: this.prompt, 
        image: this.selectedImage 
      };
      this.messages.push(userMessage);
      this.isStreaming = true;

      try {
        // Prepare form data
        const formData = new FormData();
        formData.append('prompt', this.prompt);
        formData.append('session_id', this.sessionId);
        formData.append('user_id', this.userId);
        
        if (this.selectedImage) {
          formData.append('image', this.selectedImage);
        }

        // Make streaming request
        const response = await fetch('/stream', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.gidToken}`
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Handle streaming response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let assistantMessage = { role: 'assistant', content: '' };
        
        this.messages.push(assistantMessage);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop();
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                this.handleStreamData(data, assistantMessage);
              } catch (e) {
                console.warn('Failed to parse SSE data:', line);
              }
            }
          }
        }
      } catch (error) {
        console.error('Streaming error:', error);
        this.messages.push({ 
          role: 'assistant', 
          content: `Error: ${error.message}` 
        });
      } finally {
        this.isStreaming = false;
        this.prompt = '';
        this.selectedImage = null;
      }
    },

    handleStreamData(data, assistantMessage) {
      switch(data.type) {
        case 'session_start':
          console.log('Session started:', data.session_id);
          break;
        case 'content':
          assistantMessage.content = data.content;
          this.$forceUpdate(); // Force reactivity update
          break;
        case 'complete':
          console.log('Stream complete');
          break;
        case 'error':
          console.error('Stream error:', data.message);
          assistantMessage.content = `Error: ${data.message}`;
          this.$forceUpdate();
          break;
      }
    },

    handleImageSelect(event) {
      const file = event.target.files[0];
      if (file) {
        if (!file.type.startsWith('image/')) {
          alert('Please select an image file');
          return;
        }
        if (file.size > 20 * 1024 * 1024) {
          alert('Image must be smaller than 20MB');
          return;
        }
        this.selectedImage = file;
      }
    },

    getImageUrl(file) {
      return URL.createObjectURL(file);
    }
  }
};
</script>
```

### Vanilla JavaScript Implementation

```javascript
class GrovioChat {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.userId = options.userId || 'default-user';
        this.gidToken = options.gidToken || '';
        this.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.messages = [];
        this.isStreaming = false;
        this.selectedImage = null;
        
        this.init();
    }

    init() {
        this.container.innerHTML = `
            <div class="grovio-chat">
                <div class="messages" id="messages"></div>
                <div class="input-area">
                    <div class="selected-image" id="selectedImagePreview" style="display: none;">
                        <img id="previewImg" class="preview-image" />
                        <button onclick="grovioChat.clearImage()">✕</button>
                    </div>
                    <div class="input-row">
                        <input 
                            type="text" 
                            id="promptInput" 
                            placeholder="Ask about analytics, content creation, or upload an image..."
                        />
                        <input 
                            type="file" 
                            id="fileInput" 
                            accept="image/*" 
                            style="display: none"
                            onchange="grovioChat.handleImageSelect(this)"
                        />
                        <button onclick="document.getElementById('fileInput').click()">📷</button>
                        <button onclick="grovioChat.sendMessage()">Send</button>
                    </div>
                </div>
            </div>
        `;

        // Add enter key handler
        document.getElementById('promptInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !this.isStreaming) {
                this.sendMessage();
            }
        });
    }

    async sendMessage() {
        const promptInput = document.getElementById('promptInput');
        const prompt = promptInput.value.trim();
        
        if (!prompt && !this.selectedImage) return;

        // Add user message
        this.addMessage('user', prompt, this.selectedImage);
        
        this.isStreaming = true;
        this.updateUI();

        try {
            // Prepare form data
            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('session_id', this.sessionId);
            formData.append('user_id', this.userId);
            
            if (this.selectedImage) {
                formData.append('image', this.selectedImage);
            }

            // Make streaming request
            const response = await fetch('/stream', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.gidToken}`
                },
                body: formData
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Handle streaming response
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            
            // Add assistant message placeholder
            const assistantMessageId = this.addMessage('assistant', '');

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop();
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            this.handleStreamData(data, assistantMessageId);
                        } catch (e) {
                            console.warn('Failed to parse SSE data:', line);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Streaming error:', error);
            this.addMessage('assistant', `Error: ${error.message}`);
        } finally {
            this.isStreaming = false;
            promptInput.value = '';
            this.clearImage();
            this.updateUI();
        }
    }

    handleStreamData(data, messageId) {
        switch(data.type) {
            case 'session_start':
                console.log('Session started:', data.session_id);
                break;
            case 'content':
                this.updateMessage(messageId, data.content);
                break;
            case 'complete':
                console.log('Stream complete');
                break;
            case 'error':
                console.error('Stream error:', data.message);
                this.updateMessage(messageId, `Error: ${data.message}`);
                break;
        }
    }

    addMessage(role, content, image = null) {
        const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const message = { id: messageId, role, content, image };
        this.messages.push(message);
        
        const messagesContainer = document.getElementById('messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        messageDiv.id = messageId;
        
        let imageHtml = '';
        if (image) {
            imageHtml = `<img src="${URL.createObjectURL(image)}" class="message-image" alt="User upload" />`;
        }
        
        messageDiv.innerHTML = `
            <div class="content">
                ${imageHtml}
                <div class="text">${content}</div>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        return messageId;
    }

    updateMessage(messageId, content) {
        const messageElement = document.getElementById(messageId);
        if (messageElement) {
            const textElement = messageElement.querySelector('.text');
            if (textElement) {
                textElement.innerHTML = content;
            }
        }
    }

    handleImageSelect(input) {
        const file = input.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                alert('Please select an image file');
                return;
            }
            if (file.size > 20 * 1024 * 1024) {
                alert('Image must be smaller than 20MB');
                return;
            }
            this.selectedImage = file;
            this.showImagePreview();
        }
    }

    showImagePreview() {
        const preview = document.getElementById('selectedImagePreview');
        const img = document.getElementById('previewImg');
        
        if (this.selectedImage) {
            img.src = URL.createObjectURL(this.selectedImage);
            preview.style.display = 'block';
        }
    }

    clearImage() {
        this.selectedImage = null;
        document.getElementById('selectedImagePreview').style.display = 'none';
        document.getElementById('fileInput').value = '';
    }

    updateUI() {
        const promptInput = document.getElementById('promptInput');
        const buttons = this.container.querySelectorAll('button');
        
        if (this.isStreaming) {
            promptInput.disabled = true;
            buttons.forEach(btn => btn.disabled = true);
        } else {
            promptInput.disabled = false;
            buttons.forEach(btn => btn.disabled = false);
        }
    }
}

// Usage
const grovioChat = new GrovioChat('chat-container', {
    userId: 'your-user-id',
    gidToken: 'your-gid-token'
});
```

### Essential CSS Styles

```css
.grovio-chat {
    display: flex;
    flex-direction: column;
    height: 600px;
    border: 1px solid #ddd;
    border-radius: 8px;
    overflow: hidden;
}

.messages {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    background: #f9f9f9;
}

.message {
    margin-bottom: 15px;
    display: flex;
}

.message.user {
    justify-content: flex-end;
}

.message.assistant {
    justify-content: flex-start;
}

.message .content {
    max-width: 70%;
    padding: 12px 16px;
    border-radius: 18px;
    word-wrap: break-word;
}

.message.user .content {
    background: #007bff;
    color: white;
}

.message.assistant .content {
    background: white;
    border: 1px solid #e0e0e0;
}

.message-images {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
}

.message-image, .preview-image {
    max-width: 150px;
    max-height: 150px;
    border-radius: 8px;
    object-fit: cover;
}

.selected-images {
    margin-bottom: 15px;
    padding: 15px;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    background: #f9f9f9;
}

.images-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    font-weight: bold;
}

.images-header button {
    background: #dc3545;
    color: white;
    border: none;
    padding: 4px 8px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
}

.images-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.input-area {
    padding: 20px;
    border-top: 1px solid #ddd;
    background: white;
}

.selected-image {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: white;
    border-radius: 8px;
    padding: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.selected-image button {
    position: absolute;
    top: 2px;
    right: 2px;
    background: rgba(0,0,0,0.7);
    color: white;
    border: none;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    cursor: pointer;
    font-size: 12px;
}

.image-name {
    font-size: 10px;
    color: #666;
    margin-top: 4px;
    text-align: center;
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.input-row {
    display: flex;
    gap: 10px;
    align-items: center;
}

.input-row input[type="text"] {
    flex: 1;
    padding: 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    font-size: 14px;
}

.input-row button {
    padding: 12px 16px;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
}

.input-row button:disabled {
    background: #ccc;
    cursor: not-allowed;
}

.streaming-indicator {
    text-align: center;
    color: #666;
    font-style: italic;
    padding: 10px;
}
```

### Key Frontend Best Practices

1. **Error Handling**: Always wrap API calls in try-catch blocks
2. **File Validation**: Check file type and size before upload
3. **UI Feedback**: Show loading states during streaming
4. **Memory Management**: Clean up object URLs for images
5. **Session Management**: Generate unique session IDs per conversation
6. **Authentication**: Securely store and pass GID tokens
7. **Responsive Design**: Ensure chat works on mobile devices
8. **Accessibility**: Add proper ARIA labels and keyboard navigation

---

This enhanced API provides all the power of the GrovioAI agent ecosystem with intelligent context awareness, conversation persistence, multimodal capabilities, and maximum developer control!