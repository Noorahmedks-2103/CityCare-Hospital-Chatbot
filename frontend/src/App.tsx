import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Home, MessageCircle, Building2, Stethoscope, FlaskConical, Hospital, Shield, Info as About, Sun, Moon, Menu, Phone, Search, Clock } from 'lucide-react'
import Chat, { useChat } from './Chat'
import { Departments, Doctors, Laboratory, Info } from './pages'
import { useData } from './api'
import { UnifiedSearch, Profile, Schedule, Bookings, Feedback, HospitalMap } from './features'

const nav = [['home', 'Home', Home], ['chat', 'AI Chat Assistant', MessageCircle], ['departments', 'Departments', Building2], ['doctors', 'Doctors', Stethoscope], ['laboratory', 'Laboratory', FlaskConical], ['hospital', 'Hospital Information', Hospital], ['insurance', 'Insurance and Policies', Shield], ['about', 'About', About]] as const
const extra = [['search', 'Search all', Search], ['schedule', 'Book appointment', Clock], ['bookings', 'My requests', Clock], ['map', 'Hospital map', Hospital], ['feedback', 'Feedback', MessageCircle]] as const
const current = (): string => { const h = location.hash.slice(1); return h === 'more' || h.startsWith('doctor/') || [...nav, ...extra].some(n => n[0] === h) ? h : 'home' }

function Dashboard({ ask }: { ask: (q: string) => void }) {
  const deps = useData('departments').data, docs = useData('doctors').data, info = useData('hospital-info').data
  const opd = info?.opd_information.opd_timings
  const [q, setQ] = useState('')
  const submit = (e: FormEvent) => { e.preventDefault(); if (q.trim()) { ask(q); location.hash = 'chat' } }
  const tiles = [['doctors', 'Find a doctor', Stethoscope], ['departments', 'Departments', Building2], ['laboratory', 'Lab tests', FlaskConical], ['hospital', 'OPD timings', Clock], ['insurance', 'Insurance', Shield], ['chat', 'Ask the assistant', MessageCircle], ['search', 'Search all', Search], ['schedule', 'Book appointment', Clock], ['map', 'Hospital map', Hospital]] as const
  return <div className="space-y-6">
    <section className="rounded-3xl p-6 md:p-12 text-center text-white bg-linear-to-br from-[#0a1f3d] to-[#0f766e]">
      <svg viewBox="0 0 600 70" className="w-full max-w-xl mx-auto" aria-hidden><motion.path d="M0 40H190l16-10 14 10h40l12-32 22 58 16-26h60q20-26 42 0H600" fill="none" stroke="#5eead4" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2 }} /></svg>
      <h1 className="text-3xl md:text-5xl">How can we help you?</h1>
      <a href="#schedule" className="btn mb-4">Book appointment</a>
      <p className="my-3">CityCare Hospital: find doctors, tests and visit information</p>
      <form onSubmit={submit} className="flex gap-2 max-w-2xl mx-auto bg-white rounded-full p-2">
        <input className="flex-1 min-w-0 px-3 text-slate-900 outline-offset-2" maxLength={500} value={q} onChange={e => setQ(e.target.value)} aria-label="Ask the assistant" placeholder="Ask about doctors, tests or timings" />
        <button className="btn" disabled={!q.trim()} aria-label="Ask"><Search size={18} /></button>
      </form>
    </section>
    <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-5 gap-3">{tiles.map(([to, text, Icon]) => <a key={to} href={'#' + to} className="card lift flex flex-col items-center text-center gap-2"><span className="bubble"><Icon /></span>{text}</a>)}</div>
    <div className="grid-cards">{[[deps?.length, 'Departments listed'], [docs?.length, 'Doctors listed'], [opd && `${opd.start}–${opd.end}`, 'OPD, Monday to Saturday'], ['112 / 108', 'Emergency and Karnataka ambulance']].map(([v, text]) => <p className="card" key={String(text)}><b className="text-2xl block text-[var(--blue)]">{v ?? '–'}</b>{text}</p>)}</div>
  </div>
}

export default function App() {
  const [page, setPage] = useState(current)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const chat = useChat()
  useEffect(() => { const f = () => { setPage(current()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); try { localStorage.theme = dark ? 'dark' : 'light' } catch { /* storage blocked */ } }, [dark])
  useEffect(() => {
    const f = (e: Event) => { chat.send((e as CustomEvent<string>).detail); location.hash = 'chat' }
    addEventListener('ask', f); return () => removeEventListener('ask', f)
  })
  const tabs = [['home', 'Home', Home], ['doctors', 'Doctors', Stethoscope], ['chat', 'Chat', MessageCircle], ['laboratory', 'Tests', FlaskConical], ['more', 'More', Menu]] as const
  const more = page === 'more'
  return <div className="min-h-dvh pb-20 xl:pb-0">
    <header className="sticky top-0 z-10 bg-[#0a1f3d] text-white">
      <div className="flex items-center gap-3 px-4 h-16 max-w-7xl mx-auto">
        <a href="#home" className="font-bold text-xl flex gap-2 mr-auto"><Hospital className="text-teal-300" />CityCare</a>
        <nav aria-label="Main" className="hidden xl:flex gap-1 text-sm">{nav.map(([id, text]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} className={`px-2.5 py-2 rounded-full ${page === id ? 'bg-teal-700' : 'hover:bg-white/10'}`}>{id === 'chat' ? 'Assistant' : id === 'hospital' ? 'Hospital' : id === 'insurance' ? 'Insurance' : text}</a>)}<a href="#more" className="px-2.5 py-2">More</a></nav>
        <a href="tel:112" className="chip flex gap-1 items-center border-red-400!"><Phone size={14} />112</a>
        <button aria-label={dark ? 'Use light mode' : 'Use dark mode'} onClick={() => setDark(!dark)}>{dark ? <Sun /> : <Moon />}</button>
      </div>
    </header>
    <motion.main key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-4 max-w-6xl mx-auto">
      {page === 'home' && <Dashboard ask={chat.send} />}
      {page === 'chat' && <Chat {...chat} />}
      {page === 'departments' && <Departments />}
      {page === 'doctors' && <Doctors />}
      {page === 'laboratory' && <Laboratory />}
      {page === 'hospital' && <Info keys={['hospital_information', 'opd_information', 'medical_facilities', 'hospital_faqs']} />}
      {page === 'insurance' && <Info keys={['insurance_information', 'hospital_policies']} />}
      {page === 'about' && <p className="card max-w-2xl">CityCare shares general hospital information. It does not diagnose, prescribe or verify insurance cover. Online appointment requests are not confirmed bookings.</p>}
      {page === 'search' && <UnifiedSearch />}
      {page === 'schedule' && <Schedule />}
      {page === 'bookings' && <Bookings />}
      {page === 'map' && <HospitalMap />}
      {page === 'feedback' && <Feedback />}
      {page.startsWith('doctor/') && <Profile id={page.slice(7)} />}
      {more && <div className="grid-cards">{[...nav, ...extra].map(([id, text, Icon]) => <a key={id} href={'#' + id} className="card lift flex gap-3"><Icon />{text}</a>)}</div>}
    </motion.main>
    {page !== 'chat' && <>
      <footer className="text-center text-sm muted p-4 pb-24">Emergency: <a className="underline" href="tel:112">call 112</a> · Karnataka ambulance: <a className="underline" href="tel:108">108</a> · Nandana Vihar Layout, Bengaluru (sample address)</footer>
      <a href="#chat" aria-label="Open chat assistant" className="btn fixed right-4 bottom-20 xl:bottom-6 z-10 p-4! shadow-lg"><MessageCircle /></a>
    </>}
    <nav aria-label="Tabs" className="xl:hidden fixed bottom-0 inset-x-0 z-10 grid grid-cols-5 bg-[var(--card)] border-t border-[var(--line)] pb-[env(safe-area-inset-bottom)]">{tabs.map(([id, text, Icon]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined} className={`flex flex-col items-center py-2 text-xs ${page === id ? 'text-[var(--blue)] font-medium' : 'muted'}`}><Icon size={20} />{text}</a>)}</nav>
  </div>
}
