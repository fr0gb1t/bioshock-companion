# BioShock (2007): logros de Steam y ediciones

Investigación del 2026-12-15. Etiquetas: [VERIFICADO] (leído en fuente primaria/probado), [PROBABLE] (fuentes fan o inferencia razonable), [NO VERIFICADO].
Datos estructurados completos (nombre, descripción, %, hash de icono, URL de icono verificada con `curl -sI`, categoría, fuentes): `01-logros.json`.

## 1. Ediciones y apps

- **App 409710** se llama hoy "BioShock: Legacy Edition"; antes "BioShock Remastered" (y el bundle "BioShock: The Collection"). Es la MISMA app renombrada, no una app nueva: Legacy reemplaza a Remastered, no convive [VERIFICADO: `store.steampowered.com/api/appdetails?appids=409710` y página de tienda; anuncio "BioShock: Legacy Collection updates out now", 2026-12-11].
- Es una actualización gratuita para quien ya tenía la app (anuncio "BioShock: Legacy Edition Update Notes - December 10, 2026") [VERIFICADO].
- **App 7670** "BioShock (2007)" es otra app, la original sin remasterizar [VERIFICADO appdetails]. No tiene logros de Steam: appdetails no trae campo `achievements`, la página de stats da error y `GetGlobalAchievementPercentagesForApp` devuelve `{}` [VERIFICADO].
- La tienda dice que Legacy Edition incluye Remastered, los DLC (Challenge Rooms y Plasmid Pack) y "2007's BioShock in its original form" (paquete 451 compartido con 7670) [VERIFICADO].
- Precio visto en la API/tienda: 19,99 EUR (oferta 3,99 EUR al momento de la consulta) [VERIFICADO, volátil].
- Cantidad de logros en 409710: **68** = 65 base (Remastered + Challenge Rooms, mismo grupo) + **3 del grupo "Legacy Edition"** [VERIFICADO: JSON incrustado en la página de stats, groups[0] y groups[1] "Legacy Edition"; la API de porcentajes devuelve 65 entradas, los 3 nuevos aún sin dato].
- Los DLC Challenge Rooms NO son un app/DLC separado en logros: sus 12 logros están en el grupo base (`dlcappid` 0) [VERIFICADO].

### Verificación de los indicios del encargo
| Afirmación | Estado |
|---|---|
| Legacy Edition sobre app 409710, antes Remastered | [VERIFICADO] |
| "Update #1" del 10 dic 2026 | Fecha [VERIFICADO]; el título oficial es "Update Notes - December 10, 2026" (no dice "#1"). Anuncio publicado el 2026-12-10 19:02 (hora local de la consulta); "updates out now" el 12-11 |
| ~3 logros nuevos | [VERIFICADO] exactamente 3 ("Added three new Achievements") |
| "finalizar sin disparar" | **Matizado**: es "Brought a Wrench to a Gun Fight" (ver 3.1). No hay un logro genérico "sin disparar/pacifista" |
| "Brought a Wrench to a Gun Fight" | [VERIFICADO] existe; descripción oficial abajo |
| "Black Box Recovery" 16 periódicos/diarios | Logro [VERIFICADO]; el número 16 sale de una guía fan que lista 16 ubicaciones [PROBABLE]. Nota: Steam no lo declara |
| 3er logro nuevo | "Valedictorian" (A en cada sujeto de investigación) [VERIFICADO]; NO estaba en los indicios |

Otros cambios del update relevantes: "Players can no longer switch from a lower difficulty to Survivor right before beating the final boss to gain the related Achievements" [VERIFICADO, parche 10 dic]; se arregló el puzzle de fuego de Arcadia; soporte coreano y chino tradicional; Steam Deck Verified (GamingOnLinux). Recompensas de cuenta 2K (skins "Striking Gold" y "Timeless Munitions") no dan logros [VERIFICADO].

## 2. Lista completa de logros (68)

Fuente de nombres/descripciones/iconos: JSON de `https://steamcommunity.com/stats/409710/achievements?l=english`. % globales: API pública de porcentajes, 2026-12-15. Los porcentajes de los 3 logros Legacy no existen aún en la API.
**Español:** Steam NO tiene traducción oficial de los logros: con `l=spanish` y `l=latam` las 68 cadenas vuelven idénticas al inglés [VERIFICADO]. Vandal (vandal.elespanol.com/logros/pc/bioshock-remastered/42148) también muestra los nombres en inglés [VERIFICADO]. El texto del juego en español sí existe (la ficha dice textos y voces en español), pero no encontré nombres oficiales en español de logros [NO VERIFICADO]. WeMod ES muestra traducciones tipo "Tostadora en la bañera"; no son oficiales de Steam [PROBABLE, solo vista en un snippet de búsqueda].
**Iconos:** 65 URLs verificadas con 200 (`https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/409710/<hash>.jpg`). Los 3 logros Legacy devuelven 404 (hash conocido, CDN aún sin publicar o ruta distinta) [VERIFICADO el 404]; ver hashes en el JSON.
**Edición:** todos los logros de #7 a #200 pertenecen a 409710 (Remastered/Legacy); los #1116, #1155 y #1156 solo a Legacy Edition.

| id | Nombre (EN oficial) | Descripción oficial | % global | Categoría | Oculto |
|---|---|---|---|---|---|
| #7 | Completed Welcome | Successfully complete the Welcome To Rapture Level. | 74.9% | historia automática |  |
| #20 | Defeated Dr. Steinman | The player has defeated the crazed Dr. Steinman. | 57.5% | historia automática | oculto |
| #22 | Defeated Peach Wilkins | The player has defeated Peach Wilkins. | 40.4% | historia automática | oculto |
| #55 | Defeated Atlas | The player has defeated Atlas. | 24.0% | historia automática | oculto |
| #24 | Restored the Forest | The player has restored the forests of Arcadia. | 32.4% | historia automática | oculto |
| #26 | Completed Cohen's Masterpiece | The player has completed Sander Cohen's great masterpiece. | 28.8% | historia automática | oculto |
| #28 | Defeated Andrew Ryan | The player has defeated Andrew Ryan. | 27.0% | historia automática | oculto |
| #103 | Weapon Specialist | Acquire all upgrades for all weapons. | 5.3% | acumulativo |  |
| #97 | Upgraded a Weapon | Acquire at least one weapon upgrade. | 40.1% | acumulativo |  |
| #111 | Fully Researched Bouncer | Fully research the Bouncer. | 6.1% | investigación |  |
| #114 | Prolific Photographer | Take at least one photo in every research group. | 11.4% | investigación |  |
| #118 | One Successful Hack | Perform at least one successful hack. | 74.0% | acumulativo |  |
| #104 | Fully Researched Thug Splicer | Fully research the Thuggish Splicer. | 12.7% | investigación |  |
| #106 | Fully Researched Spider Splicer | Fully research the Spider Splicer. | 12.1% | investigación |  |
| #107 | Fully Researched Houdini Splicer | Fully research the Houdini Splicer. | 8.7% | investigación |  |
| #105 | Fully Researched Gun Splicer | Fully research the Leadhead Splicer. | 14.3% | investigación |  |
| #108 | Fully Researched Nitro Splicer | Fully research the Nitro Splicer. | 6.5% | investigación |  |
| #110 | Fully Researched Rosie | Fully research the Rosie. | 8.3% | investigación |  |
| #113 | Fully Researched Little Sister | Fully research the Little Sister. | 6.9% | investigación |  |
| #116 | Quality Research Photo | Take a Research Photo of the highest grade. | 41.6% | investigación |  |
| #119 | Hacked a Security Bot | Successfully hack a security bot. | 73.9% | hackeo |  |
| #121 | Hacked a Turret | Successfully hack a turret. | 59.6% | hackeo |  |
| #120 | Hacked a Security Camera | Successfully hack a security camera. | 47.2% | hackeo |  |
| #122 | Hacked a Vending machine | Successfully hack a vending machine. | 61.9% | hackeo |  |
| #123 | Hacked a Safe | Successfully hack a safe. | 58.2% | hackeo |  |
| #129 | Ammo Inventor | Successfully invented all possible ammo types. | 13.0% | acumulativo |  |
| #133 | Seriously Good At This | Complete the game on the hardest difficulty setting. | 6.0% | dificultad |  |
| #125 | Basic Inventor | Successfully invent at least one item. | 36.7% | acumulativo |  |
| #30 | Broke Fontaine's Mind Control | The player has broken Fontaine's mind control. | 25.5% | historia automática | oculto |
| #96 | Bought One Slot | Purchase one slot in any Plasmid or Tonic track. | 47.0% | acumulativo |  |
| #117 | Researched a Splicer | Take at least one Research Photo of a Splicer. | 45.3% | investigación |  |
| #134 | Dealt with every Little Sister | Either Harvest or Rescue every Little Sister in the game. | 16.2% | decisión (Little Sisters) |  |
| #72 | Maxed One Track | Purchased every slot in one of the Plasmid or Tonic tracks. | 27.1% | acumulativo |  |
| #94 | Maxed All Tracks | Purchased every slot in all four Plasmid and Tonic tracks. | 15.5% | acumulativo |  |
| #98 | One Fully Upgraded Weapon | Fully upgrade one weapon. | 30.8% | acumulativo |  |
| #99 | Two Fully Upgraded Weapons | Fully upgrade two weapons. | 26.3% | acumulativo |  |
| #100 | Three Fully Upgraded Weapons | Fully upgrade three weapons. | 22.4% | acumulativo |  |
| #101 | Four Fully upgraded Weapons | Fully upgrade four weapons. | 16.9% | acumulativo |  |
| #102 | Five Fully Upgraded Weapons | Fully upgrade five weapons. | 10.9% | acumulativo |  |
| #135 | Became a Big Daddy | The player has become a Big Daddy. | 24.5% | historia automática | oculto |
| #136 | Lucky Winner | Hit the jackpot at a slot machine. | 5.3% | combate/azar |  |
| #137 | Irony | The player has taken a picture of Sander Cohen's corpse. | 8.7% | secreto/historia (oculto) | oculto |
| #138 | Found Cohen's Room | The player has entered Sander Cohen's personal quarters. | 7.9% | secreto/historia (oculto) | oculto |
| #139 | Toaster in the Tub | Shock an enemy in the water. | 78.1% | combate/azar |  |
| #132 | Historian | Find every audio diary. | 2.7% | coleccionable |  |
| #124 | Skilled Hacker | Successfully complete 50 hacks. | 29.9% | acumulativo |  |
| #130 | Little Sister Savior | Complete the game without harvesting any Little Sisters. | 20.3% | decisión (Little Sisters) |  |
| #128 | Avid Inventor | Successfully invent at least 100 items. | 4.4% | acumulativo |  |
| #131 | Tonic Collector | Collect or Invent 53 Tonics in the Physical, Engineering and Combat tracks. | 15.0% | acumulativo |  |
| #115 | Research PhD | Max out all possible research. | 3.9% | investigación |  |
| #141 | Brass Balls | Complete the game on Hard difficulty without using a Vita-Chamber. | 2.8% | dificultad | oculto |
| #142 | I Chose the Impossible | Complete the game on Survivor difficulty without using a Vita-chamber | 2.6% | dificultad | oculto |
| #143 | "The ‘I’ in Team" - Rescuer | Rescued the Little Sister in "The ‘I’ in Team" | 4.4% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #144 | "The ‘I’ in Team" – Expert | Rescued the Little Sister in "The ‘I’ in Team" in under 3:00 | 2.7% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #145 | "The ‘I’ in Team" – Collector | Found all collectable Roses in "The ‘I’ in Team" | 2.6% | coleccionable |  |
| #146 | "The ‘I’ in Team" – Pacifist | Rescued the Little Sister in "The ‘I’ in Team" without destroying any Machine Gun Turrets | 2.5% | restricción mantenida |  |
| #147 | "A Shocking Turn of Events" - Rescuer | Rescued the Little Sister in "A Shocking Turn of Events" | 3.5% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #148 | "A Shocking Turn of Events" – Expert | The player has rescued the Little Sister in "A Shocking Turn of Events" in under 4:00 | 2.4% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #149 | "A Shocking Turn of Events" – Collector | Found all collectable Roses in "A Shocking Turn of Events" | 2.4% | coleccionable |  |
| #150 | "A Shocking Turn of Events" – Electrician | Charged up the Ferris Wheel 9 different times in "A Shocking Turn of Events" | 2.4% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #151 | "Worlds of Hurt" - Rescuer | Rescued the Little Sister in "Worlds of Hurt" | 2.8% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #152 | "Worlds of Hurt" – Expert | Rescued the Little Sister in "Worlds of Hurt" in under 15:00, on Medium or higher difficulty | 2.1% | Challenge Room (DLC) – rescate/tiempo/otros |  |
| #153 | "Worlds of Hurt" – Collector | Found all collectable Roses in "Worlds of Hurt" | 2.2% | coleccionable |  |
| #154 | "Worlds of Hurt" – Tough Guy | Rescued the Little Sister in "Worlds of Hurt" on medium or higher difficulty using only the wrench. | 2.2% | restricción mantenida |  |
| #200 | A Man Chooses | The player has beaten the game on survivor difficulty. | 3.5% | dificultad | oculto |
| #1156 | Black Box Recovery | Found all Newspaper and Journal collectibles in a single playthrough. | — | coleccionable | oculto |
| #1116 | Valedictorian | Take a Research Photo of the highest grade for each Research Subject | — | investigación | oculto |
| #1155 | Brought a Wrench to a Gun Fight | Complete the game using only the Wrench, Plasmids, and hacked Turrets to deal direct damage | — | restricción mantenida | oculto |

Nota: la categoría y "perdible/momento recomendado" por logro están en el JSON; las categorías las asigné yo (no son de Steam).

## 3. Respuestas explícitas

### (a) Logro "solo llave inglesa"
Existen DOS, no confundir:
1. **"Brought a Wrench to a Gun Fight"** (#1155, oculto, solo Legacy Edition): descripción oficial "Complete the game using only the Wrench, Plasmids, and hacked Turrets to deal direct damage" [VERIFICADO, Steam stats]. Es un logro de campaña completa.
   - Permite: llave, plásmidos, torretas hackeadas; una guía fan agrega "flying security bots" hackeados [PROBABLE: https://www.treyexgaming.com/bioshock-legacy-edition-walkthrough-new-achievements/].
   - Prohíbe: armas de fuego (incluso disparar por accidente a un enemigo) [PROBABLE, guía fan].
   - Cámara de investigación: no la menciona ni Steam ni la guía; como no hace daño, probablemente permitida [NO VERIFICADO / PROBABLE].
   - Excepciones obligatorias de historia: no se documenta ninguna; la guía sugiere volver a la llave apenas el juego obliga a recoger un arma [NO VERIFICADO].
   - Dificultad: no afecta a la elegibilidad según la guía; los Big Daddy cuestan más [PROBABLE].
2. **"Worlds of Hurt" - Tough Guy** (#154, Challenge Room): "Rescued the Little Sister in Worlds of Hurt on medium or higher difficulty using only the wrench." [VERIFICADO texto actual]. Vandal conserva la versión anterior: "using only plasmids, tonics, the wrench, and the research camera" [VERIFICADO texto en Vandal]. Es decir, la descripción actual es más corta pero la anterior permitía plásmidos, tónicos y cámara; no hay confirmación de que la regla haya cambiado [NO VERIFICADO].
3. "The 'I' in Team" - Pacifist (#146): rescatar sin destruir torretas de ametralladora (Challenge Room) [VERIFICADO].

No existen en la lista: "Pacifista/sin disparar", "Cuerpo de Hierro", "Fort Frolic Nunca" [VERIFICADO: no figuran en las 68]. Los logros de decisión son "Little Sister Savior" (no cosechar ninguna) y "Dealt with every Little Sister" (cosechar o rescatar todas).

### (b) Compatibilidad
- Compatibles sin conflicto en una misma partida, a menos que se indique: hackeos, investigación (Fully Researched x7, Prolific, Research PhD, Valedictorian), Little Sister Savior, Dealt with every Little Sister (rescatar a todas cumple ambos), Historian, Black Box Recovery, Tonic Collector, inventos, mejoras de armas, Maxed Tracks [PROBABLE: lógica de las condiciones; ninguna prohíbe a otra].
- Brass Balls (Hard) vs I Chose the Impossible / A Man Chooses / Seriously Good At This (Survivor): excluyentes por dificultad, ver (c).
- Wrench-only + dificultades altas: compatible en teoría; muy duro [PROBABLE].
- Mejorar/inventar munición no requiere disparar: compatible con wrench-only [PROBABLE]. Los hackeos de torretas/bots/cámaras/cajas/máquinas sobre todo son compatibles (de hecho torretas hackeadas son el daño permitido).
- Valedictorian vs Research PhD: ambos piden investigación; un sujeto ya al 100% no da fotos graduadas, así que hay que tomar la A antes de completar la investigación. En Nueva Partida+ con investigación previa puede ser imposible conseguir la A [PROBABLE, guía fan].
- Black Box Recovery: se pide en una sola partida; un reload puede perder el progreso de coleccionables [PROBABLE, guía fan].
- Challenge Rooms: se hacen aparte, independiente de la dificultad salvo Expert/Tough Guy ("medium o superior") [VERIFICADO texto].

### (c) ¿100% en una partida?
No está demostrado. [PROBABLE] mínimo 2 partidas completas:
- **Partida A (Hard, Vita-Cámaras desactivadas):** Brass Balls, más Wrench-only, Little Sister Savior (rescatar a todas = también "Dealt with every"), Black Box, Valedictorian, Research PhD, Historian, resto de acumulativos.
- **Partida B (Survivor, sin Vita-Cámaras, Nueva Partida+ si se quiere):** I Chose the Impossible, A Man Chooses, Seriously Good At This (según comentarios, "hardest" = Survivor [PROBABLE]).
- Challenge Rooms: aparte, sin partida completa.
Razón: Brass Balls pide Hard; hasta el 10 dic se usaba el truco de jugar fácil y subir a Survivor ante el jefe final, ahora cerrado por el parche [VERIFICADO]. Si completar Survivor sin Vita-Cámaras también otorga Brass Balls, bastaría una [NO VERIFICADO; comentarios contradictorios]. Reportes de que Brass Balls solo sale en Hard, anecdóticos [PROBABLE].

### (d) Diferencias entre ediciones
- BioShock (2007, app 7670): 0 logros en Steam.
- BioShock Remastered (409710 antes del 10 dic 2026): 65 logros.
- BioShock: Legacy Edition (409710 hoy): 68 = 65 + Black Box Recovery, Valedictorian, Brought a Wrench to a Gun Fight [VERIFICADO].
- Consolas (Xbox/PS): fuera de alcance; TrueAchievements/PSNProfiles/Exophase/SteamDB/SteamHunters no se pudieron leer (403/429/no consultados) [NO VERIFICADO].

### (e) Vita-Cámaras
Se pueden desactivar en el menú de opciones (pausa > Opciones), con respawn y muerte = recarga [PROBABLE, guías: gamepressure/trophieshunter/TrueAchievements; no leí el menú real]. Afecta a Brass Balls (#141) e "I Chose the Impossible" (#142), cuya condición es "sin usar Vita-Cámara"; desactivarlas es la forma segura de cumplirlas [PROBABLE]. Una guía indica que no hace falta desactivarlas para "Seriously Good At This" [PROBABLE]. Si desactivarlas por sí solo bloquea otros logros: no hay evidencia [NO VERIFICADO].

### (f) API de Steam para sincronizar logros
- `ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002/?gameid=409710`: **sin clave**, responde 200, pero SIN cabeceras CORS (`access-control-allow-origin` ausente, probado con `curl -sI -H Origin`) [VERIFICADO]. No usable directo desde navegador; sí desde una Function.
- `GetPlayerAchievements` y `GetSchemaForGame`: requieren `key` (400 "Required parameter 'key' is missing") [VERIFICADO]. Además el perfil/juego del usuario debe ser público; la clave no puede ir en el cliente [VERIFICADO key / PROBABLE perfil].
- Nombres, descripciones e iconos: el JSON de la página pública de stats basta para generar un catálogo estático sin clave (hecho aquí).
- **Recomendación:** Pages Function opcional (Cloudflare/Vercel) con `STEAM_API_KEY` como secreto del lado servidor, que proxee `GetPlayerAchievements` (appid 409710, steamid64 o resolución vanity) con caché de ~5-15 min y CORS del propio dominio; si el perfil es privado, devolver error claro y fallback a marcado manual. Clave Steam: gratuita (sin costo). Los 3 logros Legacy usan api_name `ACHIEVEMENT_1155/1156/1116`, hacer la lista dinámica por `api_name` [VERIFICADO].

## 4. Fuentes leídas
- https://steamcommunity.com/stats/409710/achievements?l=english (también l=spanish, l=latam)
- https://store.steampowered.com/api/appdetails?appids=409710 y ?appids=7670
- https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002/?gameid=409710
- https://api.steampowered.com/ISteamNews/GetNewsForApp/v0002/?appid=409710 (anuncios 2026-12-10/11/15; "BioShock: Legacy Edition Update Notes - December 10, 2026")
- https://www.treyexgaming.com/bioshock-legacy-edition-walkthrough-new-achievements/
- https://vandal.elespanol.com/logros/pc/bioshock-remastered/42148
- https://trophieshunter.com/games/bioshock-remastered-gog/achievements/seriously-good-at-this
- Resultados de búsqueda (gamepressure, TrueAchievements, WeMod ES), solo snippets.

## 5. Incertidumbres
- Guías de Steam 2228423965, 2230084078 y 3854201142: 429, no leídas. SteamHunters 403, TrueAchievements 403. Exophase, SteamPeaks, SteamDB, Fandom, PSNProfiles no consultados.
- Reglas exactas de Brought a Wrench (cámara, excepciones de historia, bots) solo de guía fan.
- El número 16 de Black Box Recovery proviene de una guía fan, Steam no lo da.
- Qué dificultad exacta cuenta como "hardest" en #133; si Survivor otorga Brass Balls.
- Efecto de desactivar Vita-Cámaras sobre otros logros; mecánica exacta del menú.
- Iconos de los 3 logros Legacy: 404.
- Nombres en español oficiales: no existen en Steam; Vandal usa inglés.
- Categorías, "perdible" y "momento recomendado" son criterio propio, [PROBABLE].
- Un titular de PlayGround.ru (12-08) menciona cambios "In the main campaign" en descripciones por SteamDB; no lo vi en las descripciones actuales, no verificado.
