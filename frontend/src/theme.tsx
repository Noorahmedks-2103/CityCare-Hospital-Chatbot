import { Stethoscope, HeartPulse, Bone, Baby, Flower2, Sparkles, Ear, Brain, Hospital } from 'lucide-react'
const looks: Record<string, [typeof Hospital, number]> = { 'General Medicine': [Stethoscope, 175], Cardiology: [HeartPulse, 350], Orthopaedics: [Bone, 30], Paediatrics: [Baby, 205], 'Obstetrics and Gynaecology': [Flower2, 320], Dermatology: [Sparkles, 265], ENT: [Ear, 145], Neurology: [Brain, 230] }
export function Banner({ dept }: { dept: string }) {
  const [Icon, hue] = looks[dept] ?? [Hospital, 190]
  return <div className="banner" style={{ background: `linear-gradient(120deg, hsl(${hue} 65% 28%), hsl(${hue + 30} 70% 46%))` }}><span><Icon size={30} /></span><Icon size={110} className="ghost" aria-hidden /></div>
}
export const Days = ({ on }: { on: string[] }) => <div className="flex gap-1 my-3" aria-label={`Available ${on.join(', ')}`}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => <span key={d} aria-hidden title={d} className={`day ${on.includes(d) ? 'on' : ''}`}>{d.slice(0, 2)}</span>)}</div>
