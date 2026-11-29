# Verificación del Banco de Opositores · 29 de noviembre de 2026

El PR [#39](https://github.com/base12academy/base12academy-web/pull/39) continúa en borrador desde `banco-opositores-orientacion-fase1`. Supabase respondió `You do not have permission to perform this action` al consultar el proyecto, las migraciones y las funciones. El panel web devolvió la sesión a la lista de organizaciones. Queda pendiente el contraste con la base real y la prueba de las tareas programadas. Producción sigue con su despliegue anterior.

## Vista previa

- [Compilación inicial](https://vercel.com/base12academys-projects/base12academy-web/D8L35rN4ZpYvXynAGycxxfEWDZEQ). Seleccionar diciembre de 2026 y pasar por Todos, Andalucía, Madrid y España conservó el mes. El examen del 17 de diciembre a las 12:00 en el Pabellón Moisés Ruiz solo apareció en Todos y Andalucía. [PDF oficial](https://app.dipalme.org/bop/services/manager/edicto/2026/3351/anuncio.pdf).
- El comparador permitió añadir tres convocatorias y bloqueó una cuarta hasta retirar una. La página de gestión de alertas sin enlace privado pidió el enlace de gestión. La prueba no creó alertas ni envió correos o mensajes.
- La ficha de Almería mostró la fecha, la hora, el lugar y el enlace a la publicación oficial en su nueva sección de exámenes. Fernando devolvió coincidencias de Lucena al limitar la búsqueda a Andalucía.
- En la [vista previa de las correcciones](https://vercel.com/base12academys-projects/base12academy-web/FvZcBiX311SaJvyyDZU5TR46cTvg), «Administrativo» con «Andalucia» devolvió cinco coincidencias de Andalucía. Los filtros Publicada, Listas publicadas y Examen convocado mostraron registros del estado seleccionado. Se repitió la prueba del cambio a Madrid y diciembre se mantuvo sin el examen de Almería.
- Pasaron las 28 pruebas existentes de lectura de boletines y datos del BOE.

## Fuentes provinciales pendientes

| Fuente | Resultado observado | Comprobación pendiente |
| --- | --- | --- |
| [Bizkaia](https://www.bizkaia.eus/es/-/bob-canal-noticias-rss) | La Diputación anuncia un RSS. El enlace anunciado usa HTTP y la consulta HTTPS no devolvió contenido verificable. El portal ofrece PDF individuales de la edición 226 del 24 de noviembre. | Verificar el RSS por HTTPS o el sumario oficial, y cotejar sus referencias con los PDF. |
| [Burgos](https://bopbur.diputaciondeburgos.es/search) | La ruta oficial de búsqueda agotó el tiempo de consulta y el navegador informó de incompatibilidad TLS. Hay páginas oficiales de ediciones archivadas. | Localizar una ruta HTTPS para una edición reciente y cotejar sus documentos. |
| [Ciudad Real](https://bop.dipucr.es/bop/2026/11/27) | Sumario oficial n.º 230 del 27 de noviembre. El anuncio 3838 enlaza al [documento del boletín](https://se1.dipucr.es:4443/SIGEM_BuscadorDocsWeb/getDocument.do?entidad=005&doc=7914840). | Verificar que el lector descarga y valida los documentos del servidor oficial en el puerto 4443. |
| [Cuenca](https://www.dipucuenca.es/boletin1) | La ruta antigua devolvió «No encontrado». El archivo actual mostró la edición n.º 136 del 27 de noviembre y su [PDF firmado](https://www.dipucuenca.es/documents/34525/6c7db840-434b-e646-3e01-64a7bafce605?t=1795766779647). | Cotejar el detalle de los anuncios con el PDF firmado y probar la extracción. |
| [Jaén](https://bop.dipujaen.es/bop/27-11-2026) | El navegador mostró la edición n.º 231 del 27 de noviembre, con sumario y edictos oficiales. En el trabajo anterior, dos rutas agotaron el tiempo de conexión desde Supabase. | Verificar acceso de la función territorial al sumario y a los documentos firmados. |
| [Málaga](https://www.bopmalaga.es/sumario.php?fecha=27-11-2026) | La consulta del sumario devolvió una pantalla de verificación antibots y la portada devolvió 403. | Identificar un acceso oficial apto para lectura automatizada. |
| [Valladolid](https://bop.sede.diputaciondevalladolid.es/ultimobop) | La sede mostró la edición 2026/228 del 27 de noviembre, con [sumario firmado](https://bop.sede.diputaciondevalladolid.es/boletines/2026/noviembre/27/BOPVA-S-2026-228.pdf). El RSS oficial de último boletín devolvió un canal sin elementos. | Validar la captura por la página del último boletín y cotejar los PDF de sus anuncios. |

En las siete fuentes falta repetir la captura desde el entorno programado y comparar las claves `(source_id, external_id)` entre ambas ejecuciones. El acceso desde un navegador queda documentado como evidencia de origen.

## Histórico y comprobaciones de Supabase

La ficha pública de BOE-A-2026-17781 mostraba el extracto del BOE y el examen, pero faltaban dos entradas en su historial. La migración adjunta enlaza, por su referencia oficial, las [bases específicas de Administrativo/a del turno libre](https://app.dipalme.org/bop/services/manager/edicto/2026/1931/anuncio.pdf) y la [lista provisional](https://app.dipalme.org/bop/services/manager/edicto/2026/2592/anuncio.pdf). Ambas corresponden al perfil de cuatro plazas dentro del anuncio conjunto. La migración se ha preparado en la rama y está pendiente de aplicar y comprobar en Supabase. Si ya existe alguna de esas referencias vinculada a otra ficha, la migración falla y conserva el vínculo existente para revisión.

La cifra de 1.570 publicaciones queda pendiente de cotejar en la base. El conteo debe distinguir documentos oficiales de fichas, comparar cada referencia dentro de su fuente y conservar los avisos sin relación demostrada. Quedan pendientes los permisos efectivos de la base, la entrega de alertas con destinatarios de prueba y las ejecuciones recientes del BOE y del capturador territorial.

## Comprobación posterior desde el proyecto Base 12 Academy

El editor SQL del proyecto confirmó 19 fuentes autonómicas activas, 36 provinciales activas, siete provinciales inactivas y el BOE activo. Se ejecutó el SQL de la migración de Almería y se verificaron los edictos 1931-2026 y 2592-2026 en BOE-A-2026-17781. El registro de notificaciones devolvió cero para cada una de las cuatro publicaciones de la ficha.

Las peticiones HTTPS 26031–26037 enviadas por pg_net devolvieron HTML de verificación en lugar de RSS para Bizkaia, tiempo de espera de 20 segundos para Burgos, Jaén y Valladolid, error de conexión SSL para Ciudad Real y HTTP 403 para Cuenca y Málaga. Las siete fuentes siguen inactivas. Estas pruebas corresponden a pg_net y a las rutas consultadas.

## Ingestión y alcance del histórico

La ejecución programada del BOE del 28 de noviembre a las 17:20 UTC terminó con éxito, detectó 28 publicaciones y encoló cero avisos. La base contiene 2.857 publicaciones estatales, 126 autonómicas y 9 provinciales. De las estatales, 202 están asociadas a fichas activas sin identificador canónico: 127 convocatorias, 44 modificaciones, 28 listas y 3 cambios de plazo. Este recuento no identifica por sí solo el lote histórico de 1.570.

En pg_net, el RSS alternativo de Valladolid agotó 25 segundos, el PDF de Cuenca devolvió 403 y el PDF de Bizkaia devolvió HTML. El servidor documental de Ciudad Real en el puerto 4443 respondió HTTP 200 y cabecera PDF para el anuncio 3838, pero pg_net mostró solo 79 caracteres al leer el binario como texto. Falta recuperar y validar el documento con transporte binario, además de automatizar la lectura del índice. Ninguna de estas pruebas creó publicaciones ni alertas.

## Repetición de las conexiones y descarga binaria

Las solicitudes 26094–26100 desde Supabase reprodujeron los errores de las siete rutas. Con el cliente HTTP privado y un plazo de 25 segundos, el documento 7914840 del anuncio 3838 de Ciudad Real devolvió HTTP 200, 685793 bytes, cabecera PDF y marcador de fin. Dos descargas devolvieron la misma huella SHA-256 `31c11358025e5f5c90c732f4de0ae5dfff4bd7903e8f5bb180f678d36fa77f17`. El acceso al sumario fechado del 27 de noviembre con ese cliente falló en OpenSSL. Sigue pendiente descubrir automáticamente los anuncios de cada nueva edición y probar su inserción idempotente.

Supabase confirmó RLS habilitada en las tablas de convocatorias, publicaciones, suscriptores, alertas, notificaciones y bandeja territorial. Las cuatro últimas carecían de políticas de acceso por filas. Las dos primeras tenían sus políticas de lectura pública. Esta consulta revisó el catálogo de políticas, sin acceder a datos de suscriptores.

## Universidad de Jaén · correcciones publicadas el 28 de noviembre

La universidad publicó tres correcciones en el mismo boletín. Se cotejaron el órgano, la fecha de la resolución original, la categoría y el turno en ambos documentos de cada par. La comprobación del vínculo existente en la base queda pendiente.

| Especialidad | Corrección | Convocatoria |
| --- | --- | --- |
| Prevención de Riesgos Laborales, Medioambiente y Sostenibilidad | [BOE-A-2026-25062](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25062) | [BOE-A-2026-20204](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-20204) |
| Conserjería | [BOE-A-2026-25063](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25063) | [BOE-A-2026-14535](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-14535) |
| Laboratorio | [BOE-A-2026-25064](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25064) | [BOE-A-2026-15345](https://www.boe.es/buscar/doc.php?id=BOE-A-2026-15345) |
