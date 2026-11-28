export default async (a) => { await a.send('Page.reload', { ignoreCache: true }); await a.sleep(6000); return 'ok'; };
