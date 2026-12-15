# 03 · Historia de BioShock (2007): dos cronologías y revelaciones

> Documento de investigación para la app companion. El dato estructurado está en [`03-historia.json`](./03-historia.json): ids estables, fases, eventos, fuentes narrativas, revelaciones, entidades, relaciones y conflictos.
> **No se copia texto de diarios.** Todo son resúmenes propios; los títulos de diario se usan solo como nombres.

## 0. Método y fiabilidad

**Marcas de certeza**
- **[VERIFICADO]**: confirmado en una fuente consultada para este documento.
- **[PROBABLE]**: coincide con el conocimiento general del juego y tiene apoyo indirecto (por ejemplo, el título del diario), pero no se leyó en una fuente.
- **[NO VERIFICADO]**: dudoso, procedente de una fuente inaccesible o pendiente de comprobar en partida.

**Fuentes consultadas**
- Wikipedia: [BioShock](https://en.wikipedia.org/wiki/BioShock), [Rapture](https://en.wikipedia.org/wiki/Rapture_(BioShock)), [Atlas](https://en.wikipedia.org/wiki/Atlas_(BioShock)) y [Andrew Ryan](https://en.wikipedia.org/wiki/Andrew_Ryan_(BioShock)).
- El recorrido completo de [GameBanshee](https://www.gamebanshee.com/bioshock/walkthrough/introduction.php), nivel por nivel. Aporta objetivos, la lista numerada de diarios con autor y ubicación, y los encuentros con Little Sisters.
- [GVSU (fans)](https://www2.gvsu.edu/kisnerj/rapture.html), como apoyo débil.

**Limitación importante.** `bioshock.fandom.com` devuelve HTTP 402 a la descarga automática. Por eso **no se pudieron contrastar las fechas por diario de la wiki de fans**. Además, los diarios de BS1 no muestran fecha en pantalla, así que cualquier día o mes asignado a un diario es una inferencia de las wikis. La app debe mostrar esas fechas como "aprox." o "sin fecha", nunca como exactas.

**Alcance.** Solo BioShock 1. Las capas posteriores (BioShock 2, *Burial at Sea* y la novela *BioShock: Rapture*) aparecen marcadas `fueraDeBS1` o en los conflictos.

---

## 1. Cronología histórica (orden real)

Formato: `id` · fecha · certeza. "Sin fecha" significa que ninguna fuente fiable da fecha; no se inventa ninguna.

### Antes de Rapture
| id | Acontecimiento | Fecha | Certeza |
|---|---|---|---|
| EV-ryan-nacimiento | Ryan nace en el Imperio ruso | 1911 (fuera de BS1) | [NO VERIFICADO] |
| EV-ryan-huida | La revolución arruina a su familia; emigra a EE. UU. | sin fecha | [VERIFICADO] |
| EV-mcdonagh-conoce-ryan | Bill McDonagh conoce a Ryan y entra en el proyecto | sin fecha | [PROBABLE] |

### Fundación y auge (1946-c. 1958)
| id | Acontecimiento | Fecha | Certeza |
|---|---|---|---|
| EV-rapture-fundacion | Ryan funda Rapture tras la guerra | **1946** | [VERIFICADO] |
| EV-rapture-completada | Se completa la ciudad | c. 1951 | [PROBABLE] |
| EV-prohibicion-superficie | Se prohíbe el contacto con la superficie; el contrabando se castiga (incluso con pena de muerte) | años 50 | [VERIFICADO] / pena de muerte [PROBABLE] |
| EV-fontaine-contrabando | Fontaine monta su red de contrabando desde Fontaine Fisheries | años 50 | [VERIFICADO] |
| EV-fontaine-base-pobres | Fontaine gana poder entre los pobres | años 50 | [VERIFICADO] |
| EV-tenenbaum-babosa | Tenenbaum descubre la babosa del ADAM | años 50 | [VERIFICADO] |
| EV-fontaine-recluta-cientificos | Fontaine recluta a Tenenbaum y a Suchong (Fontaine Futuristics) | años 50 | [VERIFICADO] |
| EV-plasmidos-mercado | Plásmidos y tónicos a la venta; adicción y demanda de ADAM | años 50 | [VERIFICADO] |
| EV-little-sisters-creacion | Babosas implantadas en niñas huérfanas: las Little Sisters | años 50 | [VERIFICADO] |
| EV-masha-reclutada | Masha Lutz entra en el programa | sin fecha | [PROBABLE] |
| EV-sullivan-investiga | Sullivan investiga el contrabando | sin fecha | [PROBABLE] |
| EV-jasmine-embarazo | Jasmine Jolene, amante de Ryan, queda embarazada y vende el embrión | antes de 1958 (en disputa) | [VERIFICADO] |
| EV-jack-creacion | Jack: envejecimiento acelerado y condicionamiento (Suchong y Tenenbaum, por encargo de Fontaine) | sin fecha | [VERIFICADO] |
| EV-jack-superficie | Jack es llevado a la superficie con recuerdos falsos | antes de 1960 | [VERIFICADO] |
| EV-jasmine-asesinato | Ryan asesina a Jasmine | sin fecha | [VERIFICADO] |

### Caída (finales de 1958-1960)
| id | Acontecimiento | Fecha | Certeza |
|---|---|---|---|
| EV-fontaine-redada | Redada: Fontaine, dado por muerto en un tiroteo | **finales de 1958** | [PROBABLE] |
| EV-ryan-confisca-ff | Ryan se apropia de Fontaine Futuristics y de las Little Sisters | 1958, tras la redada | [VERIFICADO] |
| EV-suchong-cambia-bando | Suchong pasa a trabajar para Ryan | tras la redada | [PROBABLE] |
| EV-big-daddies | Ryan crea los Big Daddies | sin fecha | [VERIFICADO] |
| EV-atlas-aparece | Aparece "Atlas", líder de los pobres | finales de 1958 | [VERIFICADO] |
| EV-nochevieja-1958 | **Ataque de Nochevieja (Kashmir): empieza la guerra civil** | **31-12-1958** | [VERIFICADO] |
| EV-guerra-civil | Guerra civil y colapso social | 1959-1960 | [VERIFICADO] |
| EV-diane-con-atlas | Diane McClintock se une a Atlas | 1959 (aprox.) | [PROBABLE] |
| EV-culpepper | Anna Culpepper critica a Ryan; Sullivan consulta si eliminarla | sin fecha | [PROBABLE] |
| EV-represion-ryan | Ryan exhibe y ejecuta a "traidores" (pilares, ahorcados) | 1959-1960 | [VERIFICADO] |
| EV-suchong-muerte | Un Big Daddy mata a Suchong | antes de 1960 | [VERIFICADO] |
| EV-diane-muerte | Diane muere en una redada | 1959-1960 | [PROBABLE] |

### Presente del juego (1960, sin día ni mes en pantalla)
EV-1960-avion (Jack activado por la carta, el avión cae) → EV-1960-llegada → EV-1960-steinman → EV-1960-wilkins → EV-1960-submarino → EV-1960-langford → EV-1960-cohen → EV-1960-ryan-muerte → EV-1960-revelacion-fontaine → EV-1960-tenenbaum-rescate → EV-1960-code-yellow → EV-1960-big-daddy → EV-1960-fontaine-muerte. Todo [VERIFICADO].

### Epílogo
- **EV-epilogo-bueno**: Jack rescata a todas las Little Sisters, adopta a cinco y muere anciano rodeado de ellas. Décadas después. [VERIFICADO]
- **EV-epilogo-malo**: Jack cosecha a alguna y toma, con splicers, un submarino con armas nucleares. La narración se endurece cuantas más se cosechen. [VERIFICADO]

---

## 2. Conflictos entre fuentes

| id | Tema | Resumen |
|---|---|---|
| C01 | Fontaine / Atlas | Son la misma persona: es canónico. *Burial at Sea* añade que Atlas aprende "would you kindly" a través de Elizabeth, lo que cambia la autoría de la frase. Material posterior a BS1. |
| C02 | Muerte de Fontaine | "Finales de 1958, por las fuerzas de Ryan" (Wikipedia, Atlas) frente a "tiroteo con la policía" (Wikipedia, BioShock). Sin día ni mes. |
| C03 | Nacimiento de Jack | "Unos dos años antes de la guerra civil", es decir c. 1956-57 (Wikipedia), frente al 1958 que se suele citar en wikis [NO VERIFICADO]. Aparenta unos 20 años; su edad real es de pocos años. |
| C04 | Jasmine y el embrión | Vendido a Fontaine (Wikipedia) o a Tenenbaum en nombre de Fontaine (wikis). Compatibles. |
| C05 | Inicio de la guerra | **31-12-1958** es lo canónico. "Nochevieja de 1959" es probablemente una confusión con la decoración de Año Nuevo 1959. **Ninguna fuente sitúa el inicio en Navidad de 1958.** La intro del juego es de **1960**, no de 1958. |
| C06 | Burial at Sea | Atlas aparece encerrado en el Fontaine's Department Store y se muestra la muerte de Suchong, en torno a la Nochevieja de 1958 y principios de 1959. Encaje dudoso con BS1. Conviene tratarlo como capa opcional. |
| C07 | Fin de la construcción | 1951 (fans) frente a "años cuarenta" (Wikipedia). |
| C08 | Biografía previa de Ryan | Material ajeno a BS1. |
| C09 | Lot 192 | Las guías no coinciden. Según GameBanshee: dosis 1 en el apartamento de Fontaine (Olympus) y dosis 2 en la clínica de Suchong (Apollo). |
| C10 | Umbral de los finales | Sin final neutral. No está verificado cuántas cosechas cambian la variante de la narración. |
| C11 | Centro de Atlas | "Home for the Poor" o "Center for the Poor". |
| C12 | Moira y Patrick | Los nombres no se verificaron. Wikipedia recoge la tesis de que la familia era inventada. |
| C13 | Nombre real de Fontaine | Algunas wikis le atribuyen otro; no está en BS1. No usarlo. |

---

## 3. Progresión canónica (cronología del descubrimiento)

Actos propuestos para la app: **I Llegada** (P00-P02) · **II La familia de Atlas** (P03-P04) · **III El camino hacia Ryan** (P05-P07) · **IV Ryan** (P08-P09) · **V Liberarse de Fontaine** (P10-P11) · **VI Convertirse en Big Daddy** (P12-P13) · **Final** (P14-P15).

| Fase | Nivel | Objetivos principales | Eventos clave | No retorno / avisos |
|---|---|---|---|---|
| P00 | Intro: avión y faro | Nadar al faro y bajar en batisfera | Accidente (1960), estatua de Ryan, película de propaganda | Inaccesible después |
| P01 | Welcome to Rapture | Radio, llave inglesa, Electro Bolt, ir hacia Neptune's Bounty, desvío por la puerta de bóveda hacia Medical | Ataque a la batisfera, primer Big Daddy y Little Sister, Kashmir, Ryan tras el cristal | — |
| P02 | Medical Pavilion | Matar a Steinman y conseguir su llave; Incinerate! para el hielo; batisfera | **Tenenbaum y la primera decisión sobre una Little Sister** (Atlas aconseja cosechar) | Cada decisión cuenta para el final |
| P03 | Neptune's Bounty | Cámara, fotografiar 3 Spider Splicers para Peach, recuperar las armas | Peach acusa a Jack de ser hombre de Fontaine; diarios sobre Fontaine y su arresto | — |
| P04 | Smugglers' Hideout | Abrir la bahía y activar el panel | **Ryan hace estallar el submarino**; Atlas jura venganza | — |
| P05 | Arcadia | Rosa para Langford; fórmula del Lazarus Vector (caja 9457); desplegarla | **Ryan gasea a Langford** | — |
| P06 | Farmer's Market | 7 Distilled Water + 7 Enzyme Samples; montar el Lazarus Vector | — | — |
| P07 | Fort Frolic | Obra de Cohen: Fitzpatrick (ya muerto), Finnegan, Cobb, Rodriguez | **Jasmine: diario "Pregnancy" y su aparición (Ryan la mató)** | Matar a Cohen bloquea una estación Power to the People (habrá otra ocasión) |
| P08 | Hephaestus | Despacho de Ryan; taller de Kyburz (0126); bomba EMP; núcleo | Ciudadanos clavados en pilares | [NO VERIFICADO] posible cierre de la vuelta atrás después |
| P09 | Rapture Central Control | Tablón de pruebas; enfrentarse a Ryan; llave genética | **"Would you kindly", muerte de Ryan, Atlas = Fontaine** | Giro principal |
| P10 | Olympus Heights | Apartamento de Suchong; Lot 192 en el de Fontaine (5744) | Tenenbaum explica el condicionamiento; **Code Yellow** | — |
| P11 | Apollo Square | 2.ª dosis de Lot 192 (clínica de Suchong); Artemis Suites | Suchong muerto; ahorcados; trato de Fontaine; cadáver de Diane | — |
| P12 | Point Prometheus | Traje de Big Daddy (6 partes) y llamar a una Little Sister | Último diario ("Why Just Girls?"); regalo por las 21 | [PROBABLE] Última ocasión para coleccionables |
| P13 | Proving Grounds | Escoltar a una Little Sister (3 extracciones); ADAM Harvesting Tool | Fontaine presume de su ADAM | Ascensor final sin retorno |
| P14 | Guarida de Fontaine | Drenar su ADAM en 3 fases | Las Little Sisters lo matan | — |
| P15 | Epílogo | — | Final bueno o malo | — |

**Datos útiles para la app.** Hay **21 Little Sisters** [VERIFICADO]. La numeración de GameBanshee llega a 122 diarios, más dos sin número [PROBABLE]. Tenenbaum envía regalos a los Gatherer's Garden según se rescatan Little Sisters. Códigos: 9457, 0512, 0126, 5744 y 1921.

---

## 4. Fuentes narrativas: qué revelan y cuándo

El JSON tiene 69 entradas (`fuentesNarrativas`), cada una con fase, eventos revelados, lectura inicial, lectura tras la revelación y revelaciones asociadas. Las más importantes para el doble sentido:

| Fuente | Fase | Lectura en ese momento | Lectura tras las revelaciones |
|---|---|---|---|
| Intro: avión y carta | P00 | Accidente fortuito | Jack lo provocó, activado por la carta |
| Radio de Atlas ("would you kindly") | P01→ | Un aliado amable que pide ayuda | Órdenes de control mental de Fontaine |
| Kashmir + "New Year's Eve Alone" (Diane) | P01 | Una fiesta truncada | El primer golpe de Atlas; Diane acabará con él |
| Tenenbaum ante la primera Little Sister | P02 | Una salvadora | Corresponsable de la creación; busca redimirse |
| Diarios de Ryan y McDonagh sobre Fontaine ("Fontaine Must Go", "Arresting Fontaine") | P03 | Un gánster ya muerto | Fingió su muerte |
| Peach Wilkins: "trabajas para Fontaine" | P03 | Paranoia | Era verdad |
| "Kraut Scientist" (voz de Fontaine) | P04 | Un rival del pasado | La voz real tras Atlas [PROBABLE: mismo actor] |
| Explosión del submarino | P04 | Ryan asesina a una familia | Familia probablemente inventada |
| Serie de Langford; pilares de Hephaestus | P05/P08 | Ryan, tirano | Se confirma, pero el manipulador es otro |
| "Pregnancy" + aparición de Jasmine | P07 | Crimen pasional de Ryan | Jasmine era la madre de Jack |
| Tablón y diarios de Suchong ("Baby Status", "Mind Control Test") | P09 | — | Origen de Jack |
| Muerte de Ryan | P09 | — | "A man chooses, a slave obeys": Ryan elige; Jack obedece |
| Radio de Tenenbaum en el refugio; Code Yellow | P10 | — | Las "cerraduras" de la mente de Jack |
| "Atlas Lives", "Meeting Atlas", "Today's Raid" (Diane) | P11 | — | El arco completo de Diane |
| "The Longest Con" (Fontaine) | P11 | — | Confirma la estafa de Atlas [PROBABLE] |
| "Protection Bond" + cadáver de Suchong | P11 | — | Suchong registra su propia muerte |
| "Why Just Girls?" (Tenenbaum) | P12 | — | Cierra la historia de las Little Sisters |

Tipos de fuente: diario, radio, cinemática, escena ambiental y cartel. Los grafitis y carteles concretos (por ejemplo, la decoración de "1959" del Kashmir) quedan **[NO VERIFICADO]** y requieren comprobación en partida.

---

## 5. Catálogo de revelaciones

Estados posibles: `desconocido`, `parcial`, `interpretado`, `ampliado`, `reinterpretado`, `confirmado`, `comprendido`. La transición completa por fase está en el JSON. Nivel de spoiler: 1 leve, 3 máximo.

| id | Revelación | Se dispara en | Reinterpreta | Spoiler |
|---|---|---|---|---|
| REV-nochevieja | Catástrofe de la Nochevieja de 1958 | P01 (parcial) → P09 (reinterpretado) | EV-nochevieja-1958 | 1 |
| REV-little-sisters-ninas | Son niñas, no monstruos | P02 | Consejo de Atlas, EV-little-sisters-creacion | 1 |
| REV-fontaine-existe | Fontaine, el gran rival de Ryan | P03 | Contrabando, reclutamiento de científicos | 1 |
| REV-fontaine-muerte | Su "muerte" | P03 (interpretado) → P09 (reinterpretado) → P11 (confirmado) | EV-fontaine-redada | 2 |
| REV-familia-atlas | Moira y Patrick | P04 → P09 | EV-1960-submarino | 3 |
| REV-jasmine-asesinada | Ryan mató a su amante embarazada | P07 → P09 | Embarazo, asesinato | 2 |
| REV-ryan-tirano | Ryan traiciona su credo | P05-P08 | Confiscación, represión, Langford | 1 |
| REV-jack-hijo-ryan | Jack es hijo de Ryan | P09 | Intro, radio de Ryan, embarazo | 3 |
| REV-would-you-kindly | Frase de control mental | P09 | Toda la radio de Atlas, el avión | 3 |
| REV-jack-avion | Jack provocó el accidente | P09 | Intro | 3 |
| REV-atlas-fontaine | Atlas = Fontaine | P09 (insinuado por Peach en P03) | Atlas, redada, Nochevieja, submarino | 3 |
| REV-control-fontaine | Code Yellow / cerraduras mentales | P10 | Creación de Jack | 3 |
| REV-tenenbaum-culpa | Tenenbaum, creadora y redimida | P05 → P12 | Escena de Medical | 2 |
| REV-diane-atlas | Diane se pasó a Atlas | P11 | "New Year's Eve Alone" | 2 |
| REV-final | Consecuencias de cada decisión | P15 | Epílogos | 3 |

---

## 6. Personajes, organizaciones y lugares (modo sin spoilers)

`seguroDesde` es la primera fase en la que se puede mostrar la entidad. `spoilerDesde` indica en qué fase se puede mostrar cada atributo sensible.

**Personajes (35 en el JSON).** Puntos que requieren cuidado:
- **Jack** (P00). Su identidad de hijo de Ryan, solo desde P09.
- **Andrew Ryan** (P00). Su paternidad, desde P09.
- **Atlas** (P01). Que es Fontaine, desde P09.
- **Frank Fontaine** (P03, por diarios). Que sigue vivo, desde P09.
- **Moira y Patrick** (P01, como "la familia de Atlas").
- **Tenenbaum** (P02). Su papel en la creación de Jack, desde P09-P10.
- **Suchong** (P02, por diarios). **Steinman** (P02). **Diane McClintock** (P01; que se une a Atlas, desde P11). **Steve Barker** (P01). **McDonagh** (P02-P03).
- **Sullivan**, **Peach Wilkins**, **Mariska y Masha Lutz**, **Timmy H.** (P03).
- **Julie Langford** y **Dieter Sonnekalb** (P05). **Tashu Denu** y **Pierre Gobbi** (P06).
- **Sander Cohen**, **Kyle Fitzpatrick**, **Martin Finnegan**, **Silas Cobb**, **Hector Rodriguez**, **Anna Culpepper**, **Albert Milonakis** (P07).
- **Jasmine Jolene** (P07; que es la madre de Jack, desde P09).
- **Kyburz**, **Pablo Navarro**, **Anya Andersdotter** (P08). **Paparazzi** (P10).
- **Little Sisters** y **Big Daddies** (P01).
- **Grace Holloway** es de BioShock 2 y **no aparece en BS1**: no mostrarla en esta app.

**Organizaciones.** Ryan Industries (P00, [PROBABLE]) · Gatherer's Garden (P01) · Fontaine Futuristics, Fontaine Fisheries y Seguridad de Rapture (P03) · Orfanato de las Little Sisters (P05, [PROBABLE]) · Discípulos de Cohen (P07) · Seguidores de Atlas y centro para pobres (P11).

**Lugares.** Uno o más por fase (20 en el JSON), con sublugares clave: Kashmir, Eve's Garden, Mercury Suites, la clínica de Suchong y Little Wonders.

**Relaciones (27 en el JSON),** cada una con `seguroDesde`. Ejemplos:
- `Ryan —padre_de→ Jack` (P09)
- `Fontaine —identidad_oculta→ Atlas` (P09)
- `Ryan —asesino_de→ Jasmine` (P07)
- `Tenenbaum —creadora_de→ Little Sisters` (P05)
- `Diane —seguidora_de→ Atlas` (P11)

---

## 7. Pendientes antes de producción
1. Contrastar a mano las fechas de la wiki de fans (Rapture Timeline, Jack, Rapture Civil War). La descarga automática estaba bloqueada.
2. Comprobar en partida: en qué punto se pierde la vuelta atrás en batisfera, la decoración del Kashmir, el contenido de los diarios marcados [NO VERIFICADO] y los nombres Moira/Patrick.
3. Decidir si se integra *Burial at Sea* como capa opcional de "canon ampliado" (conflictos C01 y C06).
