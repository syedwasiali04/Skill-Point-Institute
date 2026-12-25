const authReturn=new URLSearchParams(location.hash.slice(1));
if(authReturn.get('access_token') && ['invite','recovery'].includes(authReturn.get('type'))){
  const adminUrl=new URL('admin.html',location.href);
  adminUrl.hash=location.hash.slice(1);
  location.replace(adminUrl.href);
}
window.SP_BOOTSTRAP = fetch(window.SP_CONFIG.apiBase + '/api/catalog', {
  headers: { apikey: window.SP_CONFIG.publishableKey }
}).then(async response => {
  if (!response.ok) throw new Error('Using built-in site content');
  const result = await response.json();
  if (result.site) window.INSTITUTE_DATA = result.site;
}).catch(() => {});

