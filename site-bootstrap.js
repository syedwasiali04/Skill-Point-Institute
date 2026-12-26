// Sign-in links from emails may land on the homepage; pass them on to the admin page.
const authReturn = new URLSearchParams(location.hash.slice(1));
if ((authReturn.get('access_token') && ['invite','recovery','magiclink','signup'].includes(authReturn.get('type'))) || authReturn.get('error_code')) {
  const adminUrl = new URL('admin.html',location.href);
  adminUrl.hash = location.hash.slice(1);
  location.replace(adminUrl.href);
}
// Kept apart from INSTITUTE_DATA so catalog.js cannot overwrite the live content.
window.SP_BOOTSTRAP = (async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),8000);
  try {
    const response = await fetch(window.SP_CONFIG.apiBase + '/api/catalog',{
      headers:{apikey:window.SP_CONFIG.publishableKey},signal:controller.signal
    });
    if (!response.ok) return;
    const result = await response.json();
    if (result.site) window.SP_LIVE = result;
  } catch { /* The built-in content is shown instead. */ }
  finally { clearTimeout(timer); }
})();
