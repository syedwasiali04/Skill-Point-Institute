window.SP_BOOTSTRAP = fetch(window.SP_CONFIG.apiBase + '/api/catalog', {
  headers: { apikey: window.SP_CONFIG.publishableKey }
}).then(async response => {
  if (!response.ok) throw new Error('Using built-in site content');
  const result = await response.json();
  if (result.site) window.INSTITUTE_DATA = result.site;
}).catch(() => {});

