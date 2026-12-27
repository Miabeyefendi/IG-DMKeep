<div align="center">

# 📖 Guía de IG-DMKeep

**v3.1.0 · Última actualización 2026-12-27**

[English](../guides/TUTORIAL.md) · [Türkçe](./TUTORIAL_TR.md) · **Español** · [简体中文](./TUTORIAL_ZH.md) · [Русский](./TUTORIAL_RU.md)

[Volver al README](./README_ES.md) · [Cambios](../../CHANGELOG.md)

</div>

---

Este documento explica cómo funciona IG-DMKeep por dentro. Si solo quieres ejecutarlo, el [README](./README_ES.md) es más corto.

## 📑 Contenido

- [Visión general](#-visión-general)
- [Instalación](#-instalación)
- [Recorrido por la interfaz](#️-recorrido-por-la-interfaz)
- [Referencia de funciones](#-referencia-de-funciones)
- [Referencia de configuración](#️-referencia-de-configuración)
- [Resolución de problemas](#-resolución-de-problemas)
- [Preguntas frecuentes](#-preguntas-frecuentes)
- [Glosario](#-glosario)

---

## 🔭 Visión general

### Qué hace

Instagram te ofrece una descarga de datos, pero lo que llega es un archivo pensado para cumplir la normativa, no para leerse. IG-DMKeep hace lo contrario: lee la conversación que tienes delante, en el navegador donde ya has iniciado sesión, y la escribe en un formato que puedes usar de verdad.

### Cómo funciona

```
  Hilo de DM abierto en la pagina
        |
        |  el motor de scroll recorre el hilo hacia atras
        v
  Analizador del DOM  -----------> registros de mensajes
        |                           texto, marca de tiempo, remitente, reacciones
        |
  hooks de red (fetch / XHR / PerformanceObserver)
        |                           URLs directas que el DOM nunca muestra
        v
  fusion por elemento de la pagina
        |
        +--> JSON        estructurado, para procesar
        +--> TXT         plano, para leer
        +--> Markdown    para publicar
        +--> ZIP         texto mas los archivos descargados
```

Lo importante es la segunda entrada. Instagram no pone en el DOM un enlace utilizable a un reel o a una nota de voz, así que analizar solo la página te deja un mensaje que dice "aquí había un vídeo". Los hooks observan el tráfico que genera la propia página y se quedan con las URLs que pasan.

### Estructura de archivos

| Ruta | Qué es |
|---|---|
| `src/core/instadm-scraper-v2.js` | La herramienta actual, todo lo descrito aquí. Es el archivo que se pega |
| `src/core/v2/`, `src/configs/`, `src/utils/`, `src/services/`, `src/assets/` | Las partes de v2. `node build.js` las une en el archivo de arriba |
| `src/core/instadm-scraper.js` | La versión original, 342 líneas, salida por consola y exportación de texto |

---

## 📦 Instalación

### Requisitos

- Un navegador de escritorio. La versión móvil no renderiza la conversación igual y no está soportada.
- Tu propia cuenta de Instagram, con la sesión iniciada en `www.instagram.com`.
- Nada más. Sin extensión, sin compilación, sin clave de API.

### Paso a paso

1. Abre `www.instagram.com` e inicia sesión.
2. Abre el hilo de DM que quieres guardar. **No la lista de la bandeja de entrada, el hilo en sí.** El script lee lo que está renderizado, y en la bandeja no hay conversación que leer.
3. Espera a que los mensajes sean visibles.
4. Abre la consola con `F12`, o `Ctrl + Shift + J` en Chrome y Edge, `Ctrl + Shift + K` en Firefox, `Cmd + Option + J` en Mac.
5. Pega `instadm-scraper-v2.js` completo y pulsa Enter.

Algunos navegadores bloquean el código pegado en la consola hasta que escribes `allow pasting` una vez. Es una medida de seguridad del navegador, no un error de este script.

### Verificar que ha funcionado

El panel aparece sobre la página. Si en su lugar ves `Conversation container not found`, el paso 2 no ocurrió: entra en el hilo e inténtalo otra vez. Si ya estás dentro, abre Selectores, pulsa Elegir junto a Mensaje y haz clic en cualquier mensaje.

### Desinstalar

Pulsa Cerrar en el panel o recarga la página. No se instala nada. Si enseñaste selectores, quedan en el `localStorage` del navegador con el nombre `ig-dmkeep-selectors`; para borrarlos, pulsa Borrar junto a cada uno en Selectores.

---

## 🖥️ Recorrido por la interfaz

El panel se inyecta en la página y flota sobre ella. La maquetación de debajo queda intacta, así que Instagram sigue funcionando con el panel abierto. A la izquierda hay un menú con cuatro pantallas, que en ventanas estrechas pasa abajo. La línea de estado y el botón de escaneo están arriba en todas. El panel sigue el tema claro u oscuro del ordenador.

| Zona | Qué contiene |
|---|---|
| Chat | Cifras, búsqueda, filtro por tipo y los mensajes recogidos, cada uno con una casilla |
| Selectores | Qué encontró el script como mensaje, remitente, fecha, foto y mensaje de voz, con botones Elegir para corregirlo |
| Exportar | Botones de descarga, audio a texto, opciones de enlaces y archivos multimedia |
| Ajustes | Idioma, versión, enlaces |

Durante el escaneo el panel se reduce a la esquina; el estado, el progreso y el botón Detener siguen a la vista.

---

## 🧩 Referencia de funciones

### Enseñar selectores

**Qué hace.** Cuando el script no encuentra los mensajes o los mezcla, le muestras qué parte de la página es cada cosa.

**Cómo funciona.** En Selectores, pulsa Elegir en una fila y haz clic en esa parte del chat. El script deduce un selector, enmarca todo lo que coincide en la página y dice cuántos encontró. Si alguno queda sin marco, haz clic también en él o pulsa Probar otra opción. Con Usar esto, el selector se guarda en ese navegador y tiene prioridad sobre la búsqueda automática. Esc cancela. Copiar ajustes da lo que enseñaste en JSON; quien tenga el mismo diseño puede usarlo con Pegar ajustes.

**Límites.** Solo puedes hacer clic en lo que está en pantalla. Si Instagram cambia el diseño, el selector deja de encontrar nada, la fila muestra 0 y hay que elegir de nuevo.

### Captura de medios y sistema de hooks

**Qué hace.** Recupera URLs directas de reels, mensajes de voz e imágenes a resolución completa.

**Cómo funciona.** Antes de empezar el escaneo se envuelven `fetch` y `XMLHttpRequest`, de modo que toda petición que hace la página pasa primero por la herramienta. En paralelo, un `PerformanceObserver` observa las entradas de tiempos de recursos, lo que atrapa medios que la página carga por vías que los envoltorios no ven. También se interceptan las URL de tipo blob, porque Instagram sirve parte del material como blobs que de otro modo quedarían inalcanzables. Todo lo que parece un medio se guarda en una tabla indexada por mensaje.

**Límites.** Un hook solo ve el tráfico que ocurre mientras la herramienta está en marcha. El material que se cargó antes de pegar el script ya pasó, y esa es una de las razones por las que el escaneo recorre el hilo en vez de leer lo que hay en pantalla.

### Detección del remitente

**Qué hace.** Decide, para cada mensaje, si lo enviaste tú o la otra persona.

**Cómo funciona.** Instagram pone el nombre de usuario del autor en las etiquetas de los botones que hay junto a cada mensaje. El script lo lee de ahí, sea cual sea el idioma de la página, o del enlace al perfil, y deduce cuál es el tuyo por el lado en que aparecen los mensajes. Si no hay etiqueta, se guía solo por la disposición.

**Límites.** En los grupos aparece el nombre; en las conversaciones de dos, Recibido y Enviado. Un mensaje sin etiqueta ni enlace al perfil queda sin nombre; en ese caso enseña el Remitente en Selectores.

### Transcripción de mensajes de voz

**Qué hace.** Convierte las notas de voz en texto buscable dentro de la exportación.

**Cómo funciona.** No ejecuta reconocimiento de voz. Instagram ya genera transcripciones para los mensajes de voz; este modo las solicita y las recoge, y adjunta cada una a su mensaje.

**Límites.** Si Instagram no tiene transcripción para una nota, no hay nada que recoger. La precisión es de Instagram, no de esta herramienta.

### Exportación ZIP

**Qué hace.** Empaqueta el texto de la conversación junto con los archivos multimedia reales en un solo archivo.

**Cómo funciona.** El archivo se construye en el navegador. Cada URL de medio capturada se descarga, se mantiene en memoria y se escribe en un ZIP estructurado junto a la exportación de texto.

**Límites.** Este es el camino lento, porque descarga cada archivo. Los hilos largos con muchos reels tardan y consumen ancho de banda real. Las conversaciones muy grandes pueden chocar con los límites de memoria del navegador; en ese caso, exporta por partes.

---

## ⚙️ Referencia de configuración

| Grupo | Opción | Qué hace |
|---|---|---|
| Chat | Búsqueda | Muestra solo los mensajes que contienen una palabra o un enlace |
| Chat | Tipo | Todo, mensajes, imágenes, audio o reels |
| Chat | Casillas | Marca mensajes para exportar solo esos. Sin ninguno marcado se exporta toda la conversación |
| Selectores | Elegir | Enseña al script un mensaje, remitente, fecha, foto, mensaje de voz o la lista haciendo clic en ellos |
| Selectores | Copiar ajustes, Pegar ajustes | Lleva lo que enseñaste a otro navegador o persona en JSON |
| Exportar | Descargar JSON, TXT, MD, ZIP | Guarda el archivo. El ZIP incluye también los archivos multimedia |
| Exportar | Audio a texto | Recoge las transcripciones de Instagram de los mensajes de voz |
| Exportar | Opciones | Qué enlaces entran en la exportación y si los archivos multimedia se descargan al ZIP |
| Ajustes | Idioma | Español, inglés o turco, para el panel y las cabeceras de la exportación |

### Dónde se guarda algo

Tus mensajes, en ningún sitio. No se escribe nada fuera del archivo de exportación que guarda tu navegador, y al recargar la página lo recogido desaparece. Lo único que queda son los selectores, si enseñaste alguno: `ig-dmkeep-selectors` en `localStorage`. No contiene mensajes ni nombres, solo selectores CSS.

---

## 🔧 Resolución de problemas

### "Conversation container not found. Open a DM thread first."

**Causa.** El script no encontró una conversación renderizada. No basta con haber iniciado sesión ni con estar en la lista de la bandeja.
**Solución.** Entra en el hilo, espera a que los mensajes sean visibles y luego pega. Si el hilo está abierto y el error persiste, pulsa Elegir junto a Mensaje en Selectores y haz clic en cualquier mensaje. Si tampoco funciona, abre una incidencia con tu navegador y versión.

### Faltan mensajes antiguos en la exportación

**Causa.** Instagram descarga mensajes de la página conforme te desplazas, así que no están en el DOM para leerse.
**Solución.** Deja que el escaneo termine. Recorre el hilo hacia atrás a propósito. Las conversaciones largas llevan tiempo. Si la línea de estado avisa de que puede faltar el principio o el final, pulsa Reescanear.

### Faltan mensajes, salen mezclados o con el remitente equivocado

**Causa.** Instagram entrega a tu cuenta un diseño que el script no conoce.
**Solución.** En Selectores, pulsa Elegir en la fila que esté mal, haz clic en esa parte del chat y luego pulsa Reescanear.

### Falta material, o el ZIP tiene menos archivos de los esperados

**Causa.** El medio se cargó antes de instalar los hooks, o su URL caducó antes de la descarga.
**Solución.** Recarga la página, pega primero el script y solo entonces escanea. No navegues por el hilo a mano antes de empezar.

### El navegador se niega a aceptar el script pegado

**Causa.** Una medida de seguridad del navegador contra la ingeniería social basada en pegar código.
**Solución.** Escribe `allow pasting` una vez en la consola y pega.

### La pestaña se congela o se queda sin memoria

**Causa.** Un hilo muy largo con mucho material retenido en memoria para el ZIP.
**Solución.** Exporta como TXT o JSON, o exporta por partes usando la selección de mensajes.

### Recoger un registro para informar de un fallo

Copia la salida de la consola. **Antes de publicarla, quita todo lo que te identifique a ti o a la otra persona:** nombres de usuario, texto de los mensajes, cookies de sesión y cualquier URL con un token. Una incidencia es pública y permanente.

---

## ❓ Preguntas frecuentes

**¿Sale algo de mi máquina?**
Solo las peticiones que Instagram haría igualmente. No hay ningún servidor de este proyecto ni analíticas.

**¿Puede leer conversaciones en las que no participo?**
No. Solo puede ver lo que tu propia sesión iniciada ya es capaz de mostrar.

**¿Por qué sigue estando el archivo v1?**
Porque 342 líneas se leen de una sentada y se verifican a ojo. Hay quien prefiere auditar un script pequeño antes que confiar en uno grande.

**¿Funciona en la versión móvil?**
No. La conversación se renderiza de otra forma y no está probado.

---

## 📕 Glosario

| Término | Significado |
|---|---|
| Hook | Un envoltorio sobre `fetch` o `XHR` que permite a la herramienta ver las peticiones de la página |
| PerformanceObserver | API del navegador que informa de los recursos cargados, usada para atrapar medios que los hooks no ven |
| URL blob | URL temporal en memoria, usada por Instagram para parte del material |
| Scroll virtual | Quitar de la página los elementos fuera de pantalla para ahorrar memoria, motivo por el que el escaneo recorre el hilo |
| Dirección | Si un mensaje lo enviaste tú o lo recibiste |

---

<div align="center">
<img src="../../assets/divider.svg" width="100%" height="3" alt="">
<br/>
<sub>Creado por <b><a href="https://github.com/Miabeyefendi">Miabeyefendi</a></b> · <a href="./README_ES.md">Volver al README</a></sub>
</div>
