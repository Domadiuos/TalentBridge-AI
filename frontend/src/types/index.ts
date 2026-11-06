export type IconName =
  | 'overview' | 'students' | 'skills' | 'projects'
  | 'opportunities' | 'engineers' | 'reports' | 'settings'
  | 'search' | 'bell' | 'menu' | 'close' | 'sparkle'
  | 'award' | 'message' | 'check' | 'arrowUp';

export type NavId =
  | 'overview' | 'students' | 'skills' | 'projects'
  | 'opportunities' | 'engineers' | 'reports' | 'settings'
  | 'ai-analysis' | 'student-portal';

export interface NavItem {
  id: NavId;
  label: string;
  icon: IconName;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  note: string;
  icon: IconName;
}

export interface Student {
  id: string;
  name: string;
  department: string;
  skills: string[];
  progress: number;
}

export type ActivityType = 'certificate' | 'project' | 'skill' | 'feedback';

export interface Activity {
  id: string;
  student: string;
  description: string;
  time: string;
  type: ActivityType;
}

export type ProjectStatus = 'Planned' | 'In progress' | 'In review' | 'Completed';

export interface Project {
  id: string;
  title: string;
  lead: string;
  teamSize: number;
  status: ProjectStatus;
  progress: number;
  updated: string;
}

export interface SuggestedSkill {
  id: string;
  skill: string;
  student: string;
  evidence: string;
  confidence: 'High' | 'Medium';
}

export interface SuggestedOpportunity {
  id: string;
  title: string;
  company: string;
  matches: number;
  rationale: string;
}

export interface CurrentUser {
  name: string;
  role: string;
}

