import { supabase } from './supabase'

export async function logActivity(action: 'login' | 'page_view', path?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase.from('activity_logs').insert({ user_id: user.id, action, path })
  if (error) console.error('[activity] failed to log activity:', error.message)
}
