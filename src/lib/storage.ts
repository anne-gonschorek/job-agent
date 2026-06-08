import fs from 'fs'
import path from 'path'
import type { UserProfile, Application } from './types'

const DATA_DIR = path.join(process.cwd(), 'data')
const PROFILE_PATH = path.join(DATA_DIR, 'profile.json')
const APPS_DIR = path.join(DATA_DIR, 'applications')

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(APPS_DIR)) fs.mkdirSync(APPS_DIR, { recursive: true })
}

export function getProfile(): UserProfile | null {
  ensureDirs()
  if (!fs.existsSync(PROFILE_PATH)) return null
  return JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf-8'))
}

export function saveProfile(profile: UserProfile): void {
  ensureDirs()
  fs.writeFileSync(PROFILE_PATH, JSON.stringify(profile, null, 2))
}

export function getApplications(): Application[] {
  ensureDirs()
  const files = fs.readdirSync(APPS_DIR).filter(f => f.endsWith('.json'))
  return files
    .map(f => JSON.parse(fs.readFileSync(path.join(APPS_DIR, f), 'utf-8')) as Application)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getApplication(id: string): Application | null {
  ensureDirs()
  const filePath = path.join(APPS_DIR, `${id}.json`)
  if (!fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
}

export function saveApplication(app: Application): void {
  ensureDirs()
  fs.writeFileSync(path.join(APPS_DIR, `${app.id}.json`), JSON.stringify(app, null, 2))
}

export function deleteApplication(id: string): void {
  const filePath = path.join(APPS_DIR, `${id}.json`)
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
}
