# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Un solo usuario: el dueño del proyecto, estudiando inglés de forma autodidacta. La situación típica es la inmersión (leyendo o escuchando algo en inglés): encuentra una palabra que quiere aprender y necesita convertirla en tarjeta de Anki sin salir del flujo. Herramienta personal y local; no se hostea ni se comparte.

## Product Purpose

Minar oraciones en inglés: dada una palabra y una frase de ejemplo, la app genera los audios con ElevenLabs, traduce al español y crea la tarjeta en Anki lista para estudiar. El éxito es que crear una tarjeta completa (con audio de palabra y de frase) cueste segundos y no interrumpa la lectura.

## Positioning

A diferencia de armar tarjetas a mano en Anki o de encadenar herramientas sueltas (TTS + traductor + diccionario), todo el pipeline ocurre en un solo flujo de dos campos, con caché de audios y traducciones para no gastar créditos de ElevenLabs al repetir contenido.

## Operating Context

- Corre local en `http://localhost:3737` (`npm start`), con Anki abierto y el addon AnkiConnect activo.
- Depende de credenciales propias del usuario (`.env`): API key de ElevenLabs y configuración de deck/modelo.
- Los audios se guardan en `cache/audio` y en la carpeta media de Anki.
- Interfaz en español; el contenido minado es en inglés con traducción al español.

## Capabilities and Constraints

- Flujo confirmado: **Palabra** + **Frase** → **Preview** (`Alt+P`, genera audios y autocompleta Meaning y traducción) → **Añadir a Anki** (`Ctrl+Enter`). Meaning y traducción son editables (texto plano, una idea por línea).
- **Costo estimado al escribir**: muestra qué audios ya están en cache y cuántos caracteres se sintetizarían (`/api/audio/plan`), para decidir antes de gastar créditos.
- **Generación por etapas y cancelable**: el preview produce palabra, frase y texto con progreso visible y un botón **Cancelar** disponible durante todo el proceso.
- **Borrador e historial persistentes**: palabra, frase, significado, traducción, voz e historial con deshacer sobreviven al refresh mediante `localStorage`.
- **Estado del deck**: panel con palabras totales, nuevas, en proceso y aprendidas (maduras: intervalo ≥ 21 días), más barra de distribución y pendientes del día. Cachea 20 s y se refresca al añadir o deshacer.
- **Chequeo de duplicados al escribir**: identifica si la palabra ya está en el deck (con su estado: nueva, en proceso, aprendida, suspendida) o en otro deck de la colección; ofrece **Ver en Anki** y convierte el botón en **Añadir otra vez** con confirmación previa antes de gastar créditos.
- Destino fijo por configuración: deck **Mining Words**, plantilla **English Vocab Pro**. Campos rellenados: `Word`, `Meaning` (traducción + IPA + definiciones, `<br>` entre líneas), `Sentence`, `SentenceTranslation`, `WordAudio`, `SentenceAudio`. Etiquetas: `mining auto`.
- Selector de voces: solo voces **Default** de ElevenLabs (las de Voice Library requieren plan pago; la app avisa con mensaje claro si se elige una).
- Límites de ElevenLabs: plan gratuito de 10.000 caracteres/mes; `MAX_SENTENCE_CHARS` (300 por defecto) limita la frase para cuidar créditos, con un contador `0 / 300` visible bajo el campo; el caché evita gastos repetidos.
- Historial de tarjetas añadidas con acción de deshacer (`/api/undo`).
- Degradación amable: si la traducción falla, la nota se crea igual con el campo vacío; si Anki está desconectado, la UI lo muestra.
- Stack existente: Node 20+, Express 5, frontend sin build (HTML/CSS/JS en `public/`). Sin framework de UI ni paso de compilación: restricción técnica a preservar.

## Brand Commitments

- Nombre: **Anki Miner**.
- Idioma de la interfaz: español.
- Sin logo, paleta, tipografía ni voz de marca establecidos como vinculantes.

## Evidence on Hand

- `README.md`: documentación completa y confirmada por el usuario como la verdad del producto.
- `public/index.html`, `public/styles.css`, `public/app.js`: implementación visual vigente (autoridad incumbente; para el rediseño se trata como evidencia y anti-referencia).
- No hay testimonios, métricas ni usuarios externos; trabajos futuros no deben fabricarlos.

## Product Principles

1. **El flujo manda:** todo lo que aleje al usuario de leer y minar es fricción; la página existe para hacer una tarjeta en segundos.
2. **Los créditos son escasos:** caché agresivo, límites visibles y avisos antes de gastar.
3. **Degradar, no romper:** fallos parciales (traducción, Anki apagado) se comunican sin bloquear la tarea.
4. **Local y simple:** sin cuentas, sin build, sin dependencias innecesarias; la app sirve a un solo usuario en su máquina.
