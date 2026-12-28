# Cuéntamelo todo

Dos libros en blanco llenos de preguntas, uno para mamá (`/mama/`) y otro para papá (`/papa/`). Cada uno empieza envuelto para regalo, tiene 12 capítulos con su escena desplegable en 3D y 133 preguntas. Cada respuesta pone una baldosa en el suelo.

## Cambiar textos

- **Dedicatorias, nombres y firma:** `js/config.js`.
- **Preguntas:** `js/preguntas.js`. Se puede cambiar el texto, quitar preguntas o añadir. Lo que no se cambia nunca es el identificador (`casa-puerta`), porque une cada respuesta con su pregunta.

## Cómo se usa

1. Le mandas a cada uno su enlace (`/mama/` o `/papa/`).
2. Lo abre, contesta escribiendo o hablando y pulsa **Siguiente**. Se guarda solo.
3. Al acabar cada capítulo, y siempre que quiera, pulsa **Mandar**, elige WhatsApp y te busca. En ordenador se descarga el archivo y le dice cómo adjuntarlo.
4. Tú guardas ese archivo, entras en `/leer/` y lo abres. Se lee en el mismo libro 3D. Si te manda otro más adelante, se suma y te lleva a lo que no hayas leído.

El archivo también se abre solo, sin esta página, en un navegador.

## Dónde se guardan las respuestas

En el móvil u ordenador donde se escriben, y en el archivo que te manden. Ni GitHub ni nadie más las recibe. Eso implica dos cosas:

- Hay que escribir siempre en el mismo aparato y con el mismo navegador.
- Si se borran los datos del navegador, se pierde lo que no te hayan mandado. En iPhone puede pasar si se tira una semana sin abrir la página. Por eso conviene mandar el libro a menudo.

Si alguien cambia de móvil o lo pierde todo, devuélvele su último archivo: en **Capítulos → He cambiado de móvil o de ordenador** lo abre y vuelve lo que había escrito.

**Contarlo hablando** usa el dictado del navegador, que en Chrome y Safari puede pasar la voz por los servidores de Google o Apple. **Grabar mi voz** no sale del aparato.

## Imprimir

**Capítulos → Leer o imprimir el libro**. Sale en A5. Marcando «En blanco, para escribir a mano» sale entero con renglones.
## Publicar en GitHub Pages

1. Crea un repositorio y sube el contenido de esta carpeta (con `index.html` en la raíz).
2. Settings → Pages → Deploy from a branch → `main` y `/ (root)`.
3. En un par de minutos estará en `https://USUARIO.github.io/REPOSITORIO/`.

## Probar el regalo otra vez

Añade `?regalo` al final del enlace (`/mama/?regalo`) y vuelve a salir envuelto. No borra ninguna respuesta.
