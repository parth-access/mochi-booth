import { dayOf, type Context } from '../_shared'

// `saver` is the first save of a visit, so it counts as a save too.
const EVENTS: Record<string, string[]> = { visit: ['visit'], save: ['save'], saver: ['save', 'saver'] }

/** Adds one to today's total. Stores no address, device, id or cookie. */
export async function onRequestPost({ request, env }: Context) {
  const host = new URL(request.url).host
  const origin = request.headers.get('origin')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return new Response(null, { status: 403 })
  // Branch previews (name.project.pages.dev) share the database but are not real visitors.
  if (host.endsWith('.pages.dev') && host.split('.').length > 3) return new Response(null, { status: 204 })
  if (Number(request.headers.get('content-length') ?? 0) > 16) return new Response(null, { status: 413 })
  const name = await request.text()
  if (!Object.hasOwn(EVENTS, name)) return new Response(null, { status: 400 })
  const add = env.DB.prepare('INSERT INTO counts (day, event, n) VALUES (?, ?, 1) ON CONFLICT (day, event) DO UPDATE SET n = n + 1')
  await env.DB.batch(EVENTS[name].map((e) => add.bind(dayOf(new Date()), e)))
  return new Response(null, { status: 204 })
}
