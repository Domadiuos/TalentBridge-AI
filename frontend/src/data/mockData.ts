// MOCK DATA ONLY. All names, companies and figures are fictional demo data.

import type {
  Activity,
  CurrentUser,
  Project,
  StatItem,
  Student,
  SuggestedOpportunity,
  SuggestedSkill,
} from '../types';

export const currentUser: CurrentUser = {
  name: 'Demo Admin',
  role: 'Factory administrator',
};

export const stats: StatItem[] = [
  { id: 'students', label: 'Total students', value: '248', change: '+12', note: 'this month', icon: 'students' },
  { id: 'projects', label: 'Active projects', value: '18', change: '+3', note: 'since last month', icon: 'projects' },
  { id: 'skills', label: 'Skills tracked', value: '142', change: '+9', note: 'this month', icon: 'skills' },
  { id: 'profiles', label: 'Profiles 75%+ complete', value: '37', change: '+5', note: 'profile completion only', icon: 'check' },
];

export const topStudents: Student[] = [
  {
    id: 's1',
    name: 'Omar Hassan',
    department: 'Mechatronics Engineering',
    skills: ['PLC Programming', 'Siemens TIA Portal', 'Industrial Networking', 'Python'],
    progress: 92,
  },
  {
    id: 's2',
    name: 'Salma Adel',
    department: 'Industrial Automation',
    skills: ['Robotics (ROS)', 'Computer Vision', 'Python', 'CAD'],
    progress: 88,
  },
  {
    id: 's3',
    name: 'Youssef Mostafa',
    department: 'Mechanical Production',
    skills: ['CNC Machining', 'SolidWorks', 'Lean Manufacturing'],
    progress: 81,
  },
  {
    id: 's4',
    name: 'Mariam Khaled',
    department: 'Electrical Power',
    skills: ['Power Systems', 'MATLAB', 'Energy Auditing'],
    progress: 76,
  },
  {
    id: 's5',
    name: 'Karim Nabil',
    department: 'Industrial Engineering',
    skills: ['Quality Control', 'Six Sigma', 'Data Analysis'],
    progress: 64,
  },
];

export const recentActivities: Activity[] = [
  { id: 'a1', student: 'Omar Hassan', description: 'earned the certificate "Siemens PLC Fundamentals"', time: '2 hours ago', type: 'certificate' },
  { id: 'a2', student: 'Salma Adel', description: 'added the project "Conveyor Defect Detection"', time: '5 hours ago', type: 'project' },
  { id: 'a3', student: 'Eng. Tamer Fawzy', description: 'left feedback on Mariam Khaleds energy audit report', time: 'Yesterday', type: 'feedback' },
  { id: 'a4', student: 'Youssef Mostafa', description: 'raised SolidWorks proficiency to Advanced', time: 'Yesterday', type: 'skill' },
  { id: 'a5', student: 'Karim Nabil', description: 'completed the course "Six Sigma Green Belt"', time: '2 days ago', type: 'certificate' },
];

export const latestProjects: Project[] = [
  { id: 'p1', title: 'Predictive Maintenance Dashboard', lead: 'Salma Adel', teamSize: 4, status: 'In progress', progress: 62, updated: '3 hours ago' },
  { id: 'p2', title: 'PLC Retrofit for Packing Line', lead: 'Omar Hassan', teamSize: 3, status: 'In review', progress: 90, updated: 'Yesterday' },
  { id: 'p3', title: 'CNC Tool Wear Tracker', lead: 'Youssef Mostafa', teamSize: 2, status: 'In progress', progress: 45, updated: '2 days ago' },
  { id: 'p4', title: 'Energy Consumption Audit', lead: 'Mariam Khaled', teamSize: 3, status: 'Completed', progress: 100, updated: '4 days ago' },
  { id: 'p5', title: 'Quality Defect Analytics', lead: 'Karim Nabil', teamSize: 2, status: 'Planned', progress: 10, updated: '1 week ago' },
];

export const suggestedSkills: SuggestedSkill[] = [
  {
    id: 'k1',
    skill: 'Industrial Networking (PROFINET)',
    student: 'Omar Hassan',
    evidence: 'Described in the "PLC Retrofit for Packing Line" report and the PLC certificate.',
    confidence: 'High',
  },
  {
    id: 'k2',
    skill: 'Computer Vision',
    student: 'Salma Adel',
    evidence: 'Detection model and test results documented in "Conveyor Defect Detection".',
    confidence: 'High',
  },
  {
    id: 'k3',
    skill: 'Lean Manufacturing',
    student: 'Youssef Mostafa',
    evidence: 'Appears in a course transcript only. No project evidence yet.',
    confidence: 'Medium',
  },
];

export const suggestedOpportunities: SuggestedOpportunity[] = [
  {
    id: 'o1',
    title: 'Automation Internship: Packaging Line',
    company: 'Delta Precision Manufacturing',
    matches: 6,
    rationale: 'Documented PLC and networking skills overlap with the listed requirements.',
  },
  {
    id: 'o2',
    title: 'Machine Vision Pilot Project',
    company: 'Nile Plastics Factory',
    matches: 3,
    rationale: 'Students with computer vision and Python evidence in their projects.',
  },
];