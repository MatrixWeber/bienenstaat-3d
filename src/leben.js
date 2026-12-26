// Ein Bienenleben in Kapiteln. Lebenstage zählen ab der Eiablage, geschlüpft wird an Tag 21.
export const KAPITEL = [
    { id: 'ei', name: 'Ei', von: 0, bis: 3, dauer: 9, text: 'Die Königin hat ein winziges Ei in eine Zelle gelegt. Darin wächst Bina.' },
    { id: 'larve', name: 'Larve', von: 3, bis: 9, dauer: 11, text: 'Bina ist geschlüpft. Sie sieht aus wie ein kleiner weißer Wurm und frisst den ganzen Tag. Die Ammenbienen füttern sie.' },
    { id: 'puppe', name: 'Puppe', von: 9, bis: 21, dauer: 12, text: 'Die Zelle bekommt einen Deckel aus Wachs. Darunter wird aus der Larve eine Biene. Hier darfst du hineinschauen.' },
    { id: 'putzen', name: 'Putzen', von: 21, bis: 24, dauer: 13, text: 'Bina ist da! Die rote Schleife trägt sie nur für dich. Zuerst putzt sie leere Zellen, damit die Königin neue Eier hineinlegen kann.' },
    { id: 'ammen', name: 'Füttern', von: 24, bis: 32, dauer: 14, text: 'Jetzt kann Bina in ihrem Kopf Futtersaft machen. Damit füttert sie die Larven.' },
    { id: 'bauen', name: 'Bauen', von: 32, bis: 38, dauer: 16, text: 'Nun kommt Wachs aus Binas Bauch. Daraus baut sie neue Zellen mit sechs Ecken.' },
    { id: 'wache', name: 'Bewachen', von: 38, bis: 40, dauer: 16, text: 'Bina passt am Eingang auf. Sie riecht an jeder Biene: Gehörst du zu uns?' },
    { id: 'sammeln', name: 'Sammeln', von: 40, bis: 60, dauer: 75, text: 'Bina ist groß und fliegt hinaus zu den Blumen. Das macht sie bis an ihr Lebensende.' },
];
export const SCHLUPFTAG = 21;

export const kapitelAm = lebenstag => KAPITEL.findLast(k => lebenstag >= k.von);
