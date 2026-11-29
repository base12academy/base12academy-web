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

## Continuación desde la cuenta con acceso a los tres servicios

El conector de Supabase permitió leer y aplicar las migraciones en `kishrzopzlmhgyxixefx`. GitHub permitió leer y actualizar la rama del PR #39. Chrome abrió el [despliegue de Vercel en estado Ready](https://vercel.com/base12academys-projects/base12academy-web/CuFCozdHcADDBttaG1ckGm4QX8qH) y las fichas recuperadas de [Conserjería](https://base12academy-20v52fss4-base12academys-projects.vercel.app/banco-opositores/convocatoria/boe-a-2026-14535) y [Laboratorio](https://base12academy-20v52fss4-base12academys-projects.vercel.app/banco-opositores/convocatoria/boe-a-2026-15345). Sus historiales mostraron las rectificaciones y los enlaces al BOE.

La migración de Jaén seguía pendiente. Supabase mostró tres rectificaciones registradas como fichas independientes y dos convocatorias originales ausentes. Se recuperaron los originales y se verificaron los tres vínculos de la tabla anterior. Los cinco documentos afectados tienen cero entradas en el registro de notificaciones.

### Cotejo histórico

El recuento del 27 de noviembre era de **1.570 fichas y 1.588 publicaciones**. Consultar ambas tablas por fecha de creación hasta las 17:40:08, hora peninsular, reproduce el recuento. El índice local por fecha de publicación del 25 de agosto al 24 de octubre comprende 1.656 referencias BOE distintas, todas presentes en su fuente en Supabase. Son dos cortes diferentes.

Tras el cotejo, 1.422 fichas del recuento original siguen activas. Todas tienen referencia canónica, organismo y resumen. Los 1.588 documentos conservan una ficha vinculada. La comprobación por fuente y referencia no encontró claves duplicadas. Quedan 614 fichas activas sin número de plazas consignado. Se completaron las diez cuyo sumario indica literalmente una plaza.

| Aviso | Convocatoria matriz |
| --- | --- |
| BOE-A-2026-19071 | BOE-A-2026-10452 |
| BOE-A-2026-19132 | BOE-A-2026-16382 |
| BOE-A-2026-19134 | BOE-A-2025-27053 |
| BOE-A-2026-19135 | BOE-A-2025-27056 |
| BOE-A-2026-21381 | BOE-A-2026-16617 |
| BOE-A-2026-21973 | BOE-A-2026-21700 |

Se recuperaron tres originales ausentes y la lista provisional BOE-A-2026-16387. Las publicaciones incorporadas o reenlazadas en este lote tienen cero entradas en el registro de notificaciones.

### Permisos y alertas

Se verificaron los privilegios efectivos de `anon`, `authenticated` y `service_role`. Los permisos de cliente incluían `TRUNCATE`, que no se rige por RLS. La migración retiró los permisos de escritura y de mantenimiento del catálogo a los roles de cliente y el acceso directo a suscriptores, alertas y notificaciones. La lectura pública de convocatorias y publicaciones y los permisos del servidor se conservan.

Se ejecutaron los handlers de alta, consulta y gestión de alertas con identidades, base de datos y correo simulados. Se comprobaron el consentimiento, el correo verificado, la generación y comprobación del token, la pausa, la reactivación y el aislamiento entre suscriptores. No hubo tráfico al proveedor ni destinatarios reales. Queda pendiente comprobar un envío con un canal de pruebas aislado.

### Prueba desde el capturador territorial

La prueba autenticada 26114 consultó las rutas oficiales desde la misma función de Supabase que ejecuta la captura. Solo leyó las respuestas. Tras la prueba se restauró el código del capturador y Salamanca devolvió cinco anuncios verificados de la edición del 27 de noviembre en la solicitud 26116.

| Fuente | Resultado desde la función | Pendiente |
| --- | --- | --- |
| Ciudad Real | El PDF de referencia devolvió HTTP 200 y cabecera PDF. El índice fechado falló con `invalid peer certificate: UnknownIssuer`. | Un índice oficial accesible con cadena TLS válida, extracción de referencias y doble ejecución. |
| Cuenca | El PDF firmado devolvió HTTP 403 con HTML de verificación. | Acceso automatizado oficial al índice y documentos. |
| Valladolid | El sumario PDF agotó el tiempo de espera. | Lectura del sumario desde el capturador. |
| Bizkaia | La página oficial que anuncia el RSS devolvió HTML de verificación. | RSS o sumario oficial legible desde el capturador. |
| Burgos | La consulta de una edición archivada agotó el tiempo de espera. | Índice reciente accesible por HTTPS. |
| Jaén | La descarga alternativa desde la hemeroteca agotó el tiempo de espera. | Lectura del sumario y PDF de una edición reciente desde el capturador. |
| Málaga | El sumario devolvió HTTP 403 con HTML de verificación. | Canal oficial para captura automatizada. |

Cobertura confirmada de 19 de 19 fuentes autonómicas y 36 de 43 provinciales, además del BOE. La última ejecución del BOE consultada detectó 28 publicaciones y encoló cero alertas. No se ha promovido el despliegue a producción. El cotejo de fusión local contra la base `03313d2` no detectó conflictos y el resultado solo afecta al Banco de Opositores.

## Prueba de correo y nuevas rutas oficiales

La [compilación aislada de Vercel](https://vercel.com/base12academys-projects/base12academy-web/CsKeggjyvhhRQQmeeMgk637eBwyd) utilizó el remitente y la clave de envío configurados en Preview. El único destinatario fue [`delivered@resend.dev`, el simulador oficial del proveedor](https://resend.com/changelog/sending-test-emails). Resend aceptó el mensaje sintético y devolvió el identificador `01a226ce-823f-7edf-9f14-bf4ee668ecd6`. La consulta posterior del estado devolvió HTTP 401 con la misma clave. El panel de Resend requiere iniciar sesión para comprobar el evento final.

El mensaje no contenía datos de usuarios ni de convocatorias. La prueba no creó suscriptores ni alertas. Se retiró el código de prueba de la rama temporal.

- **Ciudad Real.** La dirección `bop.sede.dipucr.es`, citada en el decreto de creación, no resolvió desde Supabase. La sede provincial y su buscador de documentación devolvieron HTTP 200. Sus enlaces al boletín apuntan al índice que ya falla en la comprobación del certificado o a la dirección antigua. El buscador devuelve documentación administrativa, sin un índice de ediciones.
- **Jaén.** El capturador agotó el tiempo de espera tanto desde París como desde Zúrich. Las cabeceras de respuesta confirmaron ambas regiones. La misma función, ejecutada desde París, verificó cinco anuncios de Salamanca como control.

La cobertura automatizada sigue en 55 de 62 fuentes territoriales, además del BOE. Los siete boletines pendientes siguen inactivos y este tramo no se publicó en producción.
