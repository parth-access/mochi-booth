// Just the parts of Cloudflare's types these two functions use.
interface Statement {
  bind(...values: unknown[]): Statement
  all<T>(): Promise<{ results: T[] }>
}
export interface Env {
  DB: { prepare(sql: string): Statement; batch(list: Statement[]): Promise<unknown> }
  ASSETS: { fetch(url: URL): Promise<Response> }
  ADMIN_PASSWORD?: string
}
export interface Context {
  request: Request
  env: Env
}

/** Days start at midnight in India. YYYY-MM-DD. */
export const dayOf = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
