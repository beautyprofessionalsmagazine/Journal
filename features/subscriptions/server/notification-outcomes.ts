import 'server-only';
import { db } from '@/shared/lib/db';
import { notificationOutcomes } from '../db/notification-schema';
import { ne,desc } from 'drizzle-orm';
import type { EmailDeliveryResult } from './subscription-email';
export async function trackNotification(id:string,kind:string,send:()=>Promise<EmailDeliveryResult>){
 let status='failed';try{status=(await send()).status;}catch{status='failed';}
 try{await db.insert(notificationOutcomes).values({subscriptionId:id,kind,status}).onConflictDoUpdate({target:[notificationOutcomes.subscriptionId,notificationOutcomes.kind],set:{status,updatedAt:new Date()}});}catch{console.error('[subscriptions] Notification outcome could not be recorded; review delivery in the provider before resending.');}
}
export async function pendingNotifications(){try{return {ready:true,rows:await db.select().from(notificationOutcomes).where(ne(notificationOutcomes.status,'sent')).orderBy(desc(notificationOutcomes.updatedAt)).limit(100)};}catch{return {ready:false,rows:[]};}}
