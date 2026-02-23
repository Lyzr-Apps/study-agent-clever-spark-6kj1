'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  HiDocumentText,
  HiVideoCamera,
  HiDocument,
  HiMagnifyingGlass,
  HiPlus,
  HiArrowPath,
  HiTrash,
  HiChevronLeft,
  HiChevronRight,
  HiChevronDown,
  HiChevronUp,
  HiBookOpen,
  HiAcademicCap,
  HiLightBulb,
  HiClock,
  HiCheckCircle,
  HiXMark,
  HiArrowUpTray,
  HiStar,
  HiFolderOpen,
  HiSparkles,
  HiRocketLaunch,
  HiCpuChip,
  HiExclamationTriangle,
  HiChartBar,
  HiSquares2X2,
  HiCheck,
  HiInformationCircle,
  HiArrowTrendingUp,
  HiUserCircle,
  HiBars3,
} from 'react-icons/hi2'

// ── Agent IDs ──────────────────────────────────────────────────────
const MANAGER_AGENT_ID = '699c0686445882528cc4bfc3'
const CATEGORIZATION_AGENT_ID = '699c0657bc0735653d1d58bc'
const SEARCH_AGENT_ID = '699c0670ad6e42c7c49b838a'
const RECOMMENDATION_AGENT_ID = '699c06706bdf5aca17a5fc5e'
const RAG_ID = '699c0646e9e49857cb77c531'

// ── Theme ──────────────────────────────────────────────────────────
const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--accent-foreground': '222 47% 11%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--destructive': '0 84% 60%',
  '--radius': '0.875rem',
  '--chart-1': '12 76% 61%',
  '--chart-2': '173 58% 39%',
  '--chart-3': '197 37% 24%',
  '--chart-4': '43 74% 66%',
  '--chart-5': '27 87% 67%',
} as React.CSSProperties & Record<string, string>

// ── Interfaces ─────────────────────────────────────────────────────
interface Resource {
  id: string
  title: string
  source_type: string
  topics: string[]
  priority: string
  summary: string
  relevant_goals: string[]
  estimated_reading_time: string
  completed: boolean
  dateAdded: string
  status: 'Not Started' | 'In Progress' | 'Complete'
}

interface Goal {
  id: string
  name: string
  priority: string
  progress: number
  linkedResourceIds: string[]
}

interface Recommendation {
  resource_title: string
  reason: string
  priority: string
  goal_alignment: string
  suggested_order: number
}

interface SearchResult {
  title: string
  source_type: string
  topics: string[]
  priority: string
  summary: string
  relevance_score: number
}

interface GoalAnalysis {
  goal: string
  progress_assessment: string
  next_steps: string
}

interface KBDocument {
  id?: string
  fileName: string
  fileType: string
  status?: string
  uploadedAt?: string
}

// ── Sample Data ────────────────────────────────────────────────────
const SAMPLE_RESOURCES: Resource[] = [
  { id: 's1', title: 'Introduction to Machine Learning', source_type: 'Article', topics: ['Machine Learning', 'AI Basics'], priority: 'High', summary: 'A comprehensive overview of machine learning fundamentals including supervised, unsupervised, and reinforcement learning paradigms.', relevant_goals: ['Master AI Fundamentals'], estimated_reading_time: '25 min', completed: false, dateAdded: '2026-02-20', status: 'In Progress' },
  { id: 's2', title: 'React Design Patterns', source_type: 'Video', topics: ['React', 'Frontend'], priority: 'Medium', summary: 'Advanced patterns for scalable React applications including compound components, render props, and custom hooks.', relevant_goals: ['Improve Frontend Skills'], estimated_reading_time: '45 min', completed: true, dateAdded: '2026-02-18', status: 'Complete' },
  { id: 's3', title: 'Database Optimization Techniques', source_type: 'PDF', topics: ['Databases', 'Performance'], priority: 'High', summary: 'Detailed guide on indexing strategies, query optimization, and database tuning for high-traffic applications.', relevant_goals: ['Master AI Fundamentals', 'Backend Architecture'], estimated_reading_time: '35 min', completed: false, dateAdded: '2026-02-15', status: 'Not Started' },
  { id: 's4', title: 'TypeScript Advanced Types', source_type: 'Article', topics: ['TypeScript', 'Frontend'], priority: 'Low', summary: 'Deep dive into TypeScript conditional types, mapped types, template literal types, and advanced generic patterns.', relevant_goals: ['Improve Frontend Skills'], estimated_reading_time: '20 min', completed: false, dateAdded: '2026-02-22', status: 'In Progress' },
  { id: 's5', title: 'System Design Interview Prep', source_type: 'Video', topics: ['System Design', 'Architecture'], priority: 'High', summary: 'Comprehensive coverage of system design concepts including load balancing, caching, database sharding, and microservices.', relevant_goals: ['Backend Architecture'], estimated_reading_time: '60 min', completed: false, dateAdded: '2026-02-19', status: 'Not Started' },
]

const SAMPLE_GOALS: Goal[] = [
  { id: 'g1', name: 'Master AI Fundamentals', priority: 'High', progress: 35, linkedResourceIds: ['s1', 's3'] },
  { id: 'g2', name: 'Improve Frontend Skills', priority: 'Medium', progress: 60, linkedResourceIds: ['s2', 's4'] },
  { id: 'g3', name: 'Backend Architecture', priority: 'High', progress: 10, linkedResourceIds: ['s3', 's5'] },
]

const SAMPLE_RECOMMENDATIONS: Recommendation[] = [
  { resource_title: 'Neural Networks from Scratch', reason: 'Builds on your ML fundamentals knowledge and aligns with your AI mastery goal.', priority: 'High', goal_alignment: 'Master AI Fundamentals', suggested_order: 1 },
  { resource_title: 'Next.js Full-Stack Patterns', reason: 'Combines your React knowledge with backend skills for full-stack development.', priority: 'Medium', goal_alignment: 'Improve Frontend Skills', suggested_order: 2 },
  { resource_title: 'Distributed Systems Design', reason: 'Essential for your backend architecture goal, covers consensus algorithms and CAP theorem.', priority: 'High', goal_alignment: 'Backend Architecture', suggested_order: 3 },
  { resource_title: 'Data Structures & Algorithms Review', reason: 'Foundational knowledge that supports all your learning goals.', priority: 'Medium', goal_alignment: 'Master AI Fundamentals', suggested_order: 4 },
  { resource_title: 'GraphQL API Design', reason: 'Modern API paradigm that enhances both frontend and backend architecture skills.', priority: 'Low', goal_alignment: 'Backend Architecture', suggested_order: 5 },
]

// ── Utility Helpers ────────────────────────────────────────────────
function generateId() {
  return Math.random().toString(36).substring(2, 11)
}

function getPriorityColor(priority: string): string {
  const p = priority?.toLowerCase() ?? ''
  if (p === 'high') return 'hsl(12, 76%, 61%)'
  if (p === 'medium') return 'hsl(43, 74%, 66%)'
  return 'hsl(173, 58%, 39%)'
}

function getPriorityBg(priority: string): string {
  const p = priority?.toLowerCase() ?? ''
  if (p === 'high') return 'hsl(12, 76%, 61%, 0.12)'
  if (p === 'medium') return 'hsl(43, 74%, 66%, 0.12)'
  return 'hsl(173, 58%, 39%, 0.12)'
}

function getSourceIcon(source: string) {
  const s = source?.toLowerCase() ?? ''
  if (s.includes('video')) return <HiVideoCamera className="h-4 w-4" />
  if (s.includes('pdf')) return <HiDocument className="h-4 w-4" />
  return <HiDocumentText className="h-4 w-4" />
}

// ── Markdown Renderer ──────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ── Skeleton Loader ────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-[0.875rem] shadow-md border p-6 space-y-3 animate-pulse" style={{ borderColor: 'rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.75)' }}>
      <div className="h-4 rounded w-3/4" style={{ background: 'hsl(210, 40%, 94%)' }} />
      <div className="h-3 rounded w-1/2" style={{ background: 'hsl(210, 40%, 94%)' }} />
      <div className="h-3 rounded w-full" style={{ background: 'hsl(210, 40%, 94%)' }} />
      <div className="flex gap-2 mt-2">
        <div className="h-5 w-16 rounded-full" style={{ background: 'hsl(210, 40%, 94%)' }} />
        <div className="h-5 w-20 rounded-full" style={{ background: 'hsl(210, 40%, 94%)' }} />
      </div>
    </div>
  )
}

// ── Glass Card Wrapper ─────────────────────────────────────────────
function GlassCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[0.875rem] shadow-md backdrop-blur-[16px] border p-5 ${className}`} style={{ borderColor: 'rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.75)' }}>
      {children}
    </div>
  )
}

// ── Stat Card ──────────────────────────────────────────────────────
function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <GlassCard>
      <div className="flex items-center gap-4">
        <div className="rounded-xl p-3 flex items-center justify-center" style={{ background: `${color}20`, color }}>
          {icon}
        </div>
        <div>
          <p className="text-sm tracking-tight" style={{ color: 'hsl(215, 16%, 47%)' }}>{label}</p>
          <p className="text-2xl font-semibold tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>{value}</p>
        </div>
      </div>
    </GlassCard>
  )
}

// ── Resource Card ──────────────────────────────────────────────────
function ResourceCard({ resource, onToggleComplete, onToggleStatus }: { resource: Resource; onToggleComplete: (id: string) => void; onToggleStatus: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const topics = Array.isArray(resource?.topics) ? resource.topics : []
  const relevantGoals = Array.isArray(resource?.relevant_goals) ? resource.relevant_goals : []

  return (
    <GlassCard className="transition-all duration-300 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="rounded-lg p-2 shrink-0" style={{ background: 'hsl(210, 40%, 96%)' }}>
            {getSourceIcon(resource?.source_type ?? '')}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm tracking-tight truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{resource?.title ?? 'Untitled'}</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{resource?.source_type ?? ''}</span>
              <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>
                <HiClock className="inline h-3 w-3 mr-0.5" />{resource?.estimated_reading_time ?? ''}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs font-medium border-0 cursor-default" style={{ background: getPriorityBg(resource?.priority ?? ''), color: getPriorityColor(resource?.priority ?? '') }}>
            {resource?.priority ?? 'Low'}
          </Badge>
          <button onClick={() => onToggleComplete(resource.id)} className="rounded-full p-1 transition-colors" style={{ color: resource?.completed ? 'hsl(173, 58%, 39%)' : 'hsl(215, 16%, 47%)' }}>
            {resource?.completed ? <HiCheckCircle className="h-5 w-5" /> : <div className="h-5 w-5 rounded-full border-2" style={{ borderColor: 'hsl(214, 32%, 91%)' }} />}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-3 flex-wrap">
        {topics.slice(0, 3).map((topic, idx) => (
          <Badge key={idx} variant="secondary" className="text-xs py-0 font-normal">{topic}</Badge>
        ))}
        {topics.length > 3 && <Badge variant="secondary" className="text-xs py-0 font-normal">+{topics.length - 3}</Badge>}
      </div>

      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 mt-3 text-xs font-medium transition-colors" style={{ color: 'hsl(215, 16%, 47%)' }}>
        {expanded ? <HiChevronUp className="h-3.5 w-3.5" /> : <HiChevronDown className="h-3.5 w-3.5" />}
        {expanded ? 'Less' : 'More'}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2">
          <div className="text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>{renderMarkdown(resource?.summary ?? '')}</div>
          {relevantGoals.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Goals:</span>
              {relevantGoals.map((g, i) => <Badge key={i} variant="outline" className="text-xs py-0">{g}</Badge>)}
            </div>
          )}
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>Status:</span>
            <button onClick={() => onToggleStatus(resource.id)} className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: resource?.status === 'Complete' ? 'hsl(173, 58%, 39%, 0.12)' : resource?.status === 'In Progress' ? 'hsl(43, 74%, 66%, 0.12)' : 'hsl(210, 40%, 94%)', color: resource?.status === 'Complete' ? 'hsl(173, 58%, 39%)' : resource?.status === 'In Progress' ? 'hsl(43, 74%, 66%)' : 'hsl(215, 16%, 47%)' }}>
              {resource?.status ?? 'Not Started'}
            </button>
          </div>
          <p className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>Added: {resource?.dateAdded ?? ''}</p>
        </div>
      )}
    </GlassCard>
  )
}

// ── Recommendation Card ────────────────────────────────────────────
function RecommendationCard({ rec, index }: { rec: Recommendation; index: number }) {
  return (
    <GlassCard className="transition-all duration-300 hover:shadow-lg">
      <div className="flex items-start gap-3">
        <div className="rounded-full h-7 w-7 flex items-center justify-center shrink-0 text-xs font-semibold" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
          {rec?.suggested_order ?? index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>{rec?.resource_title ?? 'Untitled'}</h4>
            <Badge variant="outline" className="text-xs font-medium border-0 shrink-0" style={{ background: getPriorityBg(rec?.priority ?? ''), color: getPriorityColor(rec?.priority ?? '') }}>
              {rec?.priority ?? 'Low'}
            </Badge>
          </div>
          <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>{rec?.reason ?? ''}</p>
          <div className="flex items-center gap-1.5 mt-2">
            <HiAcademicCap className="h-3.5 w-3.5" style={{ color: 'hsl(173, 58%, 39%)' }} />
            <span className="text-xs font-medium" style={{ color: 'hsl(173, 58%, 39%)' }}>{rec?.goal_alignment ?? ''}</span>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}

// ── Goal Card ──────────────────────────────────────────────────────
function GoalCard({ goal, resources, onDelete, onProgressChange }: { goal: Goal; resources: Resource[]; onDelete: (id: string) => void; onProgressChange: (id: string, progress: number) => void }) {
  const [expanded, setExpanded] = useState(false)
  const linkedResources = resources.filter(r => Array.isArray(goal?.linkedResourceIds) && goal.linkedResourceIds.includes(r.id))
  const completedLinked = linkedResources.filter(r => r.completed).length

  return (
    <GlassCard className="transition-all duration-300 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <HiAcademicCap className="h-5 w-5 shrink-0" style={{ color: 'hsl(222, 47%, 11%)' }} />
            <h3 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>{goal?.name ?? 'Untitled Goal'}</h3>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <Badge variant="outline" className="text-xs font-medium border-0" style={{ background: getPriorityBg(goal?.priority ?? ''), color: getPriorityColor(goal?.priority ?? '') }}>
              {goal?.priority ?? 'Low'}
            </Badge>
            <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{linkedResources.length} resources ({completedLinked} done)</span>
          </div>
        </div>
        <button onClick={() => onDelete(goal.id)} className="text-sm p-1 rounded-md transition-colors hover:bg-red-50" style={{ color: 'hsl(0, 84%, 60%)' }}>
          <HiTrash className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>Progress</span>
          <span className="text-xs font-semibold" style={{ color: 'hsl(222, 47%, 11%)' }}>{goal?.progress ?? 0}%</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'hsl(210, 40%, 94%)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${goal?.progress ?? 0}%`, background: (goal?.progress ?? 0) >= 80 ? 'hsl(173, 58%, 39%)' : (goal?.progress ?? 0) >= 40 ? 'hsl(43, 74%, 66%)' : 'hsl(12, 76%, 61%)' }} />
        </div>
      </div>

      <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 mt-3 text-xs font-medium transition-colors" style={{ color: 'hsl(215, 16%, 47%)' }}>
        {expanded ? <HiChevronUp className="h-3.5 w-3.5" /> : <HiChevronDown className="h-3.5 w-3.5" />}
        {expanded ? 'Hide Resources' : `Show Resources (${linkedResources.length})`}
      </button>

      {expanded && linkedResources.length > 0 && (
        <div className="mt-3 space-y-2">
          {linkedResources.map(r => (
            <div key={r.id} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'hsl(210, 40%, 96%)' }}>
              {getSourceIcon(r?.source_type ?? '')}
              <span className="text-xs flex-1 truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{r?.title ?? ''}</span>
              {r?.completed ? <HiCheckCircle className="h-4 w-4" style={{ color: 'hsl(173, 58%, 39%)' }} /> : <HiClock className="h-4 w-4" style={{ color: 'hsl(215, 16%, 47%)' }} />}
            </div>
          ))}
        </div>
      )}
      {expanded && linkedResources.length === 0 && (
        <p className="mt-3 text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>No resources linked to this goal yet.</p>
      )}
    </GlassCard>
  )
}

// ── Search Result Card ─────────────────────────────────────────────
function SearchResultCard({ result }: { result: SearchResult }) {
  const topics = Array.isArray(result?.topics) ? result.topics : []
  return (
    <GlassCard className="transition-all duration-300 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="rounded-lg p-2 shrink-0" style={{ background: 'hsl(210, 40%, 96%)' }}>
            {getSourceIcon(result?.source_type ?? '')}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-sm tracking-tight truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{result?.title ?? 'Untitled'}</h4>
            <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{result?.source_type ?? ''}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs font-medium border-0" style={{ background: getPriorityBg(result?.priority ?? ''), color: getPriorityColor(result?.priority ?? '') }}>
            {result?.priority ?? ''}
          </Badge>
          <div className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: 'hsl(197, 37%, 24%, 0.1)', color: 'hsl(197, 37%, 24%)' }}>
            {((result?.relevance_score ?? 0) * 100).toFixed(0)}% match
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>{result?.summary ?? ''}</p>
      <div className="flex gap-1.5 mt-2 flex-wrap">
        {topics.map((t, i) => <Badge key={i} variant="secondary" className="text-xs py-0 font-normal">{t}</Badge>)}
      </div>
    </GlassCard>
  )
}

// ── Error Boundary ─────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: 'hsl(0, 0%, 100%)' }}>
          <div className="text-center p-8 max-w-md">
            <HiExclamationTriangle className="h-10 w-10 mx-auto mb-4" style={{ color: 'hsl(0, 84%, 60%)' }} />
            <h2 className="text-xl font-semibold mb-2" style={{ color: 'hsl(222, 47%, 11%)' }}>Something went wrong</h2>
            <p className="text-sm mb-4" style={{ color: 'hsl(215, 16%, 47%)' }}>{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 rounded-[0.875rem] text-sm font-medium" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Main Page ──────────────────────────────────────────────────────
export default function Page() {
  // ─ State ─────────────────────────────────────────────────
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'library' | 'goals' | 'recommendations'>('dashboard')
  const [resources, setResources] = useState<Resource[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [goalsAnalysis, setGoalsAnalysis] = useState<GoalAnalysis[]>([])
  const [studyPlanSummary, setStudyPlanSummary] = useState('')
  const [weeklyTarget, setWeeklyTarget] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchMode, setIsSearchMode] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingAction, setLoadingAction] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleDataOn, setSampleDataOn] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  // Add resource modal state
  const [addUrl, setAddUrl] = useState('')
  const [addNotes, setAddNotes] = useState('')
  const [addFile, setAddFile] = useState<File | null>(null)

  // Goal form state
  const [newGoalName, setNewGoalName] = useState('')
  const [newGoalPriority, setNewGoalPriority] = useState('Medium')

  // Library filters
  const [filterSourceType, setFilterSourceType] = useState('All')
  const [filterPriority, setFilterPriority] = useState('All')
  const [filterStatus, setFilterStatus] = useState('All')

  // KB state
  const [kbDocuments, setKbDocuments] = useState<KBDocument[]>([])
  const [kbLoading, setKbLoading] = useState(false)
  const [kbError, setKbError] = useState('')
  const [kbFile, setKbFile] = useState<File | null>(null)

  // Search suggestions
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([])
  const [totalResults, setTotalResults] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const kbFileInputRef = useRef<HTMLInputElement>(null)

  // ─ Sample Data Toggle ───────────────────────────────────
  useEffect(() => {
    if (sampleDataOn) {
      setResources(SAMPLE_RESOURCES)
      setGoals(SAMPLE_GOALS)
      setRecommendations(SAMPLE_RECOMMENDATIONS)
      setStudyPlanSummary('Focus on completing your AI fundamentals before moving to system design. Your frontend skills are progressing well.')
      setWeeklyTarget('Complete 2 resources per week, prioritizing High priority items first.')
    } else {
      setResources([])
      setGoals([])
      setRecommendations([])
      setStudyPlanSummary('')
      setWeeklyTarget('')
      setSearchResults([])
      setIsSearchMode(false)
      setGoalsAnalysis([])
    }
  }, [sampleDataOn])

  // ─ KB Document Fetch ────────────────────────────────────
  const fetchKBDocuments = useCallback(async () => {
    setKbLoading(true)
    setKbError('')
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result?.documents)) {
        setKbDocuments(result.documents.map(d => ({ id: d?.id, fileName: d?.fileName ?? '', fileType: d?.fileType ?? '', status: d?.status, uploadedAt: d?.uploadedAt })))
      } else {
        setKbError(result?.error ?? 'Failed to fetch documents')
      }
    } catch {
      setKbError('Failed to fetch documents')
    }
    setKbLoading(false)
  }, [])

  // ─ Agent Calls ──────────────────────────────────────────
  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) return
    setIsLoading(true)
    setLoadingAction('Searching...')
    setErrorMessage('')
    setActiveAgentId(MANAGER_AGENT_ID)
    setIsSearchMode(true)
    try {
      const result = await callAIAgent(`Search my resource library for: ${query}`, MANAGER_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result
        const sr = Array.isArray(data?.search_results) ? data.search_results : []
        setSearchResults(sr)
        setTotalResults(sr.length)
        setSearchSuggestions([])
      } else {
        setErrorMessage(result?.error ?? 'Search failed')
      }
    } catch {
      setErrorMessage('Search failed. Please try again.')
    }
    setIsLoading(false)
    setActiveAgentId(null)
    setLoadingAction('')
  }, [])

  const handleAddResource = useCallback(async () => {
    if (!addUrl.trim() && !addFile) return
    setIsLoading(true)
    setLoadingAction('Categorizing resource...')
    setErrorMessage('')
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      // Upload file to KB if present
      if (addFile) {
        await uploadAndTrainDocument(RAG_ID, addFile)
      }

      const goalsStr = goals.map(g => g.name).join(', ') || 'No goals set'
      const resourceInfo = addUrl.trim() ? `URL: ${addUrl.trim()}` : `File: ${addFile?.name ?? 'uploaded file'}`
      const notesStr = addNotes.trim() ? ` Notes: ${addNotes.trim()}` : ''
      const msg = `Categorize this resource: ${resourceInfo}.${notesStr} My learning goals are: ${goalsStr}`
      const result = await callAIAgent(msg, MANAGER_AGENT_ID)

      if (result?.success) {
        const data = result?.response?.result
        const cat = data?.categorization_result
        if (cat) {
          const newResource: Resource = {
            id: generateId(),
            title: cat?.title ?? addUrl || addFile?.name || 'Untitled',
            source_type: cat?.source_type ?? 'Article',
            topics: Array.isArray(cat?.topics) ? cat.topics : [],
            priority: cat?.priority ?? 'Medium',
            summary: cat?.summary ?? '',
            relevant_goals: Array.isArray(cat?.relevant_goals) ? cat.relevant_goals : [],
            estimated_reading_time: cat?.estimated_reading_time ?? '',
            completed: false,
            dateAdded: new Date().toISOString().split('T')[0],
            status: 'Not Started',
          }
          setResources(prev => [newResource, ...prev])

          // Link to matching goals
          const relevantGoalNames = Array.isArray(cat?.relevant_goals) ? cat.relevant_goals : []
          if (relevantGoalNames.length > 0) {
            setGoals(prev => prev.map(g => {
              if (relevantGoalNames.some((rg: string) => g.name.toLowerCase().includes(rg.toLowerCase()) || rg.toLowerCase().includes(g.name.toLowerCase()))) {
                return { ...g, linkedResourceIds: [...g.linkedResourceIds, newResource.id] }
              }
              return g
            }))
          }
        }

        // Update recommendations from response
        const recs = Array.isArray(data?.recommendations) ? data.recommendations : []
        if (recs.length > 0) setRecommendations(recs)
        if (data?.study_plan_summary) setStudyPlanSummary(data.study_plan_summary)
        if (data?.weekly_target) setWeeklyTarget(data.weekly_target)
      } else {
        setErrorMessage(result?.error ?? 'Failed to add resource')
      }
    } catch {
      setErrorMessage('Failed to add resource. Please try again.')
    }

    setShowAddModal(false)
    setAddUrl('')
    setAddNotes('')
    setAddFile(null)
    setIsLoading(false)
    setActiveAgentId(null)
    setLoadingAction('')
  }, [addUrl, addNotes, addFile, goals])

  const handleGetRecommendations = useCallback(async () => {
    setIsLoading(true)
    setLoadingAction('Getting recommendations...')
    setErrorMessage('')
    setActiveAgentId(MANAGER_AGENT_ID)
    try {
      const goalsStr = goals.map(g => `${g.name} (${g.progress}% complete)`).join(', ') || 'No goals set'
      const resourcesStr = resources.map(r => `${r.title} [${r.status}]`).join(', ') || 'No resources yet'
      const msg = `Give me study recommendations. My goals: ${goalsStr}. My resources: ${resourcesStr}`
      const result = await callAIAgent(msg, MANAGER_AGENT_ID)

      if (result?.success) {
        const data = result?.response?.result
        const recs = Array.isArray(data?.recommendations) ? data.recommendations : []
        if (recs.length > 0) setRecommendations(recs)
        if (data?.study_plan_summary) setStudyPlanSummary(data.study_plan_summary)
        if (data?.weekly_target) setWeeklyTarget(data.weekly_target)
        const ga = Array.isArray(data?.goals_analysis) ? data.goals_analysis : []
        if (ga.length > 0) setGoalsAnalysis(ga)
      } else {
        setErrorMessage(result?.error ?? 'Failed to get recommendations')
      }
    } catch {
      setErrorMessage('Failed to get recommendations. Please try again.')
    }
    setIsLoading(false)
    setActiveAgentId(null)
    setLoadingAction('')
  }, [goals, resources])

  const handleToggleComplete = useCallback((id: string) => {
    setResources(prev => prev.map(r => r.id === id ? { ...r, completed: !r.completed, status: r.completed ? 'In Progress' : 'Complete' as Resource['status'] } : r))
  }, [])

  const handleToggleStatus = useCallback((id: string) => {
    setResources(prev => prev.map(r => {
      if (r.id !== id) return r
      const statusCycle: Resource['status'][] = ['Not Started', 'In Progress', 'Complete']
      const currentIdx = statusCycle.indexOf(r.status)
      const nextStatus = statusCycle[(currentIdx + 1) % 3]
      return { ...r, status: nextStatus, completed: nextStatus === 'Complete' }
    }))
  }, [])

  const handleAddGoal = useCallback(() => {
    if (!newGoalName.trim()) return
    const newGoal: Goal = {
      id: generateId(),
      name: newGoalName.trim(),
      priority: newGoalPriority,
      progress: 0,
      linkedResourceIds: [],
    }
    setGoals(prev => [...prev, newGoal])
    setNewGoalName('')
    setNewGoalPriority('Medium')
  }, [newGoalName, newGoalPriority])

  const handleDeleteGoal = useCallback((id: string) => {
    setGoals(prev => prev.filter(g => g.id !== id))
  }, [])

  const handleGoalProgressChange = useCallback((id: string, progress: number) => {
    setGoals(prev => prev.map(g => g.id === id ? { ...g, progress } : g))
  }, [])

  const handleKBUpload = useCallback(async () => {
    if (!kbFile) return
    setKbLoading(true)
    setKbError('')
    try {
      const result = await uploadAndTrainDocument(RAG_ID, kbFile)
      if (result?.success) {
        setKbFile(null)
        await fetchKBDocuments()
      } else {
        setKbError(result?.error ?? 'Upload failed')
      }
    } catch {
      setKbError('Upload failed')
    }
    setKbLoading(false)
  }, [kbFile, fetchKBDocuments])

  const handleKBDelete = useCallback(async (fileName: string) => {
    setKbLoading(true)
    setKbError('')
    try {
      const result = await deleteDocuments(RAG_ID, [fileName])
      if (result?.success) {
        setKbDocuments(prev => prev.filter(d => d.fileName !== fileName))
      } else {
        setKbError(result?.error ?? 'Delete failed')
      }
    } catch {
      setKbError('Delete failed')
    }
    setKbLoading(false)
  }, [])

  // ─ Filtered Resources ──────────────────────────────────
  const filteredResources = resources.filter(r => {
    if (filterSourceType !== 'All' && (r?.source_type ?? '') !== filterSourceType) return false
    if (filterPriority !== 'All' && (r?.priority ?? '') !== filterPriority) return false
    if (filterStatus !== 'All' && (r?.status ?? '') !== filterStatus) return false
    return true
  })

  // ─ Stats ────────────────────────────────────────────────
  const totalResources = resources.length
  const completedResources = resources.filter(r => r.completed).length
  const activeGoals = goals.length

  // ─ Nav Items ────────────────────────────────────────────
  const navItems = [
    { key: 'dashboard' as const, label: 'Dashboard', icon: <HiSquares2X2 className="h-5 w-5" /> },
    { key: 'library' as const, label: 'Resource Library', icon: <HiFolderOpen className="h-5 w-5" /> },
    { key: 'goals' as const, label: 'Learning Goals', icon: <HiAcademicCap className="h-5 w-5" /> },
    { key: 'recommendations' as const, label: 'Recommendations', icon: <HiLightBulb className="h-5 w-5" /> },
  ]

  // ─ Agents Info ──────────────────────────────────────────
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Resource Library Manager', purpose: 'Orchestrates all study operations' },
    { id: CATEGORIZATION_AGENT_ID, name: 'Categorization Agent', purpose: 'Classifies resources by topic & priority' },
    { id: SEARCH_AGENT_ID, name: 'Search Agent', purpose: 'Searches knowledge base' },
    { id: RECOMMENDATION_AGENT_ID, name: 'Recommendation Agent', purpose: 'Generates study plans' },
  ]

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen font-sans" >
        <div className="flex min-h-screen" style={{ background: 'linear-gradient(135deg, hsl(210, 20%, 97%) 0%, hsl(220, 25%, 95%) 35%, hsl(200, 20%, 96%) 70%, hsl(230, 15%, 97%) 100%)' }}>

          {/* ── Sidebar ─────────────────────────────────────── */}
          <aside className={`${sidebarCollapsed ? 'w-16' : 'w-64'} transition-all duration-300 flex flex-col border-r shrink-0`} style={{ background: 'hsl(210, 40%, 97%)', borderColor: 'hsl(214, 32%, 91%)' }}>
            {/* Logo */}
            <div className="flex items-center gap-3 px-4 py-5 border-b" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
              <div className="rounded-xl p-2 shrink-0" style={{ background: 'hsl(222, 47%, 11%)' }}>
                <HiBookOpen className="h-5 w-5" style={{ color: 'hsl(210, 40%, 98%)' }} />
              </div>
              {!sidebarCollapsed && <span className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>StudyFlow</span>}
            </div>

            {/* Nav */}
            <nav className="flex-1 py-3 px-2 space-y-1">
              {navItems.map(item => (
                <button key={item.key} onClick={() => { setActiveScreen(item.key); setIsSearchMode(false); setSearchResults([]); setSearchQuery(''); }} className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${sidebarCollapsed ? 'justify-center' : ''}`} style={{ background: activeScreen === item.key ? 'hsl(222, 47%, 11%)' : 'transparent', color: activeScreen === item.key ? 'hsl(210, 40%, 98%)' : 'hsl(215, 16%, 47%)' }}>
                  {item.icon}
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              ))}
            </nav>

            {/* Collapse Toggle */}
            <div className="p-3 border-t" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
              <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="w-full flex items-center justify-center rounded-lg p-2 transition-colors" style={{ color: 'hsl(215, 16%, 47%)' }}>
                {sidebarCollapsed ? <HiChevronRight className="h-5 w-5" /> : <HiChevronLeft className="h-5 w-5" />}
              </button>
            </div>
          </aside>

          {/* ── Main Content ────────────────────────────────── */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">

            {/* ── Top Header ──────────────────────────────── */}
            <header className="flex items-center gap-4 px-6 py-4 border-b shrink-0" style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(16px)', borderColor: 'hsl(214, 32%, 91%)' }}>
              <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="md:hidden rounded-lg p-2" style={{ color: 'hsl(222, 47%, 11%)' }}>
                <HiBars3 className="h-5 w-5" />
              </button>

              {/* Search Bar */}
              <div className="flex-1 max-w-xl relative">
                <div className="relative">
                  <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'hsl(215, 16%, 47%)' }} />
                  <Input placeholder="Search resources..." className="pl-10 rounded-xl border" style={{ borderColor: 'hsl(214, 32%, 91%)', background: 'hsl(210, 40%, 97%)' }} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(searchQuery) }} />
                </div>
              </div>

              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2 shrink-0">
                <Label htmlFor="sample-data" className="text-xs font-medium cursor-pointer" style={{ color: 'hsl(215, 16%, 47%)' }}>Sample Data</Label>
                <Switch id="sample-data" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>

              {/* User Avatar */}
              <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0" style={{ background: 'hsl(222, 47%, 11%)' }}>
                <HiUserCircle className="h-6 w-6" style={{ color: 'hsl(210, 40%, 98%)' }} />
              </div>
            </header>

            {/* ── Content Area ────────────────────────────── */}
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-6">

                {/* Loading Banner */}
                {isLoading && (
                  <div className="rounded-xl p-4 flex items-center gap-3 animate-pulse" style={{ background: 'hsl(222, 47%, 11%, 0.06)', border: '1px solid hsl(214, 32%, 91%)' }}>
                    <HiArrowPath className="h-5 w-5 animate-spin" style={{ color: 'hsl(222, 47%, 11%)' }} />
                    <span className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>{loadingAction || 'Processing...'}</span>
                  </div>
                )}

                {/* Error Banner */}
                {errorMessage && (
                  <div className="rounded-xl p-4 flex items-center justify-between" style={{ background: 'hsl(0, 84%, 60%, 0.08)', border: '1px solid hsl(0, 84%, 60%, 0.2)' }}>
                    <div className="flex items-center gap-2">
                      <HiExclamationTriangle className="h-5 w-5" style={{ color: 'hsl(0, 84%, 60%)' }} />
                      <span className="text-sm" style={{ color: 'hsl(0, 84%, 60%)' }}>{errorMessage}</span>
                    </div>
                    <button onClick={() => setErrorMessage('')} className="p-1 rounded" style={{ color: 'hsl(0, 84%, 60%)' }}>
                      <HiXMark className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* ═══════ DASHBOARD ═══════════════════════════ */}
                {activeScreen === 'dashboard' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'hsl(222, 47%, 11%)', letterSpacing: '-0.01em' }}>Dashboard</h1>
                        <p className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>Your study overview at a glance</p>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={() => setShowAddModal(true)} className="rounded-xl gap-2" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                          <HiPlus className="h-4 w-4" /> Add Resource
                        </Button>
                        <Button onClick={handleGetRecommendations} variant="outline" className="rounded-xl gap-2" disabled={isLoading} style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                          <HiSparkles className="h-4 w-4" /> Get Recommendations
                        </Button>
                      </div>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <StatCard icon={<HiFolderOpen className="h-6 w-6" />} label="Total Resources" value={totalResources} color="hsl(197, 37%, 24%)" />
                      <StatCard icon={<HiCheckCircle className="h-6 w-6" />} label="Completed" value={completedResources} color="hsl(173, 58%, 39%)" />
                      <StatCard icon={<HiAcademicCap className="h-6 w-6" />} label="Active Goals" value={activeGoals} color="hsl(12, 76%, 61%)" />
                    </div>

                    {/* Main Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                      {/* Recent Resources - 2/3 */}
                      <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Recent Resources</h2>
                          <button onClick={() => setActiveScreen('library')} className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>View All</button>
                        </div>

                        {resources.length === 0 && !isLoading ? (
                          <GlassCard className="flex flex-col items-center justify-center py-12">
                            <HiFolderOpen className="h-12 w-12 mb-3" style={{ color: 'hsl(214, 32%, 91%)' }} />
                            <p className="font-medium text-sm mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>No resources yet</p>
                            <p className="text-xs mb-4" style={{ color: 'hsl(215, 16%, 47%)' }}>Add your first resource to get started with AI-powered organization</p>
                            <Button onClick={() => setShowAddModal(true)} className="rounded-xl gap-2" size="sm" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                              <HiPlus className="h-3.5 w-3.5" /> Add Resource
                            </Button>
                          </GlassCard>
                        ) : isLoading && resources.length === 0 ? (
                          <div className="space-y-3">
                            <SkeletonCard /><SkeletonCard /><SkeletonCard />
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {resources.slice(0, 5).map(r => (
                              <ResourceCard key={r.id} resource={r} onToggleComplete={handleToggleComplete} onToggleStatus={handleToggleStatus} />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Column */}
                      <div className="space-y-6">
                        {/* Goals Progress */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Goals Progress</h2>
                            <button onClick={() => setActiveScreen('goals')} className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>Manage</button>
                          </div>

                          {goals.length === 0 ? (
                            <GlassCard className="py-8 flex flex-col items-center">
                              <HiAcademicCap className="h-8 w-8 mb-2" style={{ color: 'hsl(214, 32%, 91%)' }} />
                              <p className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>Set learning goals to track progress</p>
                            </GlassCard>
                          ) : (
                            <div className="space-y-3">
                              {goals.map(g => (
                                <GlassCard key={g.id}>
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium tracking-tight truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{g.name}</span>
                                    <Badge variant="outline" className="text-xs border-0 shrink-0" style={{ background: getPriorityBg(g.priority), color: getPriorityColor(g.priority) }}>{g.priority}</Badge>
                                  </div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{g.progress}%</span>
                                  </div>
                                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'hsl(210, 40%, 94%)' }}>
                                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${g.progress}%`, background: g.progress >= 80 ? 'hsl(173, 58%, 39%)' : g.progress >= 40 ? 'hsl(43, 74%, 66%)' : 'hsl(12, 76%, 61%)' }} />
                                  </div>
                                </GlassCard>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Recommendations Panel */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Top Recommendations</h2>
                            <button onClick={() => setActiveScreen('recommendations')} className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>See All</button>
                          </div>

                          {recommendations.length === 0 ? (
                            <GlassCard className="py-8 flex flex-col items-center">
                              <HiLightBulb className="h-8 w-8 mb-2" style={{ color: 'hsl(214, 32%, 91%)' }} />
                              <p className="text-xs text-center" style={{ color: 'hsl(215, 16%, 47%)' }}>Click &quot;Get Recommendations&quot; for AI-powered study suggestions</p>
                            </GlassCard>
                          ) : (
                            <div className="space-y-2">
                              {recommendations.slice(0, 3).map((rec, i) => (
                                <GlassCard key={i}>
                                  <div className="flex items-start gap-2">
                                    <div className="rounded-full h-5 w-5 flex items-center justify-center shrink-0 text-xs font-semibold" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>{rec?.suggested_order ?? i + 1}</div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium tracking-tight truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{rec?.resource_title ?? ''}</p>
                                      <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'hsl(215, 16%, 47%)' }}>{rec?.reason ?? ''}</p>
                                    </div>
                                  </div>
                                </GlassCard>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Study Plan Summary */}
                    {studyPlanSummary && (
                      <GlassCard>
                        <div className="flex items-center gap-2 mb-3">
                          <HiRocketLaunch className="h-5 w-5" style={{ color: 'hsl(12, 76%, 61%)' }} />
                          <h3 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Study Plan</h3>
                        </div>
                        <div className="text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>
                          {renderMarkdown(studyPlanSummary)}
                        </div>
                        {weeklyTarget && (
                          <div className="mt-3 px-3 py-2 rounded-lg" style={{ background: 'hsl(210, 40%, 96%)' }}>
                            <span className="text-xs font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Weekly Target: </span>
                            <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{weeklyTarget}</span>
                          </div>
                        )}
                      </GlassCard>
                    )}
                  </div>
                )}

                {/* ═══════ RESOURCE LIBRARY ═════════════════════ */}
                {activeScreen === 'library' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'hsl(222, 47%, 11%)', letterSpacing: '-0.01em' }}>Resource Library</h1>
                        <p className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>Manage and search your study materials</p>
                      </div>
                      <Button onClick={() => setShowAddModal(true)} className="rounded-xl gap-2" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                        <HiPlus className="h-4 w-4" /> Add Resource
                      </Button>
                    </div>

                    {/* Search & Filters */}
                    <GlassCard>
                      <div className="flex flex-col md:flex-row gap-3">
                        <div className="flex-1 relative">
                          <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: 'hsl(215, 16%, 47%)' }} />
                          <Input placeholder="Search resources in your library..." className="pl-10 rounded-xl" style={{ borderColor: 'hsl(214, 32%, 91%)', background: 'white' }} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(searchQuery) }} />
                        </div>
                        <Button onClick={() => handleSearch(searchQuery)} className="rounded-xl gap-2 shrink-0" disabled={isLoading || !searchQuery.trim()} style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                          <HiMagnifyingGlass className="h-4 w-4" /> Search
                        </Button>
                        {isSearchMode && (
                          <Button onClick={() => { setIsSearchMode(false); setSearchResults([]); setSearchQuery(''); }} variant="outline" className="rounded-xl gap-2 shrink-0" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                            <HiXMark className="h-4 w-4" /> Clear Search
                          </Button>
                        )}
                      </div>

                      {/* Filters */}
                      <div className="flex flex-wrap gap-3 mt-3">
                        <Select value={filterSourceType} onValueChange={setFilterSourceType}>
                          <SelectTrigger className="w-36 rounded-xl text-sm" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                            <SelectValue placeholder="Source Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All">All Types</SelectItem>
                            <SelectItem value="Article">Article</SelectItem>
                            <SelectItem value="Video">Video</SelectItem>
                            <SelectItem value="PDF">PDF</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterPriority} onValueChange={setFilterPriority}>
                          <SelectTrigger className="w-36 rounded-xl text-sm" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                            <SelectValue placeholder="Priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All">All Priorities</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="Low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                          <SelectTrigger className="w-36 rounded-xl text-sm" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All">All Status</SelectItem>
                            <SelectItem value="Not Started">Not Started</SelectItem>
                            <SelectItem value="In Progress">In Progress</SelectItem>
                            <SelectItem value="Complete">Complete</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </GlassCard>

                    {/* Search Results Mode */}
                    {isSearchMode && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <HiMagnifyingGlass className="h-4 w-4" style={{ color: 'hsl(215, 16%, 47%)' }} />
                          <span className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Search Results</span>
                          <Badge variant="secondary" className="text-xs">{totalResults} found</Badge>
                        </div>
                        {isLoading ? (
                          <div className="space-y-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
                        ) : searchResults.length === 0 ? (
                          <GlassCard className="py-10 flex flex-col items-center">
                            <HiMagnifyingGlass className="h-10 w-10 mb-3" style={{ color: 'hsl(214, 32%, 91%)' }} />
                            <p className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>No results found</p>
                            <p className="text-xs mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>Try a different search query</p>
                          </GlassCard>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {searchResults.map((sr, i) => <SearchResultCard key={i} result={sr} />)}
                          </div>
                        )}
                        {searchSuggestions.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>Suggestions:</span>
                            {searchSuggestions.map((s, i) => (
                              <button key={i} onClick={() => { setSearchQuery(s); handleSearch(s); }} className="text-xs px-2 py-1 rounded-full" style={{ background: 'hsl(210, 40%, 96%)', color: 'hsl(222, 47%, 11%)' }}>{s}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Resource Grid */}
                    {!isSearchMode && (
                      <div>
                        {filteredResources.length === 0 && !isLoading ? (
                          <GlassCard className="flex flex-col items-center justify-center py-12">
                            <HiFolderOpen className="h-12 w-12 mb-3" style={{ color: 'hsl(214, 32%, 91%)' }} />
                            <p className="font-medium text-sm mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>
                              {resources.length === 0 ? 'No resources yet' : 'No resources match your filters'}
                            </p>
                            <p className="text-xs mb-4" style={{ color: 'hsl(215, 16%, 47%)' }}>
                              {resources.length === 0 ? 'Add your first resource to get organized' : 'Try adjusting your filters'}
                            </p>
                            {resources.length === 0 && (
                              <Button onClick={() => setShowAddModal(true)} className="rounded-xl gap-2" size="sm" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                                <HiPlus className="h-3.5 w-3.5" /> Add Resource
                              </Button>
                            )}
                          </GlassCard>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredResources.map(r => (
                              <ResourceCard key={r.id} resource={r} onToggleComplete={handleToggleComplete} onToggleStatus={handleToggleStatus} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Knowledge Base Section */}
                    <Separator />
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Knowledge Base</h2>
                          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 16%, 47%)' }}>Upload documents to enhance AI search and recommendations</p>
                        </div>
                        <Button onClick={fetchKBDocuments} variant="outline" size="sm" className="rounded-xl gap-2" disabled={kbLoading} style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                          <HiArrowPath className={`h-3.5 w-3.5 ${kbLoading ? 'animate-spin' : ''}`} /> Refresh
                        </Button>
                      </div>

                      {/* Upload Zone */}
                      <GlassCard>
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="flex-1 w-full">
                            <div onClick={() => kbFileInputRef.current?.click()} className="border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors hover:border-gray-400" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                              <HiArrowUpTray className="h-8 w-8 mb-2" style={{ color: 'hsl(215, 16%, 47%)' }} />
                              <p className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>
                                {kbFile ? kbFile.name : 'Click to upload a document'}
                              </p>
                              <p className="text-xs mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>PDF, DOCX, or TXT</p>
                            </div>
                            <input ref={kbFileInputRef} type="file" className="hidden" accept=".pdf,.docx,.txt" onChange={(e) => { if (e.target.files?.[0]) setKbFile(e.target.files[0]) }} />
                          </div>
                          <Button onClick={handleKBUpload} disabled={!kbFile || kbLoading} className="rounded-xl gap-2 shrink-0" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                            {kbLoading ? <HiArrowPath className="h-4 w-4 animate-spin" /> : <HiArrowUpTray className="h-4 w-4" />}
                            Upload & Train
                          </Button>
                        </div>
                        {kbError && (
                          <div className="mt-3 flex items-center gap-2 text-sm" style={{ color: 'hsl(0, 84%, 60%)' }}>
                            <HiExclamationTriangle className="h-4 w-4" /> {kbError}
                          </div>
                        )}
                      </GlassCard>

                      {/* KB Documents List */}
                      {kbDocuments.length > 0 && (
                        <div className="space-y-2">
                          {kbDocuments.map((doc, i) => (
                            <GlassCard key={i} className="flex items-center justify-between py-3">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <HiDocument className="h-5 w-5 shrink-0" style={{ color: 'hsl(197, 37%, 24%)' }} />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{doc?.fileName ?? ''}</p>
                                  <p className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>
                                    {doc?.fileType ?? ''} {doc?.status ? ` - ${doc.status}` : ''}
                                  </p>
                                </div>
                              </div>
                              <button onClick={() => handleKBDelete(doc.fileName)} className="p-1.5 rounded-lg transition-colors hover:bg-red-50" style={{ color: 'hsl(0, 84%, 60%)' }}>
                                <HiTrash className="h-4 w-4" />
                              </button>
                            </GlassCard>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ═══════ LEARNING GOALS ═══════════════════════ */}
                {activeScreen === 'goals' && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'hsl(222, 47%, 11%)', letterSpacing: '-0.01em' }}>Learning Goals</h1>
                      <p className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>Define and track your learning objectives</p>
                    </div>

                    {/* Add Goal Form */}
                    <GlassCard>
                      <h3 className="font-semibold text-sm mb-3 tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Add New Goal</h3>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <Input placeholder="e.g., Master React Server Components" className="rounded-xl flex-1" style={{ borderColor: 'hsl(214, 32%, 91%)' }} value={newGoalName} onChange={(e) => setNewGoalName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') handleAddGoal() }} />
                        <Select value={newGoalPriority} onValueChange={setNewGoalPriority}>
                          <SelectTrigger className="w-32 rounded-xl" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                            <SelectValue placeholder="Priority" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="Low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button onClick={handleAddGoal} disabled={!newGoalName.trim()} className="rounded-xl gap-2" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                          <HiPlus className="h-4 w-4" /> Add Goal
                        </Button>
                      </div>
                    </GlassCard>

                    {/* Goals List */}
                    {goals.length === 0 ? (
                      <GlassCard className="flex flex-col items-center justify-center py-12">
                        <HiAcademicCap className="h-12 w-12 mb-3" style={{ color: 'hsl(214, 32%, 91%)' }} />
                        <p className="font-medium text-sm mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>No learning goals yet</p>
                        <p className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>Add goals above to track your learning progress and get personalized recommendations</p>
                      </GlassCard>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {goals.map(g => (
                          <GoalCard key={g.id} goal={g} resources={resources} onDelete={handleDeleteGoal} onProgressChange={handleGoalProgressChange} />
                        ))}
                      </div>
                    )}

                    {/* Goals Analysis */}
                    {goalsAnalysis.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>AI Goals Analysis</h2>
                        <div className="space-y-3">
                          {goalsAnalysis.map((ga, i) => (
                            <GlassCard key={i}>
                              <div className="flex items-start gap-3">
                                <div className="rounded-lg p-2 shrink-0" style={{ background: 'hsl(173, 58%, 39%, 0.1)' }}>
                                  <HiChartBar className="h-5 w-5" style={{ color: 'hsl(173, 58%, 39%)' }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>{ga?.goal ?? ''}</h4>
                                  <div className="mt-2">
                                    <span className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>Progress Assessment:</span>
                                    <div className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>{renderMarkdown(ga?.progress_assessment ?? '')}</div>
                                  </div>
                                  <div className="mt-2">
                                    <span className="text-xs font-medium" style={{ color: 'hsl(215, 16%, 47%)' }}>Next Steps:</span>
                                    <div className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>{renderMarkdown(ga?.next_steps ?? '')}</div>
                                  </div>
                                </div>
                              </div>
                            </GlassCard>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ═══════ RECOMMENDATIONS ══════════════════════ */}
                {activeScreen === 'recommendations' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'hsl(222, 47%, 11%)', letterSpacing: '-0.01em' }}>Recommendations</h1>
                        <p className="text-sm mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>AI-powered study suggestions tailored to your goals</p>
                      </div>
                      <Button onClick={handleGetRecommendations} className="rounded-xl gap-2" disabled={isLoading} style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                        {isLoading ? <HiArrowPath className="h-4 w-4 animate-spin" /> : <HiSparkles className="h-4 w-4" />}
                        Refresh Recommendations
                      </Button>
                    </div>

                    {/* Study Plan Summary */}
                    {studyPlanSummary && (
                      <GlassCard>
                        <div className="flex items-center gap-2 mb-3">
                          <HiRocketLaunch className="h-5 w-5" style={{ color: 'hsl(12, 76%, 61%)' }} />
                          <h3 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Study Plan Summary</h3>
                        </div>
                        <div className="text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>
                          {renderMarkdown(studyPlanSummary)}
                        </div>
                        {weeklyTarget && (
                          <div className="mt-3 px-3 py-2 rounded-lg flex items-center gap-2" style={{ background: 'hsl(210, 40%, 96%)' }}>
                            <HiArrowTrendingUp className="h-4 w-4 shrink-0" style={{ color: 'hsl(173, 58%, 39%)' }} />
                            <span className="text-xs font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Weekly Target: </span>
                            <span className="text-xs" style={{ color: 'hsl(215, 16%, 47%)' }}>{weeklyTarget}</span>
                          </div>
                        )}
                      </GlassCard>
                    )}

                    {/* Recommendations List */}
                    {isLoading ? (
                      <div className="space-y-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
                    ) : recommendations.length === 0 ? (
                      <GlassCard className="flex flex-col items-center justify-center py-12">
                        <HiSparkles className="h-12 w-12 mb-3" style={{ color: 'hsl(214, 32%, 91%)' }} />
                        <p className="font-medium text-sm mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>No recommendations yet</p>
                        <p className="text-xs mb-4 text-center max-w-sm" style={{ color: 'hsl(215, 16%, 47%)' }}>Add some resources and learning goals, then click &quot;Refresh Recommendations&quot; for personalized study suggestions</p>
                        <Button onClick={handleGetRecommendations} className="rounded-xl gap-2" size="sm" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                          <HiSparkles className="h-3.5 w-3.5" /> Get Recommendations
                        </Button>
                      </GlassCard>
                    ) : (
                      <div className="space-y-4">
                        {recommendations.map((rec, i) => (
                          <RecommendationCard key={i} rec={rec} index={i} />
                        ))}
                      </div>
                    )}

                    {/* Goals Analysis */}
                    {goalsAnalysis.length > 0 && (
                      <div className="space-y-4">
                        <h2 className="font-semibold text-base tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Goals Analysis</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {goalsAnalysis.map((ga, i) => (
                            <GlassCard key={i}>
                              <div className="flex items-center gap-2 mb-3">
                                <HiAcademicCap className="h-5 w-5" style={{ color: 'hsl(197, 37%, 24%)' }} />
                                <h4 className="font-semibold text-sm tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>{ga?.goal ?? ''}</h4>
                              </div>
                              <div className="space-y-3">
                                <div>
                                  <p className="text-xs font-semibold mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>Progress</p>
                                  <div className="text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>{renderMarkdown(ga?.progress_assessment ?? '')}</div>
                                </div>
                                <Separator />
                                <div>
                                  <p className="text-xs font-semibold mb-1" style={{ color: 'hsl(222, 47%, 11%)' }}>Next Steps</p>
                                  <div className="text-sm leading-relaxed" style={{ color: 'hsl(215, 16%, 47%)' }}>{renderMarkdown(ga?.next_steps ?? '')}</div>
                                </div>
                              </div>
                            </GlassCard>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Agent Info Section ──────────────────────── */}
                <Separator className="mt-8" />
                <div className="mt-4">
                  <GlassCard>
                    <div className="flex items-center gap-2 mb-3">
                      <HiCpuChip className="h-4 w-4" style={{ color: 'hsl(222, 47%, 11%)' }} />
                      <h3 className="font-semibold text-xs tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Powered by AI Agents</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {agents.map(agent => (
                        <div key={agent.id} className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: activeAgentId === agent.id ? 'hsl(222, 47%, 11%, 0.06)' : 'transparent' }}>
                          <div className={`h-2 w-2 rounded-full shrink-0 ${activeAgentId === agent.id ? 'animate-pulse' : ''}`} style={{ background: activeAgentId === agent.id ? 'hsl(173, 58%, 39%)' : 'hsl(214, 32%, 91%)' }} />
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{agent.name}</p>
                            <p className="text-xs truncate" style={{ color: 'hsl(215, 16%, 47%)' }}>{agent.purpose}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </div>

              </div>
            </ScrollArea>
          </main>
        </div>

        {/* ── Add Resource Modal ────────────────────────────── */}
        <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
          <DialogContent className="rounded-[0.875rem] max-w-lg" style={{ background: 'white' }}>
            <DialogHeader>
              <DialogTitle className="font-semibold text-lg tracking-tight" style={{ color: 'hsl(222, 47%, 11%)' }}>Add Resource</DialogTitle>
              <DialogDescription className="text-sm" style={{ color: 'hsl(215, 16%, 47%)' }}>Add a URL or upload a file. The AI will categorize and organize it for you.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-2">
              {/* URL Input */}
              <div>
                <Label htmlFor="add-url" className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Resource URL</Label>
                <Input id="add-url" placeholder="https://example.com/article" className="mt-1.5 rounded-xl" style={{ borderColor: 'hsl(214, 32%, 91%)' }} value={addUrl} onChange={(e) => setAddUrl(e.target.value)} />
              </div>

              {/* File Upload */}
              <div>
                <Label className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Upload File</Label>
                <div onClick={() => fileInputRef.current?.click()} className="mt-1.5 border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors hover:border-gray-400" style={{ borderColor: 'hsl(214, 32%, 91%)' }}>
                  <HiArrowUpTray className="h-8 w-8 mb-2" style={{ color: 'hsl(215, 16%, 47%)' }} />
                  <p className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>
                    {addFile ? addFile.name : 'Click to upload'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'hsl(215, 16%, 47%)' }}>PDF, DOCX, or TXT</p>
                </div>
                <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.docx,.txt" onChange={(e) => { if (e.target.files?.[0]) setAddFile(e.target.files[0]) }} />
                {addFile && (
                  <div className="flex items-center gap-2 mt-2">
                    <HiDocument className="h-4 w-4" style={{ color: 'hsl(197, 37%, 24%)' }} />
                    <span className="text-xs flex-1 truncate" style={{ color: 'hsl(222, 47%, 11%)' }}>{addFile.name}</span>
                    <button onClick={() => setAddFile(null)} className="p-1 rounded" style={{ color: 'hsl(0, 84%, 60%)' }}>
                      <HiXMark className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="add-notes" className="text-sm font-medium" style={{ color: 'hsl(222, 47%, 11%)' }}>Notes (optional)</Label>
                <Textarea id="add-notes" placeholder="Any additional context about this resource..." className="mt-1.5 rounded-xl" rows={3} style={{ borderColor: 'hsl(214, 32%, 91%)' }} value={addNotes} onChange={(e) => setAddNotes(e.target.value)} />
              </div>

              {/* Submit */}
              <Button onClick={handleAddResource} disabled={isLoading || (!addUrl.trim() && !addFile)} className="w-full rounded-xl gap-2 py-5" style={{ background: 'hsl(222, 47%, 11%)', color: 'hsl(210, 40%, 98%)' }}>
                {isLoading ? (
                  <><HiArrowPath className="h-4 w-4 animate-spin" /> Processing...</>
                ) : (
                  <><HiSparkles className="h-4 w-4" /> Add & Organize</>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
