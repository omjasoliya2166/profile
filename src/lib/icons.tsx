import {
  Atom, Clock, Cloud, Code2, Database, Flag, Flame, GitBranch, Globe, Layout, MessageSquare, Palette,
  Puzzle, Send, Server, Sparkles, Terminal, Users, Cpu, Wrench, BookOpen, Brain, Layers, Shield,
  type LucideIcon,
} from 'lucide-react'

/** Icon names an admin can pick for a skill. Stored as a plain string in `skills.icon`. */
export const SKILL_ICONS: Record<string, LucideIcon> = {
  code: Code2,
  atom: Atom,
  globe: Globe,
  palette: Palette,
  layout: Layout,
  server: Server,
  database: Database,
  flame: Flame,
  cloud: Cloud,
  git: GitBranch,
  send: Send,
  terminal: Terminal,
  users: Users,
  flag: Flag,
  puzzle: Puzzle,
  message: MessageSquare,
  clock: Clock,
  cpu: Cpu,
  wrench: Wrench,
  book: BookOpen,
  brain: Brain,
  layers: Layers,
  shield: Shield,
  sparkles: Sparkles,
}

export function SkillIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && SKILL_ICONS[name]) || Code2
  return <Icon className={className} aria-hidden />
}
