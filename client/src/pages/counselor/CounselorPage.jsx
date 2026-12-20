import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  Cpu,
  ExternalLink,
  Globe,
  MessageSquarePlus,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GUEST_SESSION_KEY, http } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { useVoiceCounselor } from '../../hooks/useVoiceCounselor';

const STARTER_PROMPTS = [
  'I just passed Class 10 and want low-budget technical career options. What should I consider?',
  'Compare Software Engineering vs Data Science after 12th PCM with pros and cons.',
  'Create a step-by-step career roadmap for Chartered Accountancy (CA) after 12th.',
  'Give me the official website of Rajasthan Technical University or NIMCET.',
];

function sanitizeHttpUrl(rawUrl) {
  try {
    const cleaned = String(rawUrl || '').trim();
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function renderInlineMarkdown(text, isUser) {
  // Matches: [label](url) | **bold** | `code` | bare https://... URL
  const tokenRegex = /(\[[^\]\n]+\]\([^)\s\n]+\)|\*\*[^*\n]+\*\*|`[^`\n]+`|https?:\/\/[^\s<>)"]+)/g;
  const segments = String(text || '').split(tokenRegex);

  return segments.map((segment, idx) => {
    if (!segment) return null;

    // 1. Markdown hyperlink: [label](url)
    const mdLinkMatch = segment.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (mdLinkMatch) {
      const label = mdLinkMatch[1].trim();
      const safeUrl = sanitizeHttpUrl(mdLinkMatch[2]);
      if (!safeUrl) {
        return <span key={idx}>{label}</span>;
      }

      const isOfficialButton =
        !isUser && /^(visit\s+official|register\s+on\s+official|apply\s+on\s+official)/i.test(label);
      if (isOfficialButton) {
        return (
          <a
            key={idx}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="orbiz-btn-primary mt-1.5 inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold no-underline"
          >
            {label}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        );
      }

      return (
        <a
          key={idx}
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 font-semibold underline underline-offset-2 ${
            isUser ? 'text-white hover:text-indigo-100' : 'text-[#5B52F6] hover:text-[#4338CA]'
          }`}
        >
          {label}
          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      );
    }

    // 2. Bold: **text**
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return <strong key={idx}>{segment.slice(2, -2)}</strong>;
    }

    // 3. Inline code: `code`
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length > 2) {
      return (
        <code
          key={idx}
          className={`rounded px-1.5 py-0.5 font-mono text-xs ${
            isUser ? 'bg-white/20 text-white' : 'bg-[#EEF0FA] text-[#4C43E8]'
          }`}
        >
          {segment.slice(1, -1)}
        </code>
      );
    }

    // 4. Bare URL fallback: https://...
    if (/^https?:\/\//i.test(segment)) {
      const trailingPunctMatch = segment.match(/^(.*?)([.,;!?]+)$/);
      const urlPart = trailingPunctMatch ? trailingPunctMatch[1] : segment;
      const trailing = trailingPunctMatch ? trailingPunctMatch[2] : '';
      const safeUrl = sanitizeHttpUrl(urlPart);
      if (!safeUrl) return segment;

      return (
        <span key={idx}>
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 font-semibold underline underline-offset-2 ${
              isUser ? 'text-white hover:text-indigo-100' : 'text-[#5B52F6] hover:text-[#4338CA]'
            }`}
          >
            {urlPart}
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          {trailing}
        </span>
      );
    }

    return <span key={idx}>{segment}</span>;
  });
}

function FormattedMessage({ content, isUser }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^-{3,}$/.test(trimmed)) {
          return <hr key={i} className="my-2 border-slate-200" />;
        }

        // Headings: # / ## / ###
        const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <h4 key={i} className="font-display pt-1 text-sm font-bold">
              {renderInlineMarkdown(headingMatch[1], isUser)}
            </h4>
          );
        }

        // Bullet lists: - or *
        const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              <span>{renderInlineMarkdown(bulletMatch[1], isUser)}</span>
            </div>
          );
        }

        // Numbered lists: 1. ...
        const orderedMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (orderedMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="font-semibold opacity-80">{orderedMatch[1]}</span>
              <span>{renderInlineMarkdown(orderedMatch[2], isUser)}</span>
            </div>
          );
        }

        return <p key={i}>{renderInlineMarkdown(trimmed, isUser)}</p>;
      })}
    </div>
  );
}

export default function CounselorPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic') || '';

  const [status, setStatus] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [memoryContext, setMemoryContext] = useState({});
  const [language, setLanguage] = useState(user?.profile?.preferredLanguage || 'English');
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [input, setInput] = useState(
    topicParam
      ? `I want to explore ${topicParam}. Based on my background, is it a good fit and what is the roadmap?`
      : ''
  );
  const [sending, setSending] = useState(false);
  const [reindexing, setReindexing] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);

  const handleVoiceTranscript = useCallback((spokenText) => {
    setInput((prev) => (prev ? `${prev} ${spokenText}` : spokenText));
  }, []);

  const {
    speechSupported,
    ttsSupported,
    isListening,
    interimText,
    voiceError,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceCounselor({
    language,
    onTranscriptFinal: handleVoiceTranscript,
  });

  const loadStatusAndSessions = useCallback(async () => {
    try {
      const [statusRes, sessionsRes] = await Promise.all([
        http.get('/counselor/status'),
        http.get('/counselor/sessions'),
      ]);
      setStatus(statusRes.data);
      setSessions(sessionsRes.data.sessions || []);
    } catch {
      // ignore initial status fetch errors
    }
  }, []);

  useEffect(() => {
    loadStatusAndSessions();
  }, [loadStatusAndSessions, user]);

  useEffect(() => {
    if (user?.profile?.preferredLanguage) {
      setLanguage(user.profile.preferredLanguage);
    }
  }, [user?.profile?.preferredLanguage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const openSession = async (sessionId) => {
    setError('');
    try {
      const { data } = await http.get(`/counselor/sessions/${sessionId}`);
      setActiveSessionId(data.session._id);
      setMessages(data.session.messages || []);
      setMemoryContext(data.session.memoryContext || {});
    } catch (err) {
      setError(err.message);
    }
  };

  const startNewSession = () => {
    setActiveSessionId('');
    setMessages([]);
    setMemoryContext(user?.profile || {});
    setError('');
    stopSpeaking();
  };

  const handleDeleteSession = async (sessionId, e) => {
    e.stopPropagation();
    try {
      await http.delete(`/counselor/sessions/${sessionId}`);
      setSessions((prev) => prev.filter((s) => s._id !== sessionId));
      if (activeSessionId === sessionId) {
        startNewSession();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    try {
      await http.post('/counselor/reindex');
      await loadStatusAndSessions();
    } catch (err) {
      setError(err.message);
    } finally {
      setReindexing(false);
    }
  };

  const sendMessage = async (textOverride) => {
    const textToSend = (textOverride !== undefined ? textOverride : input).trim();
    if (!textToSend || sending) return;

    if (isListening) stopListening();
    setError('');
    setSending(true);
    if (textOverride === undefined) setInput('');

    const optimisticUserMsg = { role: 'user', content: textToSend, sources: [] };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const { data } = await http.post('/counselor/chat', {
        message: textToSend,
        sessionId: activeSessionId || undefined,
        contextOverrides: { preferredLanguage: language },
      });

      if (data.guestSessionToken) {
        localStorage.setItem(GUEST_SESSION_KEY, data.guestSessionToken);
      }

      setActiveSessionId(data.sessionId);
      setMemoryContext(data.memoryContext || {});

      const assistantMsg = {
        role: 'assistant',
        content: data.reply,
        sources: data.sources || [],
        aiAvailable: data.aiAvailable,
        webSearchUsed: Boolean(data.webSearchUsed),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (autoSpeak && ttsSupported) {
        speak(data.reply);
      }

      loadStatusAndSessions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const aiReachable = Boolean(status?.ai?.reachable);
  const aiConfigured = Boolean(status?.ai?.configured);
  const tavilyConfigured = Boolean(status?.webSearch?.configured);

  return (
    <div className="bg-[#F7F8FC] pb-10">
      {/* Dark Top Strip */}
      <div className="orbiz-dark-mesh pb-12 pt-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs font-medium text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-[#8B84FF]" />
                LangGraph.js • Groq Qwen • Verified RAG
              </span>
              <h1 className="font-display mt-2.5 text-2xl font-semibold text-white sm:text-3xl">
                AI Career Counselor
              </h1>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-400">
              Ask in English, Hindi, or Hinglish via text or voice. Generates tailored 10-step
              roadmaps grounded in verified institutional links.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Dark Orbiz Rail */}
          <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
            <button
              type="button"
              onClick={startNewSession}
              className="orbiz-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New Counseling Session
            </button>

            {/* AI & RAG Status Card */}
            <div className="rounded-3xl border border-white/10 bg-[#0D0E14] p-5 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-display flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Cpu className="h-4 w-4 text-[#8B84FF]" />
                  AI &amp; RAG Engine
                </h2>
                <button
                  type="button"
                  onClick={handleReindex}
                  disabled={reindexing}
                  title="Reindex Knowledge Base"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${reindexing ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Groq AI</span>
                  <span
                    className={`truncate rounded-full px-2.5 py-0.5 font-semibold ${
                      aiReachable
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {aiReachable
                      ? status.ai.configuredModel
                      : aiConfigured
                      ? 'Check Key / Net'
                      : 'Key Not Set'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Verified KB</span>
                  <span className="font-mono text-[11px] font-medium text-slate-200">
                    {status?.knowledgeBase?.totalChunks || 0} docs ({status?.knowledgeBase?.retrievalMode || 'keyword'})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Web Search</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      tavilyConfigured
                        ? 'bg-[#5B52F6]/25 text-[#B3AEFF]'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {tavilyConfigured ? 'Tavily Auto' : 'Optional'}
                  </span>
                </div>
                {!aiReachable && (
                  <p className="rounded-2xl border border-white/10 bg-white/5 p-3 text-[11px] leading-relaxed text-slate-300">
                    {status?.ai?.error || 'Add GROQ_API_KEY in server/.env and restart the backend.'}
                  </p>
                )}
              </div>
            </div>

            {/* Remembered User Context */}
            <div className="rounded-3xl border border-[#E5E7F0] bg-white p-5 shadow-xs">
              <h2 className="font-display flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <ShieldCheck className="h-4 w-4 text-[#5B52F6]" />
                Remembered Context
              </h2>
              <dl className="mt-3.5 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Stage</dt>
                  <dd className="font-semibold text-slate-800">
                    {memoryContext.educationStage || user?.profile?.educationStage || 'Not set'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Qualification</dt>
                  <dd className="text-right font-semibold text-slate-800">
                    {memoryContext.currentQualification || user?.profile?.currentQualification || 'Not set'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Budget</dt>
                  <dd className="text-right font-semibold text-slate-800">
                    {memoryContext.budgetConstraint || user?.profile?.budgetConstraint || 'Not set'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Language</dt>
                  <dd className="font-semibold text-[#5B52F6]">{language}</dd>
                </div>
              </dl>
            </div>

            {/* Past Sessions */}
            <div className="rounded-3xl border border-[#E5E7F0] bg-white p-5 shadow-xs">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                Recent Sessions ({sessions.length})
              </h2>
              {sessions.length === 0 ? (
                <p className="mt-2.5 text-xs text-slate-500">No previous chats yet.</p>
              ) : (
                <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                  {sessions.map((s) => (
                    <li
                      key={s._id}
                      onClick={() => openSession(s._id)}
                      className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                        activeSessionId === s._id
                          ? 'bg-[#5B52F6]/10 font-semibold text-[#5B52F6]'
                          : 'text-slate-700 hover:bg-[#F5F6FA]'
                      }`}
                    >
                      <span className="truncate">{s.title}</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(s._id, e)}
                        className="text-slate-400 opacity-0 transition hover:text-rose-600 group-hover:opacity-100"
                        title="Delete session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Main Chat Interface */}
          <section className="flex h-[76vh] flex-col overflow-hidden rounded-3xl border border-[#E5E7F0] bg-white shadow-[0_20px_50px_-20px_rgba(13,14,20,0.12)] lg:col-span-8 xl:col-span-9">
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEEF5] bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="orbiz-icon-3d flex h-10 w-10 items-center justify-center rounded-xl text-white">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Career Guidance Assistant
                  </h2>
                  <p className="text-xs text-slate-500">
                    Text &amp; Voice • Remembers context across turns
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="rounded-full border border-[#E2E5F0] bg-[#F7F8FC] px-3.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#5B52F6] focus:outline-none"
                  aria-label="Preferred language"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                  <option value="Hinglish">Hinglish</option>
                </select>

                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isSpeaking) stopSpeaking();
                      setAutoSpeak((prev) => !prev);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      autoSpeak
                        ? 'border-[#5B52F6]/30 bg-[#5B52F6]/10 text-[#5B52F6]'
                        : 'border-[#E2E5F0] bg-white text-slate-600 hover:bg-[#F7F8FC]'
                    }`}
                  >
                    {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                    {autoSpeak ? 'Auto-Voice On' : 'Voice Off'}
                  </button>
                )}
              </div>
            </div>

            {/* Messages Area */}
            <div className="orbiz-dot-grid flex-1 space-y-4 overflow-y-auto px-5 py-6">
              {messages.length === 0 ? (
                <div className="mx-auto max-w-2xl rounded-3xl border border-[#E5E7F0] bg-white p-8 text-center shadow-xs">
                  <div className="orbiz-brand-tile mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="font-display mt-4 text-xl font-bold text-slate-900">
                    Start Your Career Conversation
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Share your education level, interests, budget, or location—or pick a quick
                    prompt below. You can also speak using the mic.
                  </p>

                  <div className="mt-6 grid gap-3 text-left sm:grid-cols-2">
                    {STARTER_PROMPTS.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-2xl border border-[#E5E7F0] bg-[#F9FAFD] p-3.5 text-xs font-medium text-slate-700 transition hover:border-[#5B52F6]/50 hover:bg-white hover:shadow-xs"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="orbiz-icon-3d mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3.5 sm:max-w-[75%] ${
                          isUser
                            ? 'bg-gradient-to-br from-[#675EFF] to-[#5147EE] text-white shadow-sm'
                            : 'border border-[#E5E7F0] bg-white text-slate-800 shadow-xs'
                        }`}
                      >
                        <FormattedMessage content={msg.content} isUser={isUser} />

                        {!isUser && msg.sources?.length > 0 && (() => {
                          const allOfficialVerified = msg.sources.every((s) =>
                            String(s.authority || '').startsWith('Verified Official')
                          );
                          const hasGeneralWeb = msg.sources.some((s) =>
                            String(s.authority || '').includes('Live Web Search')
                          );
                          const sourceHeading = allOfficialVerified
                            ? 'Official Verified Source'
                            : hasGeneralWeb
                            ? 'Sources Referenced'
                            : 'Career Knowledge Sources';

                          return (
                            <div className="mt-3 border-t border-slate-100 pt-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {sourceHeading}
                                </p>
                                {msg.webSearchUsed && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#5B52F6]/10 px-2 py-0.5 text-[10px] font-semibold text-[#5B52F6]">
                                    <Globe className="h-2.5 w-2.5" />
                                    Live Web Search Used
                                  </span>
                                )}
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {msg.sources.map((src, sIdx) => {
                                  const safeSourceUrl = sanitizeHttpUrl(src.url);
                                  return safeSourceUrl ? (
                                    <a
                                      key={sIdx}
                                      href={safeSourceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-full border border-[#5B52F6]/20 bg-[#5B52F6]/6 px-2.5 py-1 text-[11px] font-semibold text-[#5B52F6] hover:bg-[#5B52F6]/12"
                                    >
                                      {src.title}
                                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </a>
                                  ) : (
                                    <span
                                      key={sIdx}
                                      className="rounded-full border border-[#E5E7F0] bg-[#F7F8FC] px-2.5 py-1 text-[11px] text-slate-600"
                                    >
                                      {src.title}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}

                        {!isUser && ttsSupported && (
                          <div className="mt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => (isSpeaking ? stopSpeaking() : speak(msg.content))}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-[#5B52F6]"
                            >
                              <Volume2 className="h-3 w-3" />
                              {isSpeaking ? 'Stop Audio' : 'Listen'}
                            </button>
                          </div>
                        )}
                      </div>

                      {isUser && (
                        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="orbiz-icon-3d flex h-8 w-8 items-center justify-center rounded-xl text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl border border-[#E5E7F0] bg-white px-4 py-3 text-xs font-medium text-slate-500 shadow-xs">
                    Retrieving verified knowledge base &amp; crafting guidance...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Errors / Interim Voice Indicator */}
            {(error || voiceError || isListening) && (
              <div className="border-t border-[#ECEEF5] bg-[#F9FAFD] px-5 py-2 text-xs">
                {isListening && (
                  <p className="font-semibold text-[#5B52F6]">
                    Listening ({language})...{' '}
                    {interimText && <span className="italic">&ldquo;{interimText}&rdquo;</span>}
                  </p>
                )}
                {voiceError && <p className="text-rose-600">{voiceError}</p>}
                {error && <p className="text-rose-600">{error}</p>}
              </div>
            )}

            {/* Input Bar */}
            <div className="border-t border-[#ECEEF5] bg-white p-4">
              <div className="flex items-end gap-2.5">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    title={isListening ? 'Stop voice input' : 'Speak your question'}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${
                      isListening
                        ? 'animate-pulse border-rose-300 bg-rose-600 text-white'
                        : 'border-[#E2E5F0] bg-[#F7F8FC] text-slate-700 hover:border-[#5B52F6]/40 hover:bg-white'
                    }`}
                  >
                    {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </button>
                )}

                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about careers after 10th/12th, exams, roadmaps, or speak via mic..."
                  className="max-h-32 min-h-[44px] flex-1 resize-none rounded-2xl border border-[#E2E5F0] bg-[#F9FAFD] px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
                />

                <button
                  type="button"
                  disabled={sending || !input.trim()}
                  onClick={() => sendMessage()}
                  className="orbiz-btn-primary flex h-11 shrink-0 items-center gap-1.5 px-5 text-xs font-semibold disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
