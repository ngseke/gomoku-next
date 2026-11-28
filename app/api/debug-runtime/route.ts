// TEMPORARY: inspect whether require(esm) is enabled on the Vercel runtime. Remove before merging.
export const dynamic = 'force-dynamic'

export function GET () {
  return Response.json({
    version: process.version,
    execArgv: process.execArgv,
    nodeOptions: process.env.NODE_OPTIONS ?? null,
    requireModule: (process.features as unknown as Record<string, unknown>).require_module ?? null,
  })
}
