# Incertidumbres y conflictos entre fuentes

> Generado por `pnpm docs:gen` desde `src/data/conflicts.json`.

Nivel de certeza: **VERIFICADO** (≥2 fuentes concordantes o fuente oficial), **PROBABLE** (1 fuente fiable o inferencia razonable), **NO_VERIFICADO** (sin fuente suficiente; la app lo marca como tal).

### C01 · Fontaine / Atlas — VERIFICADO

Que sean la misma persona es canónico (BS1). Aun así: (a) no se sabe si Atlas fue siempre una máscara de Fontaine o si existió alguien real; (b) Burial at Sea (2013-2014) añade que Atlas aprende la frase de control a través de Elizabeth. Eso es posterior a BS1 y altera la autoría de 'would you kindly'.

Fuentes: `S-WP-ATLAS`

### C02 · Fecha y modo de la 'muerte' de Fontaine — PROBABLE

Wikipedia (Atlas): finales de 1958, a manos de las fuerzas de Ryan. Wikipedia (BioShock): tiroteo con la policía. Ninguna da día ni mes. Las fechas de la wiki de fans no se pudieron contrastar.

Fuentes: `S-WP-ATLAS`, `S-WP-BIOSHOCK`, `S-FANDOM-TIMELINE`

### C03 · Fecha de nacimiento de Jack — NO_VERIFICADO

Wikipedia (Atlas): nació 'unos dos años antes de la guerra civil' (c. 1956-57). Se suele citar 1958 en wikis, sin verificar. Jack aparenta unos 20 años por el envejecimiento acelerado; su edad real es de pocos años. BS1 no da fecha.

Fuentes: `S-WP-ATLAS`, `S-FANDOM-JACK`

### C04 · Jasmine Jolene: a quién vendió el embrión — PROBABLE

Wikipedia (BioShock): a Fontaine. Resúmenes de wikis: a Tenenbaum, que actuaba por Fontaine. Compatible: comprador final Fontaine, intermediaria Tenenbaum. No hay fecha del asesinato.

Fuentes: `S-WP-BIOSHOCK`, `S-FANDOM-JACK`

### C05 · Año de inicio de la guerra civil — VERIFICADO

Canónico: Nochevieja de 1958 (31-12-1958). Algunas fuentes dicen 'Nochevieja de 1959', probablemente por la decoración de Año Nuevo 1959. No se encontró ninguna fuente que sitúe el inicio en Navidad de 1958. La intro del juego es de 1960, no de 1958.

Fuentes: `S-WP-BIOSHOCK`, `S-WP-ATLAS`, `S-GVSU`

### C06 · Burial at Sea frente a BS1 — NO_VERIFICADO

El DLC de Infinite transcurre en la Nochevieja de 1958 y principios de 1959. Muestra a Atlas encerrado en el Fontaine's Department Store hundido y la muerte de Suchong. Esto encaja con dificultad con la idea de BS1 de que Atlas dirigía el ataque de esa noche. Tratarlo como capa canónica posterior y opcional.

Fuentes: `S-WP-ATLAS`

### C07 · Fin de la construcción — PROBABLE

1951 según fuentes de fans; Wikipedia solo dice 'en los años cuarenta' o '1946'.

Fuentes: `S-GVSU`, `S-WP-BIOSHOCK`

### C08 · Biografía previa de Ryan — NO_VERIFICADO

El nacimiento en 1911, el nombre de nacimiento y la fecha de emigración proceden de material fuera de BS1. No se usan en la cronología jugable.

Fuentes: `S-FANDOM-TIMELINE`

### C09 · Ubicación de Lot 192 — VERIFICADO

Las guías no coinciden. Según GameBanshee: primera dosis en el apartamento de Fontaine (Olympus Heights) y segunda en la clínica de Suchong (Apollo Square).

Fuentes: `S-GB-OLYMPUS`, `S-GB-APOLLO`

### C10 · Umbrales de los finales — PROBABLE

Rescatar a todas da el final bueno; cosechar alguna, el malo, con una narración más dura cuantas más se cosechen. El umbral exacto entre las variantes no está verificado. GameBanshee dice que no hay final neutral.

Fuentes: `S-WP-BIOSHOCK`, `S-GB-LAIR`

### C11 · Nombre del centro de Atlas — NO_VERIFICADO

GameBanshee: 'Fontaine's Center for the Poor'. En el juego suele citarse como 'Fontaine's Home for the Poor'. Comprobar en partida.

Fuentes: `S-GB-APOLLO`

### C12 · Moira y Patrick — PROBABLE

Wikipedia confirma la esposa y el hijo de Atlas y la tesis de que eran inventados. Los nombres no se verificaron en las fuentes consultadas.

Fuentes: `S-WP-ATLAS`

### C13 · Nombre real de Fontaine — NO_VERIFICADO

Algunas wikis le atribuyen otro nombre de nacimiento. No aparece en BS1 ni en las fuentes consultadas: no usarlo.

Fuentes: —

## Incertidumbres de producto (no cubiertas por conflictos de historia)

- **¿Survivor sin Vita-Cámaras también otorga Brass Balls?** NO VERIFICADO. El planificador lo muestra como aviso y asume 2 partidas.
- **Brought a Wrench to a Gun Fight (Legacy)**: Steam dice «solo llave, plásmidos y torretas hackeadas para daño directo». No se verificó si la cámara de investigación está permitida.
- **Valedictorian y Prolific Photographer**: criterio impreciso en las fuentes; el progreso se estima y se marca como tal.
- **Íconos de los 3 logros nuevos de Legacy**: la CDN de Steam responde 404; la app muestra un marcador. Se corrige añadiendo los hashes de ícono en `research/01-logros.json` y ejecutando `pnpm catalog` cuando Valve los publique.
- **Power to the People #6 (Hephaestus)**: fandom y guía Steam discrepan en la ubicación exacta.
- **Golden Film Reels y Newspapers (Legacy)**: una sola fuente; marcados como no verificados.
- **Nombres en español**: Steam no ofrece logros en español; los nombres de logros se muestran en inglés. Algunos nombres ES de tónicos y niveles no tienen fuente oficial.
- **Códigos 0512 y 1921**: aparecen en guías sin contexto verificable.
- **Pistas de coleccionables**: se conservan en inglés (idioma de la fuente) para no introducir errores de traducción.
