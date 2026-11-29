# APA Álbum 3D — Colección WCOP 2026

[![Demo Interactivo](https://img.shields.io/badge/Demo%203D-GitHub%20Pages-0b2333?style=for-the-badge)](https://ziloxx.github.io/APA-Album/)
[![Tests](https://img.shields.io/badge/Tests-Passing-1f7a4d?style=for-the-badge)](#-desarrollo-y-pruebas)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL%203D-111111?style=for-the-badge&logo=three.dot.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-dd2c00?style=for-the-badge&logo=firebase&logoColor=white)](https://firebase.google.com/)

Álbum digital interactivo de figuritas en **3D** hecho para la comunidad de Pokémon competitivo argentino (**APA**) con motivo de la **WCOP 2026**. Combina apertura de sobres metalizados en **Three.js / WebGL**, visor giratorio por acabado, álbum completo de **68 figuritas en 9 secciones históricas**, mercado de **Tradeos**, **Licuadora de Repetidas** y **Ranking** en vivo.

👉 **[Probar ahora la demo interactiva en vivo (sin registro)](https://ziloxx.github.io/APA-Album/)** — Arranca con una colección precargada realista (`14 / 68` pegadas, figuritas listas para pegar, repetidas disponibles y ofertas activas de la comunidad) y guarda todo en el navegador.

---

## Qué podés probar

- **Sobres 3D en tiempo real (`Three.js`):** sobre metalizado interactivo con apertura animada, selector de escenarios de prueba (*Sorpresa*, *Chetado de 4 figuritas*, *Fallido de 2*, *Capitanes + Dorado*), audio procedural opcional con Web Audio API y ajuste de calidad (`Alta`, `Ligera`, `Sin 3D`).
- **Visor 3D con 5 acabados distintos:** *Satinada*, *Edición Histórica*, *Escudo Foil*, *Holográfica* y *Edición Dorada* (`JUSTFRANCO`), con giro por arrastre y vista del reverso.
- **Álbum coleccionable (68 figuritas · 9 secciones):** *Capitanes*, *Titulares*, *Suplentes*, *Extras*, *Logos Patrios*, *Net Battle Era*, *Pandora Era*, *Smogon Era* y *Picardías*, con filtros (*Todas*, *Pegadas*, *Para pegar*, *Faltantes*), pegado individual o masivo en 1 clic y salto rápido por sección.
- **Centro de Tradeos + Licuadora de Repetidas:** intercambiá copias sobrantes con otros coleccionistas o combiná **3 repetidas** para fusionar una nueva figurita viendo en vivo las probabilidades reales por rareza (con receta secreta `2× JUSTFRANCO` para elegir premio a mano).
- **Canje de códigos y Ranking:** probá canjear el código `WCOP26` para recibir un sobre extra, consultá el podio de coleccionistas y abrí el álbum público de cualquier participante.

---

## Arquitectura

- **Frontend y motor 3D (`js/`):** JavaScript modular (`ES Modules`) sin framework externo pesado, `Three.js` (`WebGLRenderer`, `RoomEnvironment`, materiales físicos con `iridescence` y `clearcoat`) y sonido sintetizado en `js/visual/sound.js`.
- **Dominio y pruebas (`js/blend.js`, `js/data.js`, `tests/`):** catálogo tipificado de 68 figuritas, probabilidades de apertura, fusión ponderada de la Licuadora e invariantes de sesión verificados con `node --test` y `jsdom`.
- **Persistencia dual (`js/store.js`, `js/demo-mode.js`, `js/firebase-config.js`):** usa **Firebase Auth + Cloud Firestore** cuando existen variables `VITE_FIREBASE_*`, o activa automáticamente el **Modo Demo local** sobre `localStorage` cuando se ejecuta sin credenciales.
- **Despliegue automático:** compilado con Vite (`npm run build`) y publicado en GitHub Pages desde [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

---

## Desarrollo y pruebas

Requiere Node.js 22 o superior.

```bash
# Instalar dependencias
npm ci

# Ejecutar pruebas automatizadas
npm test

# Levantar servidor de desarrollo (arranca listo en Modo Demo)
npm run dev

# Compilar versión estática de producción en dist/
npm run build
```

Para conectarlo a una instancia propia de Firebase, copiá [`.env.example`](.env.example) a `.env` y completá tus claves públicas `VITE_FIREBASE_*`.
