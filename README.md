# Anki Miner

App local para minar oraciones en inglés: escribes una palabra y una frase, genera los audios con ElevenLabs, traduce al español y crea la tarjeta en Anki usando tu plantilla **English Vocab Pro** (deck **Mining Words**).

## Requisitos

- Node 20 o superior.
- Anki abierto con el addon [AnkiConnect](https://ankiweb.net/shared/info/2055492159) instalado.
- Una API key de ElevenLabs.

## Instalación

```powershell
npm install
Copy-Item .env.example .env   # si no existe .env
npm start
```

Abre <http://localhost:3737>.

## Configuración (`.env`)

| Variable | Descripción |
|---|---|
| `ELEVENLABS_API_KEY` | Tu API key de ElevenLabs (solo permiso de texto a voz). |
| `ELEVENLABS_VOICE_ID` | Voz por defecto. Valor actual: Matilda `XrExE9yKIg1WjnnlVkGX`. |
| `ELEVENLABS_MODEL_ID` | `eleven_multilingual_v2` por defecto. |
| `ELEVENLABS_WORD_SPEED` | Velocidad del audio de la palabra (0.7 – 1.2). |
| `ANKI_DECK` / `ANKI_MODEL` | Destino de las tarjetas. |
| `TARGET_LANG` | Idioma de traducción (`es`). |
| `MAX_SENTENCE_CHARS` | Límite de la frase para cuidar los créditos. |
| `CACHE_DIR` | Carpeta de audios y traducciones cacheadas. |

## Uso

1. Escribe la **palabra** y la **frase** (en inglés).
2. La app te dice al instante si esa palabra **ya existe en Anki**, como en qué estado está. Si está en tu deck, el botón pasa a **Añadir otra vez** y te pide confirmación antes de gastar créditos.
3. Mientras escribes, la app muestra el **costo estimado**: qué audios están en cache y cuántos caracteres se sintetizarían.
4. Pulsa **Preview** (`Alt+P`): genera los dos audios por etapas (puedes **Cancelar** en cualquier momento) y autocompleta significado y traducción.
5. Ajusta el **Meaning** o la **traducción** si quieres (son texto plano, una idea por línea).
6. Pulsa **Añadir a Anki** (`Ctrl+Enter`).

Atajos: `Alt+P` preview · `Ctrl+Enter` añadir · `Alt+1` re-escuchar la palabra · `Alt+2` re-escuchar la frase · `Esc` limpiar el formulario.

El borrador (palabra, frase, significado, traducción y voz) y el historial con deshacer **sobreviven al refresh**: se guardan en `localStorage`.

Los audios se guardan en `cache/audio` y en la carpeta media de Anki. Si repites una palabra o frase, se reutiliza el archivo y **no se gastan créditos**.

## Estado del deck

Arriba de todo, la app resume tu deck de Anki: **palabras** totales, **nuevas**, **en proceso** y **aprendidas**, con una barra de distribución.

- **Nueva**: todavía no la estudiaste.
- **En proceso**: está en aprendizaje o en repaso con intervalo menor a 21 días.
- **Aprendida**: tarjeta en repaso madura, con intervalo de **21 días o más** (el criterio de Anki).

El conteo se cachea 20 segundos y se refresca solo al añadir o deshacer una tarjeta. El botón **Actualizar** fuerza una lectura nueva.

El chequeo de duplicados busca primero en el deck configurado y, si no está, en el resto de tu colección. Si aparece en otro deck lo muestra como aviso, sin bloquear: igual puedes añadirla a este. **Ver en Anki** abre la tarjeta en el navegador de Anki.

## Campos que se rellenan

| Campo | Contenido |
|---|---|
| `Word` | La palabra |
| `Meaning` | Traducción + IPA + definiciones en inglés (`<br>` entre líneas) |
| `Sentence` | La frase |
| `SentenceTranslation` | Traducción al español |
| `WordAudio` | `[sound:...]` del audio de la palabra |
| `SentenceAudio` | `[sound:...]` del audio de la frase |

Etiquetas: `mining auto`.

## Límites de ElevenLabs

- El plan gratuito permite 10.000 caracteres al mes.
- Las voces de la **Voice Library** requieren plan pago vía API. El selector solo muestra las voces **Default**, que sí funcionan en el plan gratuito.
- Si eliges una voz que requiere pago, la app muestra un mensaje claro en vez de fallar.

## Tests

```powershell
npm test
```

## Estructura

```
src/
  server.js            arranque de Express
  config.js            lectura y validación de .env
  routes/              endpoints (/api/health, /stats, /check, /reveal, /preview, /mine, /audio, /audio/plan, /enrich, /undo, /media, /voices)
  services/            AnkiConnect, ElevenLabs, traductor, diccionario, enriquecimiento
  lib/                 utilidades (slug, texto, errores, validación)
public/                interfaz (HTML, CSS, JS sin build)
test/                  pruebas con node:test
cache/                 audios y traducciones (no versionar)
```

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| "Anki desconectado" | Abre Anki y verifica que AnkiConnect esté instalado y activo. |
| "Faltan campos..." | El modelo y el deck deben coincidir con `ANKI_MODEL` y `ANKI_DECK`. |
| "Esa voz requiere plan pago" | Elige una voz Default en el selector. |
| "Te quedaste sin créditos" | Espera al reinicio mensual o mejora el plan. |
| La traducción falla | La nota se crea igual, solo queda vacío el campo correspondiente. |
