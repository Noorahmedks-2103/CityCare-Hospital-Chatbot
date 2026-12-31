import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bot, Mic, Plus, Send, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import { request, useData } from './api'

type Msg = { role: 'user' | 'assistant'; content: string; time: string; error?: boolean; rating?: 1 | -1 }
const Speech = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
const followUps = (t: string) => /dr\.|doctor/i.test(t) ? ['What is the consultation fee?', 'Which days are they available?']
  : /test|laboratory|fasting/i.test(t) ? ['How should I prepare for it?', 'When will the report be ready?']
  : /insurance|cashless/i.test(t) ? ['Which documents are required?', 'What are the insurance desk timings?']
  : /opd|timing/i.test(t) ? ['How does registration work?', 'What is the walk-in policy?'] : []
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const prompts = ['List all hospital departments.', 'Find a cardiologist.', 'Show doctor consultation fees.', 'What are the OPD timings?', 'Which laboratory tests are available?', 'Explain hospital facilities.', 'What are the insurance policies?']

type Conv = { id: string; title: string; messages: Msg[] }
const KEY = 'citycare-chats'
const load = (): Conv[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

export function useChat() {
  const [chats, setChats] = useState<Conv[]>(load)
  const [active, setActive] = useState<string | null>(() => chats[0]?.id ?? null)
  const [pending, setPending] = useState<string[]>([])
  const messages = chats.find(c => c.id === active)?.messages ?? []
  const busy = active !== null && pending.includes(active)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(chats)) } catch { /* storage blocked or full */ } }, [chats])

  async function send(text: string) {
    const message = text.trim()
    if (!message || busy) return
    const id = active ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
    const history = messages.filter(m => !m.error).slice(-8).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }))
    const question: Msg = { role: 'user', content: message, time: now() }
    setChats(all => {
      const old = all.find(c => c.id === id)
      return [{ id, title: old?.title ?? message.slice(0, 40), messages: [...(old?.messages ?? []), question] }, ...all.filter(c => c.id !== id)]
    })
    setActive(id)
    setPending(p => [...p, id])
    let reply: Msg
    try {
      const r = await request<{ response: string }>('chat', { message, history })
      reply = { role: 'assistant', content: r.response, time: now() }
    } catch (e) {
      reply = { role: 'assistant', content: (e instanceof Error && e.message !== 'Failed to fetch' && e.message) || 'I couldn’t reach the server. Check that the API is running, then send your question again.', time: now(), error: true }
    }
    // The reply goes to the chat that asked, even if another one is open now.
    setChats(all => all.map(c => c.id === id ? { ...c, messages: [...c.messages, reply] } : c))
    setPending(p => p.filter(x => x !== id))
  }
  const remove = (id: string) => {
    setChats(all => all.filter(c => c.id !== id))
    if (id === active) setActive(null)
  }
  const rate = (index: number, rating: 1 | -1) => setChats(all => all.map(c => c.id !== active ? c : { ...c, messages: c.messages.map((m, i) => i === index ? { ...m, rating: m.rating === rating ? undefined : rating } : m) }))
  return { rate, chats, active, messages, busy, send, remove, open: setActive, newChat: () => setActive(null) }
}

export default function Chat({ chats, active, messages, busy, send, remove, open, newChat, rate }: ReturnType<typeof useChat>) {
  const [showHistory, setShowHistory] = useState(false)
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false), [voiceError, setVoiceError] = useState('')
  const listen = () => {
    const r = new Speech()
    r.lang = 'en-IN'
    r.onresult = (e: any) => setText(t => `${t} ${e.results[0][0].transcript}`.trim().slice(0, 500))
    r.onerror = () => setVoiceError('Voice input didn’t work. Check microphone permission or type your question.')
    r.onend = () => setListening(false)
    setVoiceError(''); setListening(true); r.start()
  }
  const last = messages[messages.length - 1]
  const next = !busy && last?.role === 'assistant' && !last.error ? followUps(last.content) : []
  const end = useRef<HTMLDivElement>(null)
  const { data, error } = useData('health')
  const status = error ? 'API offline' : !data ? 'Checking connection' : !data.mcp_reachable ? 'Hospital data server offline' : !data.groq_key_set ? 'Groq key missing' : 'Services ready'
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [messages, busy])
  const submit = () => { if (!busy && text.trim()) { send(text); setText('') } }
  return (
    <div className="flex flex-col md:flex-row gap-3 h-[calc(100dvh-11.5rem)] lg:h-[calc(100dvh-6rem)]">
    <nav aria-label="Chat history" className={`card p-3! overflow-y-auto md:block md:w-60 shrink-0 ${showHistory ? 'flex-1' : 'hidden'}`}>
      <div className="flex justify-between mb-2"><h3>Chat history</h3><button className="md:hidden text-sm" onClick={() => setShowHistory(false)}>Back to chat</button></div>
      {!chats.length && <p className="muted text-sm">Your conversations will appear here.</p>}
      {chats.map(c => (
        <div key={c.id} className={`flex items-center gap-1 rounded-lg ${c.id === active ? 'bg-teal-700 text-white' : ''}`}>
          <button className="flex-1 min-w-0 truncate text-left p-2 text-sm" aria-current={c.id === active || undefined} onClick={() => { open(c.id); setShowHistory(false) }}>{c.title}</button>
          <button className="p-2" aria-label={`Delete chat: ${c.title}`} onClick={() => remove(c.id)}><Trash2 size={15} /></button>
        </div>
      ))}
    </nav>
    <div className={`card flex-col flex-1 min-w-0 min-h-0 ${showHistory ? 'hidden md:flex' : 'flex'}`}>
      <div className="flex flex-wrap justify-between gap-2 text-sm muted">
        <span role="status">{status}</span>
        <span className="flex gap-3">
          <button className="md:hidden" onClick={() => setShowHistory(true)}>History</button>
          <button className="flex gap-1 items-center" onClick={() => { newChat(); setText(''); setShowHistory(false) }}><Plus size={15} />New chat</button>
        </span>
      </div>
      <div className="flex-1 overflow-y-auto py-4 space-y-3" aria-live="polite">
        {[{ role: 'assistant', content: 'Hello. Ask me about CityCare’s doctors, departments, tests, timings or policies.', time: '' } as Msg, ...messages].map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && <Bot className="shrink-0 text-[var(--blue)]" />}
            <div className={`max-w-[85%] rounded-2xl px-4 py-2 break-words ${m.role === 'user' ? 'bg-teal-700 text-white whitespace-pre-wrap' : 'border border-[var(--line)]'} ${m.error ? 'border-red-500!' : ''}`}>
              <div className="md">{m.role === 'user' ? m.content : <Markdown remarkPlugins={[gfm]}>{m.content}</Markdown>}</div>
              <small className="opacity-70">{m.time}</small>
              {i > 0 && m.role === 'assistant' && !m.error && <span className="inline-flex gap-1 ml-3">{([[1, ThumbsUp, 'Helpful'], [-1, ThumbsDown, 'Not helpful']] as const).map(([v, Icon, name]) => <button key={v} className={`p-1 rounded ${m.rating === v ? 'bg-teal-700 text-white' : ''}`} aria-label={name} aria-pressed={m.rating === v} onClick={() => rate(i - 1, v)}><Icon size={14} /></button>)}</span>}
            </div>
          </motion.div>
        ))}
        {busy && <motion.p animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2 }} className="muted">●●● Assistant is typing</motion.p>}
        {next.length > 0 && <div className="flex flex-wrap gap-2 pl-8">{next.map(p => <button key={p} className="chip" onClick={() => send(p)}>{p}</button>)}</div>}
        {voiceError && <p role="alert" className="text-sm text-red-500">{voiceError}</p>}
        <div ref={end} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 shrink-0">{prompts.map(p => <button key={p} className="chip whitespace-nowrap" disabled={busy} onClick={() => send(p)}>{p}</button>)}</div>
      <div className="flex gap-2">
        <textarea className="field flex-1 resize-none" rows={2} maxLength={500} value={text} aria-label="Your question" placeholder="Ask a hospital question" onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }} />
        {Speech && <button className="chip self-end p-3!" onClick={listen} disabled={listening} aria-label={listening ? 'Listening' : 'Voice input'} title="Your browser may send audio to its speech service"><Mic size={18} className={listening ? 'text-red-500' : ''} /></button>}
        <button className="btn self-end" onClick={submit} disabled={busy || !text.trim()} aria-label="Send"><Send size={18} /></button>
      </div>
    </div>
    </div>
  )
}
