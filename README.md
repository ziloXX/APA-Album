# APA Álbum 3D — Colección WCOP 2026

[![Abrir App](https://img.shields.io/badge/Abrir%20App-Firebase%20Hosting-0b2333?style=for-the-badge)](https://argentina-album-ar.web.app)
[![Tests](https://img.shields.io/badge/Tests-22%20passing-1f7a4d?style=for-the-badge)](#-desarrollo-y-pruebas)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL%203D-111111?style=for-the-badge&logo=three.dot.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-dd2c00?style=for-the-badge&logo=firebase&logoColor=white)](https://firebase.google.com/)

Álbum digital interactivo de figuritas en **3D** hecho para la comunidad de Pokémon competitivo argentino (**APA**) con motivo de la **WCOP 2026**. Combina apertura interactiva de sobres en **Three.js / WebGL**, visor 3D giratorio con **5 acabados mate-satinados, foil, holográficos y dorados**, álbum de **68 figuritas en 9 secciones**, mercado de **Tradeos**, **Licuadora de Repetidas** y **Ranking** en vivo conectado a **Firebase Auth + Cloud Firestore**.

👉 **[Abrir APA Álbum 3D en vivo](https://argentina-album-ar.web.app)** — Ingresá en 1 clic con **Google (OAuth)** o con tu cuenta clásica de APA.

---

## Qué incluye

- **Ingreso rápido con Google OAuth + cuentas APA:** iniciá sesión con Google (crea automáticamente tu perfil, álbum e inventario inicial en Firestore) o entrá con tu usuario y contraseña de siempre.
- **Sobres 3D interactivos (`Three.js`):** girá el sobre en 360° para inspeccionarlo, deslizá el borde superior para rasgar el precinto, mirá cómo baja el sobre mientras salen las figuritas de espalda y se dan vuelta en pila 3D (ordenadas para dejar la más rara para el final), y deslizá cada figurita hacia arriba para guardarla y descubrir la siguiente.
- **Visor 3D con 5 acabados sin reflejos invasivos:** *Satinada*, *Edición Histórica*, *Escudo Foil*, *Holográfica* y *Edición Dorada* (`JUSTFRANCO`), con iluminación suave mate-satinada, borde metálico por rareza y giro libre frente/reverso.
- **Audio procedural y modos visuales:** efectos sintetizados opcionales con Web Audio API (rasgado de sobre, deslizado, campanadas por rareza y pegado) y selector de calidad (`Alta`, `Ligera`, `Sin 3D` con pila interactiva 2D).
- **Álbum coleccionable (68 figuritas · 9 secciones):** *Capitanes*, *Titulares*, *Suplentes*, *Extras*, *Logos Patrios*, *Net Battle Era*, *Pandora Era*, *Smogon Era* y *Picardías*, con filtros (*Todas*, *Pegadas*, *Para pegar*, *Faltantes*), pegado individual o masivo en 1 clic y salto rápido por sección.
- **Centro de Tradeos + Licuadora de Repetidas:** intercambiá copias sobrantes en tiempo real con otros coleccionistas o combiná **3 repetidas** para fusionar una nueva figurita viendo las probabilidades por rareza (incluida la receta `2× JUSTFRANCO` para elegir premio a mano).
- **Canje de códigos y Ranking:** canjeá códigos oficiales de victoria para recibir sobres extra, consultá el podio en vivo y abrí el álbum público de cualquier participante.

---

## Arquitectura

- **Frontend y escena 3D (`js/visual/`):** JavaScript modular (`ES Modules`) sin frameworks pesados, `Three.js` (`WebGLRenderer` con tone mapping equilibrado e iluminación controlada) y sonido procedural en `js/visual/sound.js`.
- **Dominio y pruebas (`js/blend.js`, `js/data.js`, `tests/`):** catálogo tipificado de 68 figuritas, probabilidades de apertura, fusión ponderada de la Licuadora e invariantes de sesión y pila 3D verificados con `node --test` y `jsdom`.
- **Backend (`js/firebase-config.js`, `js/auth.js`, `js/store.js`, `firestore.rules`):** **Firebase Auth** (Google OAuth + Email/Password) y **Cloud Firestore** con transacciones atómicas para sobres diarios/códigos e intercambios.

---

## Desarrollo, pruebas y despliegue

Requiere Node.js 22 o superior. En Windows PowerShell usar `npm.cmd` si la política de scripts está restringida.

```bash
# Instalar dependencias
npm ci

# Ejecutar pruebas automatizadas (22 tests)
npm test

# Levantar servidor de desarrollo local
npm run dev

# Compilar versión de producción en dist/
npm run build
```

Para desplegar en Firebase Hosting (`argentina-album-ar`):

1. Verificá tener habilitado **Google** en *Firebase Console → Authentication → Sign-in method*.
2. Ejecutá `firebase deploy` (o `firebase deploy --only hosting,firestore:rules`).

Podés definir variables `VITE_FIREBASE_*` en `.env` (ver [`.env.example`](.env.example)) si querés apuntar el proyecto a otra instancia de Firebase.
