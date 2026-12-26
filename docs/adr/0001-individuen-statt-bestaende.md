# Individuen simulieren statt Bestände berechnen

Jede sichtbare Biene ist ein simuliertes Tier mit eigenem Alter und steht für etwa 50 echte. Das Dashboard zählt genau diese Tiere und rechnet hoch. So stimmt die angeklickte Biene immer mit der Statistik überein, und die Arbeitsteilung ergibt sich sichtbar aus dem Alter. Das Schwesterprojekt „Netzwerk des Lebens“ hat sich bewusst andersherum entschieden, weil dort Arten und nicht einzelne Tiere erklärt werden.

## Considered Options

- **Bestände mit dekorativen Bienen**: einfacher stabil zu halten, aber ein Klick würde ein erfundenes Alter zeigen.

## Consequences

- Der Zufall braucht einen festen Startwert, sonst sind die Tests nicht wiederholbar.
- Kleine Gruppen wie Drohnen schwanken stärker, weil ein Tier für 50 steht.
