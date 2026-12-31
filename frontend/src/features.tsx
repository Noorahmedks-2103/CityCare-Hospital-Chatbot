import { useEffect, useState, type FormEvent } from 'react'
import { request } from './api'
import { Load, Value, Ask, has, money } from './pages'

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
function useStored<T>(key: string) {
  const [list, set] = useState<T[]>(() => { try { const v = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } })
  const save = (v: T[]) => { set(v); try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage blocked */ } }
  return [list, save] as const
}

export function Avatar({ name }: { name: string }) {
  const hue = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 360
  return <svg viewBox="0 0 40 40" className="w-14 h-14 mb-2" aria-hidden><circle cx="20" cy="20" r="20" fill={`hsl(${hue} 45% 85%)`} /><circle cx="20" cy="16" r="7" fill="#0a1f3d" /><path d="M7 36q13-20 26 0" fill="#0f766e" /></svg>
}

export function UnifiedSearch() {
  const [q, set] = useState('')
  return <Load path="doctors">{docs => <Load path="laboratory">{lab => <Load path="hospital-info">{info => {
    const groups = [
      ['Doctors', docs.filter((d: any) => has([d.name, d.specialization, d.department_name], q)).map((d: any) => <a className="card lift" key={d.doctor_id} href={'#doctor/' + d.doctor_id}>{d.name}<span className="muted block">{d.department_name}</span></a>)],
      ['Lab tests', lab.available_tests.filter((t: any) => has([t.name, t.category], q)).map((t: any) => <div className="card" key={t.name}>{t.name}<span className="muted block">{money(t.price)}. Report: {t.report_availability}</span><Ask q={`Tell me about the ${t.name} test.`} /></div>)],
      ['FAQs', info.hospital_faqs.filter((f: any) => has([f.question, f.answer], q)).map((f: any) => <details className="card" key={f.faq_id}><summary>{f.question}</summary><p className="muted">{f.answer}</p></details>)],
    ] as const
    return <div className="space-y-4">
      <input className="field w-full" autoFocus aria-label="Search everything" placeholder="Search doctors, lab tests and FAQs" value={q} onChange={e => set(e.target.value)} />
      {q.trim() && groups.map(([title, items]) => <section key={title}><h2 className="text-xl mb-2">{title} ({items.length})</h2><div className="grid-cards">{items}</div>{!items.length && <p className="muted">No matches.</p>}</section>)}
    </div>
  }}</Load>}</Load>}</Load>
}

export function Profile({ id }: { id: string }) {
  return <Load path="doctors">{docs => {
    const d = docs.find((x: any) => String(x.doctor_id) === id)
    if (!d) return <p className="card">Doctor not found. <a className="underline" href="#doctors">See all doctors</a></p>
    return <article className="card max-w-2xl"><Avatar name={d.name} /><h1 className="text-2xl">{d.name}</h1><p className="muted mb-3">{d.description}</p>
      <Value v={{ specialization: d.specialization, department: d.department_name, qualification: d.qualification, fee: d.consultation_fee, days: d.available_days.join(', '), hours: `${d.consultation_timings.start}–${d.consultation_timings.end}` }} />
      <a className="btn mt-4" href="#schedule">Book appointment</a><Ask q={`Tell me about ${d.name}.`} /></article>
  }}</Load>
}

type Booking = { id: number; ref?: string; doctor: string; date: string; time: string; cancelled?: boolean }

export function Schedule() {
  const [f, set] = useState({ name: '', phone: '', dep: '', doctor_id: '', date: '', time: '', reason: '' })
  const [slots, setSlots] = useState<string[] | null>(null), [error, setError] = useState(''), [ref, setRef] = useState(''), [busy, setBusy] = useState(false), [tick, setTick] = useState(0)
  const [list, save] = useStored<Booking>('citycare-bookings')
  const up = (v: Partial<typeof f>) => { set(o => ({ ...o, ...v })); setRef(''); setError('') }
  useEffect(() => {
    let live = true
    setSlots(null)
    if (f.doctor_id && f.date) request(`appointments/slots?doctor_id=${f.doctor_id}&date=${f.date}`).then(r => live && setSlots(r.slots), () => live && setError('Times didn’t load. Choose the date again.'))
    return () => { live = false }
  }, [f.doctor_id, f.date, tick])
  return <Load path="doctors">{docs => {
    const submit = async (e: FormEvent) => {
      e.preventDefault(); setBusy(true); setError('')
      const { dep, ...body } = f
      try {
        const r = await request('appointments', body)
        save([{ id: Date.now(), ref: r.reference, doctor: docs.find((d: any) => d.doctor_id === f.doctor_id).name, date: f.date, time: f.time }, ...list])
        setRef(r.reference); set(o => ({ ...o, time: '', reason: '' })); setTick(t => t + 1)
      } catch (x) { setError((x instanceof Error && typeof x.message === 'string' && x.message.length < 100 && x.message) || 'Not submitted. Check your details and try again.') }
      setBusy(false)
    }
    const input = (label: string, key: 'name' | 'phone' | 'date', extra: object) => <label className="block">{label}<input className="field w-full" required value={f[key]} onChange={e => up(key === 'date' ? { date: e.target.value, time: '' } : { [key]: e.target.value })} {...extra} /></label>
    return <form onSubmit={submit} className="card max-w-xl mx-auto space-y-4">
      <h1 className="text-2xl">Book an appointment</h1>
      <p>This sends a request to this app only. It is not a confirmed hospital appointment. Please confirm with reception.</p>
      {input('Patient name', 'name', { minLength: 2, maxLength: 80, autoComplete: 'name' })}
      {input('Mobile number', 'phone', { type: 'tel', pattern: '(\\+91)?[ \\-]?[6-9][0-9 \\-]{9,11}', autoComplete: 'tel' })}
      <label className="block">Department<select className="field w-full" required value={f.dep} onChange={e => up({ dep: e.target.value, doctor_id: '', time: '' })}><option value="">Choose a department</option>{[...new Set<string>(docs.map((d: any) => d.department_name))].map(n => <option key={n}>{n}</option>)}</select></label>
      <label className="block">Doctor<select className="field w-full" required value={f.doctor_id} onChange={e => up({ doctor_id: e.target.value, time: '' })}><option value="">Choose a doctor</option>{docs.filter((d: any) => d.department_name === f.dep).map((d: any) => <option key={d.doctor_id} value={d.doctor_id}>{d.name} ({d.available_days.map((x: string) => x.slice(0, 3)).join(', ')})</option>)}</select></label>
      {input('Date', 'date', { type: 'date', min: iso(new Date()) })}
      <label className="block">Time<select className="field w-full" required value={f.time} disabled={!slots?.length} onChange={e => up({ time: e.target.value })}><option value="">{slots && !slots.length ? 'No times on this date' : 'Choose a time'}</option>{slots?.map(t => <option key={t}>{t}</option>)}</select></label>
      <label className="block">Reason (optional)<textarea className="field w-full" maxLength={300} value={f.reason} onChange={e => up({ reason: e.target.value })} /></label>
      {error && <p role="alert" className="card border-red-500!">{error}</p>}
      {ref && <p role="status" className="card border-teal-600!">Request saved. Reference {ref}. <a className="underline" href="#bookings">View my requests</a></p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
    </form>
  }}</Load>
}

export function Bookings() {
  const [list, save] = useStored<Booking>('citycare-bookings')
  const [asking, setAsking] = useState(0), [error, setError] = useState('')
  const cancel = async (b: Booking) => {
    try { if (b.ref) await request(`appointments/${b.ref}/cancel`, {}); save(list.map(x => x.id === b.id ? { ...x, cancelled: true } : x)); setError('') } catch { setError('Could not cancel. Try again.') }
  }
  return <div className="space-y-3"><p className="muted">Requests made in this browser. None is a confirmed hospital appointment.</p>
    {error && <p role="alert" className="card">{error}</p>}
    {!list.length && <p className="card">No requests yet. <a className="underline" href="#schedule">Book an appointment</a></p>}
    {list.map(b => <div className="card flex flex-wrap gap-3 items-center" key={b.id}><p className="mr-auto">{b.doctor}, {b.date} at {b.time}{b.ref && `, ${b.ref}`}{b.cancelled && ' (cancelled)'}</p>
      {!b.cancelled && (asking === b.id ? <><button className="btn" onClick={() => cancel(b)}>Yes, cancel it</button><button className="chip" onClick={() => setAsking(0)}>Keep it</button></> : <button className="chip" onClick={() => setAsking(b.id)}>Cancel</button>)}</div>)}
  </div>
}

export function Feedback() {
  const [list, save] = useStored<{ id: number; rating: string; text: string }>('citycare-feedback')
  const [rating, setRating] = useState('Good'), [text, setText] = useState('')
  return <div className="space-y-3 max-w-xl">
    <p className="muted">Saved only in this browser and not sent to any hospital. Don’t enter medical or personal details.</p>
    <select className="field" aria-label="Rating" value={rating} onChange={e => setRating(e.target.value)}><option>Good</option><option>Okay</option><option>Poor</option></select>
    <textarea className="field w-full" rows={4} maxLength={500} aria-label="Your feedback" placeholder="Your feedback" value={text} onChange={e => setText(e.target.value)} />
    <button className="btn" disabled={!text.trim()} onClick={() => { save([{ id: Date.now(), rating, text: text.trim() }, ...list]); setText('') }}>Save feedback</button>
    {list.map(f => <div className="card flex gap-3" key={f.id}><p className="mr-auto break-words min-w-0"><b>{f.rating}:</b> {f.text}</p><button className="chip" onClick={() => save(list.filter(x => x.id !== f.id))}>Delete</button></div>)}
  </div>
}

export function HospitalMap() {
  return <Load path="hospital-info">{info => <Load path="laboratory">{lab => {
    const places: [string, string][] = [['Laboratory', lab.location], ['Insurance desk', info.insurance_information.insurance_desk.location], ...Object.entries<any>(info.medical_facilities).filter(([, v]) => v?.location).map(([k, v]) => [k.replace(/_/g, ' '), v.location] as [string, string])]
    const zones = ['Block A', 'Block B', 'Block C', 'Emergency Block']
    const zone = (l: string) => zones.find(z => l.includes(z)) ?? 'Other locations'
    return <><p className="card mb-4">Illustrative site guide. Not to scale and not for navigation.</p>
      <div className="grid-cards">{[...zones, 'Other locations'].map(z => <section className="card lift border-t-4! border-t-teal-600!" key={z}><h2 className="text-lg mb-2">{z}</h2>{places.filter(([, l]) => zone(l) === z).map(([n, l]) => <p key={n} className="py-1"><b className="capitalize">{n}</b><span className="muted block text-sm">{l}</span></p>)}</section>)}</div></>
  }}</Load>}</Load>
}
