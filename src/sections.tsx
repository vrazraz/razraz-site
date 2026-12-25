import type { ReactNode } from 'react'
import { AboutFrame } from './frames/AboutFrame'
import { ProjectsFrame } from './frames/ProjectsFrame'
import { PetProjectsFrame } from './frames/PetProjectsFrame'
import { BlogFrame } from './frames/BlogFrame'
import { ResumeFrame } from './frames/ResumeFrame'
import { SkillsFrame } from './frames/SkillsFrame'

export interface Section {
  id: string
  render: (navigate: (section: string, detail?: string) => void, page?: boolean) => ReactNode
}

/* Подписи разделов живут в i18n (STR[lang].sections) */
export const SECTIONS: Section[] = [
  { id: 'about', render: () => <AboutFrame /> },
  {
    id: 'projects',
    render: (navigate, page = true) => <ProjectsFrame page={page} onOpenProject={(slug) => navigate('projects', slug)} />,
  },
  {
    id: 'pet-projects',
    render: (navigate, page = true) => <PetProjectsFrame page={page} onOpenProject={(id) => navigate('pet-projects', id)} />,
  },
  {
    id: 'blog',
    render: (navigate, page = true) => <BlogFrame page={page} onOpenPost={(id) => navigate('blog', id)} />,
  },
  { id: 'resume', render: (_, page = true) => <ResumeFrame page={page} /> },
  { id: 'skills', render: () => <SkillsFrame /> },
]
