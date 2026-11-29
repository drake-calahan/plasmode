// ferme la fenêtre d'essai reliée à ce port
export default async (a) => { a.send('Browser.close'); await a.sleep(800); return 'fermée'; };
