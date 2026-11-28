# PAES M1 · Entrenamiento

Web estática (HTML + CSS + JS, sin build) para practicar Matemática M1 con **1.195 preguntas**:
1.035 del *Libro 1000* (Preu M30M) y 160 de las guías *MateAnto*. Cada pregunta es un recorte fiel del PDF,
así que **tablas, gráficos, rectas numéricas, fracciones y figuras se ven exactamente como en el original**.

## Para estudiantes
- **Practicar**: filtra por banco, eje, unidad, nivel y estado. Una pregunta resuelta bien **no vuelve a salir** en «Pendientes».
  Las falladas quedan marcadas y se repasan desde Inicio. Teclado: `A–D` o `1–4` para responder, `N` siguiente.
- **Ensayo**: contrarreloj (ritmo PAES 2:09 por pregunta), sin feedback hasta el final, con resultado por eje.
- **Progreso**: gráficos por día, por eje y por unidad; respaldo exportable.
- **Formulario** (114 fórmulas) y **Método**. Funciona sin conexión una vez cargado (PWA) y tiene modo oscuro.

## Para el profesor (pestaña «Profesor»)
- Las 160 preguntas de MateAnto ya traen clave (leída de las hojas de respuestas del PDF).
- El Libro 1000 **no trae respuestas** (están en la plataforma de M30M), por eso esas preguntas usan
  autoevaluación hasta que cargues claves: pega las letras de cada conjunto (`BCADB…`) o márcalas una a una.
- Para publicarlas a todos: **Exportar claves.json** y reemplaza `data/claves.json` en el repositorio.
- Nota: en un sitio estático las claves son públicas (cualquiera puede abrir `claves.json`).

## Publicar en GitHub Pages
1. Crea un repositorio y sube **todo el contenido** de esta carpeta (incluida `img/` y el archivo `.nojekyll`).
2. *Settings → Pages → Deploy from a branch → `main` / `/ (root)`*.
3. Abre `https://TU-USUARIO.github.io/NOMBRE-REPO/`.

Prueba local: `python -m http.server` y abre `http://localhost:8000` (con doble clic en `index.html` no cargan los datos).

## Estructura
```
index.html  styles.css  app.js  sw.js  manifest.webmanifest  icon.svg
data/datos.json     metadatos de las 1.195 preguntas
data/claves.json    {id: "A".."D"}
data/formulas.json  formulario
img/                recortes del Libro 1000 (.webp)   img/ma/  recortes MateAnto
```
El progreso se guarda en `localStorage` del navegador de cada estudiante.

## Créditos
Contenido de *Libro 1000 – Preuniversitario M30M* y *MateAnto*; úsalo respetando sus condiciones.
KaTeX se carga desde jsDelivr para el formulario.
