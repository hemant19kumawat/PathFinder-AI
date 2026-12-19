# PathFinder AI — Career Explorer & AI Career Counselor

Full-stack MERN web application with a structured **Career Explorer** and a **LangGraph.js + Groq AI (Qwen) + RAG + Optional Tavily Search** AI Career Counselor supporting text and voice interaction in English, Hindi, and Hinglish.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons, Web Speech API (STT/TTS)
- **Backend**: Node.js (ESM), Express.js, MongoDB + Mongoose, JWT Authentication (`bcryptjs`, `jsonwebtoken`)
- **AI & Search**: LangGraph.js (`@langchain/langgraph`), Groq SDK (`groq-sdk` with configurable Qwen model `qwen/qwen3.8-27b`), MongoDB RAG (`KnowledgeChunk`), optional live Tavily Search (`TAVILY_API_KEY`)

## Setup & Running Locally

### 1. Prerequisites
- Node.js 20+
- Local MongoDB running on `mongodb://127.0.0.1:27017`
- Groq API key (from [console.groq.com](https://console.groq.com))
- Optional: Tavily API key (from [tavily.com](https://tavily.com)) for live internet updates

### 2. Configure API Keys (`server/.env`)
Open `server/.env` and replace the placeholder keys:
```env
GROQ_API_KEY=your_actual_groq_api_key
GROQ_MODEL=qwen/qwen3.8-27b

# Optional: only needed for live web search on current exam/admission updates
TAVILY_API_KEY=your_actual_tavily_api_key
```

### 3. Backend Setup
```bash
cd server
npm install
npm run seed      # Seeds 15 verified career pathways
npm run seed:kb   # Builds verified RAG knowledge chunks in MongoDB
npm run dev       # Starts Express API on http://localhost:5000
```

### 4. Frontend Setup
```bash
cd client
npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```
