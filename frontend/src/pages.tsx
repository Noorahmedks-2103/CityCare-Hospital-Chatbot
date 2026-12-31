import { useState, type ReactNode } from 'react'
import { useData } from './api'
import { Avatar } from './features'
import { Banner, Days } from './theme'

export const Load = ({ path, children }: { path: string; children: (d: any) => ReactNode }) => {
  const { data, error } = useData(path)
  if (error) return <div className="card" role="alert"><p className="mb-3">This information didn’t load. Check that the API is running on port 8001.</p><button className="btn" onClick={() => location.reload()}>Try again</button></div>
  return data ? <>{children(data)}</> : <div className="grid-cards" role="status" aria-label="Loading">{[1, 2, 3].map(i => <div key={i} className="skeleton" />)}</div>
}
const label = (k: string) => (k[0].toUpperCase() + k.slice(1)).replace(/_/g, ' ')
export const money = (p: any) => `₹${p.amount}`
export const has = (x: unknown, q: string) => JSON.stringify(x).toLowerCase().includes(q.toLowerCase())
const Search = ({ q, set, what }: { q: string; set: (v: string) => void; what: string }) => <input className="field flex-1" placeholder={`Search ${what}`} aria-label={`Search ${what}`} value={q} onChange={e => set(e.target.value)} />

export const Ask = ({ q }: { q: string }) => <button className="chip mt-3 block" onClick={() => dispatchEvent(new CustomEvent('ask', { detail: q }))}>Ask the assistant</button>

export function Value({ v }: { v: any }): ReactNode {
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (v === null || typeof v !== 'object') return String(v)
  if (Array.isArray(v)) return <ul className="list-disc pl-5">{v.map((x, i) => <li key={i}><Value v={x} /></li>)}</ul>
  if ('amount' in v) return money(v)
  return <dl className="space-y-1">{Object.entries(v).filter(([k]) => !k.endsWith('_id')).map(([k, x]) => <div key={k}><dt className="inline font-medium">{label(k)}: </dt><dd className={typeof x === 'object' ? 'pl-3' : 'inline'}><Value v={x} /></dd></div>)}</dl>
}

export function Departments() {
  const [q, set] = useState('')
  return <Load path="departments">{list => <Load path="doctors">{docs => <>
    <div className="flex mb-4"><Search q={q} set={set} what="departments or services" /></div>
    <div className="grid-cards">{list.filter((d: any) => has(d, q)).map((d: any) => <article className="card lift" key={d.name}>
      <Banner dept={d.name} /><h3 className="text-xl">{d.name}</h3><p className="muted my-2">{d.description}</p>
      <Days on={d.available_days} /><details><summary className="cursor-pointer text-[var(--blue)]">View details</summary>
        <Value v={{ services: d.services, available_days: d.available_days.join(', '), doctors: docs.filter((x: any) => x.department_name === d.name).map((x: any) => x.name) }} />
      </details><Ask q={`Tell me about the ${d.name} department.`} /></article>)}</div>
    {!list.some((d: any) => has(d, q)) && <p>No departments match. Try a shorter search.</p>}
  </>}</Load>}</Load>
}

export function Doctors() {
  const [q, set] = useState(''), [dep, setDep] = useState(''), [sort, setSort] = useState(''), [day, setDay] = useState('')
  return <Load path="doctors">{docs => {
    const shown = docs.filter((d: any) => has(d.name, q) && (!dep || d.department_name === dep) && (!day || d.available_days.includes(day)))
    if (sort) shown.sort((a: any, b: any) => sort === 'name' ? a.name.localeCompare(b.name) : (a.consultation_fee.amount - b.consultation_fee.amount) * Number(sort))
    return <>
      <div className="flex flex-wrap gap-2 mb-4"><Search q={q} set={set} what="by doctor name" />
        <select className="field" aria-label="Department" value={dep} onChange={e => setDep(e.target.value)}><option value="">All departments</option>{[...new Set<string>(docs.map((d: any) => d.department_name))].map(n => <option key={n}>{n}</option>)}</select>
        <select className="field" aria-label="Sort by fee" value={sort} onChange={e => setSort(e.target.value)}><option value="">Sort</option><option value="name">Name</option><option value="1">Lowest fee</option><option value="-1">Highest fee</option></select>
        <select className="field" aria-label="Day" value={day} onChange={e => setDay(e.target.value)}><option value="">Any day</option>{'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ').map(n => <option key={n}>{n}</option>)}</select></div>
      <div className="grid-cards">{shown.map((d: any) => <article className="card lift" key={d.name}>
        <Banner dept={d.department_name} /><div className="-mt-10 relative w-fit rounded-full ring-4 ring-[var(--card)] mb-2 [&>svg]:mb-0"><Avatar name={d.name} /></div>
        <h3 className="text-lg">{d.name}</h3><p className="muted">{d.department_name}</p><p className="my-2">{d.qualification}</p><p>Consultation fee <b className="price">{money(d.consultation_fee)}</b></p><Days on={d.available_days} />
        <details className="mt-2"><summary className="cursor-pointer text-[var(--blue)]">View profile</summary>
          <Value v={{ specialization: d.specialization, days: d.available_days.join(', '), hours: `${d.consultation_timings.start}–${d.consultation_timings.end}` }} />
          <p className="muted text-sm">Weekly schedule, not live appointment availability.</p></details><a className="underline block mt-2" href={'#doctor/' + d.doctor_id}>Full profile page</a><Ask q={`Tell me about ${d.name}.`} /></article>)}</div>
      {!shown.length && <p>No doctors match. Clear the search or choose another department.</p>}
    </>
  }}</Load>
}

export function Laboratory() {
  const [q, set] = useState('')
  return <Load path="laboratory">{lab => <>
    <p className="card mb-4">Preparation notes are general sample information. Confirm them with your treating doctor or the laboratory.</p>
    <div className="flex mb-4"><Search q={q} set={set} what="tests" /></div>
    <div className="grid-cards">{lab.available_tests.filter((t: any) => has([t.name, t.category], q)).map((t: any) => <article className="card lift" key={t.name}>
      <h3>{t.name}</h3><p className="muted">{t.category}</p><p className="price my-2">{money(t.price)}</p><p className="muted text-sm mb-2">Report: {t.report_availability}</p>
      {t.preparation && <details><summary className="cursor-pointer text-[var(--blue)]">Preparation</summary><p className="muted text-sm">Sample information, not clinically verified. Ticks are not saved.</p>{[...t.preparation.preparation_instructions, ...t.preparation.important_precautions].map((x: string) => <label key={x} className="flex gap-2 py-1"><input type="checkbox" />{x}</label>)}</details>}<Ask q={`Tell me about the ${t.name} test.`} />
    </article>)}</div>
    {!lab.available_tests.some((t: any) => has([t.name, t.category], q)) && <p className="card">No tests match. Try a test name or category.</p>}
    <div className="card mt-4"><h2 className="mb-2">Laboratory location and timings</h2><Value v={{ location: lab.location, timings: lab.timings }} /></div>
  </>}</Load>
}

function Faqs({ list }: { list: any[] }) {
  const [q, set] = useState('')
  const shown = list.filter(f => has([f.question, f.answer, f.category], q))
  return <section className="space-y-2">
    <h2 className="text-xl">Frequently asked questions</h2>
    <div className="flex"><Search q={q} set={set} what="FAQs" /></div>
    {shown.map(f => <details key={f.faq_id} className="card lift"><summary className="cursor-pointer">{f.question}</summary><p className="muted mt-2">{f.answer}</p></details>)}
    {!shown.length && <p className="card">No FAQs match. Try a shorter word.</p>}
  </section>
}

export function Info({ keys }: { keys: string[] }) {
  return <Load path="hospital-info">{d => <div className="space-y-6">{keys.map(k => k === 'hospital_faqs' ? <Faqs key={k} list={d[k]} /> : <section key={k}>
    <h2 className="text-xl mb-3">{label(k)}</h2>
    <div className="grid-cards">{Object.entries(d[k]).filter(([n]) => !n.endsWith('_id')).map(([n, v]) => <article className="card lift break-words" key={n}><h3 className="mb-1 text-[var(--blue)]">{label(n)}</h3><Value v={v} /></article>)}</div>
  </section>)}</div>}</Load>
}
