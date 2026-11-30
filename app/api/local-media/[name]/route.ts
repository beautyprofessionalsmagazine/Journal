import { readLocalMedia } from '@/shared/server/media-storage';
export async function GET(_request: Request, {params}: {params: Promise<{name:string}>}) {
 const {name}=await params;const bytes=await readLocalMedia(name);if(!bytes)return new Response(null,{status:404});
 const ext=name.split('.').at(-1)!;const type: Record<string,string>={webp:'image/webp',png:'image/png',jpg:'image/jpeg',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',vtt:'text/vtt'};
 return new Response(new Uint8Array(bytes),{headers:{'Content-Type':type[ext],'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=3600'}});
}
