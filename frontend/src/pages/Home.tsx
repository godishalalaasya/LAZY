import {
  ArrowRight,
  Check,
  FileText,
  ListChecks,
  Mic,
  PenTool,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ModeCard from '../components/ModeCard'
import { learningModes } from '../data/mock'

const features = [
  {
    icon: ListChecks,
    title: 'One step at a time',
    text: 'Small ideas, checked as you go.',
  },
  {
    icon: PenTool,
    title: 'A live whiteboard',
    text: 'Equations, graphs and diagrams.',
  },
  {
    icon: Mic,
    title: 'Talk it through',
    text: 'Ask out loud and hear the answer.',
  },
  {
    icon: FileText,
    title: 'Your own material',
    text: 'Learn from PDFs and textbook photos.',
  },
]

const howItWorks = [
  {
    number: '01',
    title: 'Tell Study.AI what to learn',
    text: 'Pick a topic, bring a homework question or upload your syllabus.',
  },
  {
    number: '02',
    title: 'Learn one small step at a time',
    text: 'The tutor explains, draws on the whiteboard and asks a checkpoint question.',
  },
  {
    number: '03',
    title: 'Get hints, not spoilers',
    text: 'Stuck? You get a nudge and another try until the idea clicks.',
  },
]

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_72%_18%,rgba(16,185,129,0.12),transparent_70%)]"
          aria-hidden="true"
        />

        <div className="grid items-center gap-12 xl:grid-cols-[1.05fr_0.95fr] xl:gap-16">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm">
              <Sparkles size={14} />
              An AI tutor that teaches, not tells
            </span>

            <h2 className="mt-6 max-w-2xl font-display text-4xl font-extrabold tracking-tight text-slate-950 text-balance sm:text-5xl xl:text-6xl">
              Learn anything,{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 bg-clip-text text-transparent">
                one step
              </span>{' '}
              at a time.
            </h2>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Most AI tools hand you the answer. Study.AI breaks the idea into small
              steps, draws the maths on a whiteboard, checks your understanding and
              helps you get there yourself.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#modes"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
              >
                Start learning
                <ArrowRight size={17} />
              </a>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                See your dashboard
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Check size={14} className="text-emerald-600" strokeWidth={3} />
                No answers handed over
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={14} className="text-emerald-600" strokeWidth={3} />
                Resume any lesson, any time
              </span>
            </div>
          </div>

          {/* Whiteboard preview */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-emerald-200/70 via-teal-100/50 to-amber-100/60 blur-2xl" />

            <div className="relative rounded-[2rem] border border-slate-200/80 bg-white p-2 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)]">
              <div className="rounded-[1.5rem] border border-slate-100 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                    <span className="ml-2 text-xs font-semibold text-slate-500">
                      Live whiteboard
                    </span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    Step 2 of 5
                  </span>
                </div>

                <div className="grid-paper relative mt-4 rounded-2xl border border-slate-100 bg-[#fcfdfb] px-4 py-5 sm:px-5 sm:py-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                    Integration · The power rule
                  </p>

                  <p className="mt-4 font-serif text-2xl italic tracking-tight text-slate-900 sm:text-3xl">
                    ∫ 2x dx = x² + C
                  </p>

                  <div className="mt-4 h-px bg-slate-200/80" />

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-900">1.</span> Raise the
                      power by one: x¹ → x²
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">2.</span> Divide by
                      the new power: 2x² / 2 = x²
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <p className="text-xs font-medium text-emerald-900">
                      Checkpoint passed — you found the pattern.
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <span
                        key={index}
                        className={`h-1.5 rounded-full ${
                          index < 2 ? 'w-6 bg-emerald-500' : 'w-2 bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-slate-500">2 of 5 steps</p>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-2xl bg-slate-50 p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                    <Sparkles size={15} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Study.AI</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      Nice work. Ready to try a definite integral?
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-6 left-6 hidden animate-float-slow items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Mic size={15} />
              </span>
              <span>
                <span className="block text-xs font-semibold text-slate-900">
                  Voice tutor
                </span>
                <span className="block text-[11px] text-slate-500">
                  Ask out loud, anytime
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <feature.icon size={17} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                {feature.title}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                {feature.text}
              </span>
            </span>
          </div>
        ))}
      </section>

      {/* Learning modes */}
      <section id="modes" className="scroll-mt-28 pt-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              Learning modes
            </p>
            <h2 className="mt-2 max-w-xl font-display text-3xl font-bold tracking-tight text-slate-950 text-balance sm:text-4xl">
              One tutor. Three ways to learn.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-600">
            The same teaching engine sits behind every mode — tuned to how much help you
            want and what you are working towards.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {learningModes.map((mode) => (
            <ModeCard key={mode.id} mode={mode} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-20 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            How it works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 text-balance">
            A lesson that waits for you.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Study.AI checks what you know, teaches the next small idea and stops at a
            checkpoint. You set the pace; the lesson can always resume where you left off.
          </p>
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {howItWorks.map((step) => (
            <div key={step.number}>
              <span className="font-display text-sm font-bold text-emerald-600">
                {step.number}
              </span>
              <div className="mt-3 h-px w-full bg-slate-200" />
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="relative mt-20 overflow-hidden rounded-[2rem] bg-slate-950 p-8 sm:p-12">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-400">
            Ready when you are
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-4xl">
            Ready to actually understand it?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            Open the dashboard, pick a mode and start with one small question. That is
            how every lesson begins.
          </p>
          <Link
            to="/dashboard"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-slate-950"
          >
            Open your dashboard
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  )
}
