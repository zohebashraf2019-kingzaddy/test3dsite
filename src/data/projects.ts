// Central data source. Edit src/data/projects.json to add or update projects;
// screenshots come from src/data/portfolio-manifest.json (written by
// `npm run capture-projects` / `npm run process-images`).
import raw from './projects.json';
import manifest from './portfolio-manifest.json';

export interface ProjectImages {
  desktop: string;
  hero: string;
  thumb: string;
  tiles: string[];
  sections: string[];
  mobile?: string;
  full?: string;
  fullAspect?: number;
  dominant?: string;
}

export interface Project {
  id: string;
  name: string;
  url: string;
  category: string;
  filters: string[];
  location: string;
  description: string;
  services: string[];
  featured: boolean;
  published: boolean;
  completed: string;
  capturePaths: string[];
  brand: string;
  logo?: string;
  images: ProjectImages;
  number: number; // 1-based display number
}

const m = manifest as Record<string, ProjectImages>;

export const PROJECTS: Project[] = (raw as Omit<Project, 'images' | 'number'>[])
  .filter((p) => p.published && m[p.id])
  .map((p, i) => ({ ...p, images: m[p.id], number: i + 1 }));

export const MISSING_ASSETS = (raw as { id: string; published: boolean }[])
  .filter((p) => p.published && !m[p.id])
  .map((p) => p.id);

export const projectBySlug = (slug?: string) => PROJECTS.find((p) => p.id === slug);

export const pad2 = (n: number) => String(n).padStart(2, '0');
