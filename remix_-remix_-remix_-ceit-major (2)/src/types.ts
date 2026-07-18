export interface User {
  id: string;
  username: string;
  student_id: string;
  batch: string;
  role: 'student' | 'admin' | 'root';
  joinedAt: string;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  year: string;
  email: string;
  bio: string;
  skills: string[];
  avatarColor: string;
  imageUrl?: string;
  category?: 'EC' | 'member' | 'representative';
  label?: string;
}

export interface Trip {
  id: string;
  title: string;
  location: string;
  date: string;
  description: string;
  category: 'study' | 'summit' | 'social' | 'field';
  imageUrl: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: 'Planning' | 'In Progress' | 'Completed' | 'Coming Soon';
  progress: number;
  tech: string[];
  category: string;
  illustration: string;
}

export interface LabItem {
  id: string;
  name: string;
  room?: string;
  description: string;
  inCharge?: string;
  status?: 'Active' | 'Maintenance' | 'Planned';
  subject?: string;
  category?: string;
  imageUrl?: string;
  creatorName?: string;
}

export type ActiveTab = 'home' | 'members' | 'trips' | 'lab' | 'projects' | 'profile' | 'admin';
