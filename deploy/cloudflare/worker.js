export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.endsWith('.glb')) return new Response(null, { status: 404 })
    url.pathname += '.gz'
    const asset = await env.ASSETS.fetch(new Request(url, request))
    if (!asset.ok) return asset
    const headers = new Headers(asset.headers)
    headers.set('Content-Type', 'model/gltf-binary')
    headers.set('Content-Encoding', 'gzip')
    return new Response(asset.body, { status: asset.status, headers, encodeBody: 'manual' })
  }
}
