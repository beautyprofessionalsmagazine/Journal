import { NextResponse, type NextRequest } from 'next/server';
export function proxy(request:NextRequest){const headers=new Headers(request.headers);headers.set('x-journal-pathname',request.nextUrl.pathname);return NextResponse.next({request:{headers}});}
export const config={matcher:['/((?!api|_next|images|fonts|favicon.ico|icon.png|apple-icon.png|pdf.worker).*)']};
