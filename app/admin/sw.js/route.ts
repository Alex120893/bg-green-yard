// No fetch listener or CacheStorage: authenticated pages, API data and private
// images must never become an offline cache bypassing logout.
const source = `self.addEventListener('install',function(){self.skipWaiting();});
self.addEventListener('activate',function(event){event.waitUntil(self.clients.claim());});
self.addEventListener('push',function(event){event.waitUntil((async function(){
 try { const response=await fetch('/api/admin/session',{credentials:'same-origin',cache:'no-store'});if(!response.ok){const sub=await self.registration.pushManager.getSubscription();if(sub)await sub.unsubscribe();return;} }catch{return;}
 await self.registration.showNotification('BG GREEN YARD',{body:'Новая заявка / Ново запитване',icon:'/admin-icons/icon-192.png',badge:'/admin-icons/icon-192.png',tag:'bg-admin-inquiry',data:{path:'/admin?section=inquiries'}});
})());});
self.addEventListener('notificationclick',function(event){event.notification.close();event.waitUntil((async function(){const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});const client=list.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname.startsWith('/admin'));if(client){await client.navigate('/admin?section=inquiries');return client.focus();}return self.clients.openWindow('/admin?section=inquiries');})());});`;
export function GET() {
  return new Response(source, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store",
      "Service-Worker-Allowed": "/admin",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
