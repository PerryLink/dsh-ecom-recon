import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { EcomReconStore } from '../core/engine.js'
import { createTools } from './tools.js'

export const name = 'dsh-ecom-recon'
export const inject = ['tools']

export * from '../core/engine.js'

export async function apply(ctx: Context): Promise<void> {
  const baseDir =
    process.env.DSH_ECOM_RECON_HOME ??
    path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-ecom-recon')

  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return

  const store = new EcomReconStore(baseDir)
  const host = ctx as unknown as {
    tools?: { register: (tool: unknown) => (() => void) | void }
    effect?: (callback: () => (() => void) | void, label?: string) => void
  }

  const registerTools = () => {
    const disposers = createTools(store, fiber?.signal).map((tool) => host.tools?.register(tool))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        const dispose = disposers[i]
        if (typeof dispose === 'function') dispose()
      }
    }
  }

  if (typeof host.effect === 'function') host.effect(registerTools, 'dsh-ecom-recon: tools')
  else registerTools()
}
