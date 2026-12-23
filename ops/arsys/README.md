# Base12: herramientas de migración a Arsys

Estas herramientas preparan la instalación definitiva de Base12. Mantienen los dominios públicos actuales y Supabase donde está. No crean un entorno de ensayo ni otro proyecto de datos.

El instalador deja la aplicación **instalada e inactiva**. La activación, la configuración HTTPS y el cambio web de DNS son pasos separados del mismo encargo. Los scripts no cancelan Vercel, no cambian correo o servidores de nombres, no instalan paquetes y no modifican Docker, n8n, Snap, Tehalo ni EC Libros.

## Archivos

| Archivo | Función |
|---|---|
| `capture-env.py` | Captura oculta directamente en la consola del VPS; permite guardar parcialmente y reanudar. |
| `production-env-names.json` | Los 27 nombres observados en el inventario actual de Vercel. No contiene valores. |
| `required-env-names.json` | Nombres funcionales necesarios; separa los requisitos de los aliases históricos. |
| `validate-env.py` | Comprueba presencia, estructura y coincidencia con las huellas públicas del build. Nunca imprime valores. |
| `release_support.py` | Lectura de manifiestos, huellas de archivos y extracción de archivos limitada a su directorio. |
| `pack-release.py` | Empaqueta un build standalone ya terminado. No compila ni instala dependencias. |
| `install-release.sh` | Instala un release y la unidad systemd, sin iniciarla ni habilitarla. |
| `base12.service.in` | Unidad para `127.0.0.1:3000`, con Node dedicado y comprobación previa del entorno. |
| `nginx-base12.conf.in` | Plantilla para los tres hosts; requiere completar las rutas del certificado y revisar HTTPS. |

Los helpers Python deben permanecer juntos porque comparten `release_support.py`. No se deben subir archivos de configuración privada al repositorio público.

## 1. Capturar configuración privada

Ejecutar directamente en una consola interactiva del VPS como root. No pasar claves como argumentos, variables de una orden pegada, texto del chat o contenido de un commit.

```bash
python3 /RUTA/ops/arsys/capture-env.py \
  --names-file /RUTA/ops/arsys/production-env-names.json \
  --output /etc/base12/base12.env
```

Cada valor se introduce con el eco de la consola desactivado. **Enter deja pendiente una variable**; los valores ya guardados se conservan al reanudar. `--edit-existing` permite volver a preguntar los valores existentes; Enter también los conserva. El archivo y sus copias anteriores tienen permisos `0600`. La captura se niega a funcionar sin root o sin control seguro del terminal.

Si ya existe un JSON con los valores públicos realmente usados para construir la aplicación, `--public-env-file /RUTA/build-public.json` evita introducirlos a mano. `--manifest /opt/base12/current/release.json` añade comprobaciones sin impedir que se guarde el progreso parcial.

Guardar parte de la configuración no significa que la aplicación esté lista. La captura nunca inicia servicios y enumera únicamente los nombres pendientes. Los aliases `REDSYS_API_KEY`, `REDSYS_SIGNING_KEY` y `REDSYS_ENVIRONMENT` figuran en el inventario observado, pero no se exigen todos simultáneamente. No se han añadido `TELEGRAM_WEBHOOK_SECRET` ni aliases URBIUNI no observados al inventario de captura.

## 2. Contrato del build y del paquete

El build debe haberse completado con Next.js `16.5.3`, Node `24.24.0`, `output: "standalone"` y los valores públicos correctos. La información privada de servidor se suministra en ejecución; no se incorpora al proceso de compilación ni al paquete.

`build-public.json` es un objeto JSON con **solo los nombres `NEXT_PUBLIC_*` utilizados por el build y sus valores reales**. El manifiesto de release conserva huellas de esos valores, no los valores mismos. Las variables públicas adicionales que no participan en el build no bloquean la validación.

```bash
python3 /RUTA/ops/arsys/pack-release.py \
  --repo /RUTA/checkout-candidato \
  --node-binary /opt/base12/runtime/node-v24.24.0-linux-x64/bin/node \
  --public-env-file /RUTA/build-public.json \
  --required-env-names /RUTA/ops/arsys/required-env-names.json \
  --output /RUTA/base12-release.tar.gz
```

El paquete incluye standalone y `.next/static`. Excluye `public`, caché de build, `.env*`, directorios de credenciales y archivos de claves identificados por su nombre. Debe provenir de una compilación sin secretos: una exclusión por nombres no sustituye esa condición.

El paquete incorpora huellas por archivo, identificador de build, versiones, arquitectura, glibc, commit de código y árbol Git de `public`. Junto al archivo comprimido se genera su checksum. El empaquetador no sustituye outputs existentes.

La comprobación de glibc es conservadora: un candidato construido con glibc superior a la del VPS se rechaza. Por ejemplo, un build local con glibc 2.41 no se acepta para Ubuntu 24.04 con 2.39 sin reconstruirlo en un entorno compatible. No se presupone compatibilidad de los módulos nativos.

## 3. Instalar sin activar

La orden siguiente es para el operador de la migración. Los checksums son los del paquete revisado y del archivo oficial de Node ya verificado; el instalador no los descarga.

```bash
bash /RUTA/ops/arsys/install-release.sh \
  --archive /RUTA/base12-release.tar.gz \
  --sha256 CHECKSUM_REVISADO \
  --node-archive /RUTA/node-v24.24.0-linux-x64.tar.xz \
  --node-sha256 CHECKSUM_OFICIAL_VERIFICADO
```

Si el Node dedicado ya existe correctamente en `/opt/base12/runtime/node-v24.24.0-linux-x64`, los dos argumentos del archivo Node se omiten. No se cambia el Node instalado por Snap ni el usado por n8n.

El instalador comprueba sistema operativo, arquitectura, glibc, espacio, puerto 3000, estado de cualquier unidad `base12.service`, checksums y activos públicos. Acepta un checkout normal o un worktree. El commit de código candidato puede ser distinto del original del VPS: **el árbol Git de `public` debe coincidir exactamente**. Los activos se extraen del commit real comprobado, sin copiar archivos no versionados ni utilizar una carpeta pública modificada.

Rutas predeterminadas:

- Releases: `/opt/base12/releases/IDENTIFICADOR`.
- Release seleccionado: `/opt/base12/current`.
- Runtime: `/opt/base12/runtime/node-v24.24.0-linux-x64`.
- Herramientas de validación: `/opt/base12/ops`.
- Entorno privado: `/etc/base12/base12.env`, root y modo `0600`.
- Unidad inactiva: `/etc/systemd/system/base12.service`.
- Plantilla nginx sin activar: `/etc/base12/nginx-base12.conf.in`.

El original `/home/base12/base12academy-web` no se modifica. Los releases no se sobreescriben. Un `current` existente se conserva salvo que se indique `--select-current`; esa selección tampoco inicia el servicio. La instalación rechaza una aplicación ya activa o un puerto ocupado en vez de detener procesos.

Los cambios de directorio/base pueden parametrizarse. El directorio de releases debe permanecer fuera de `/home`, porque la unidad tiene `ProtectHome=true`, y separado del checkout original. La unidad solo permite escritura en `.next` para los caches y la regeneración de Next; código, dependencias y herramientas permanecen de solo lectura para el usuario de la aplicación.

## 4. Validación y activación operativa posterior

```bash
python3 /opt/base12/ops/validate-env.py \
  --manifest /opt/base12/current/release.json \
  --env-file /etc/base12/base12.env
```

La unidad repite la comprobación sobre el entorno que systemd entrega realmente al proceso. El backend se liga a `127.0.0.1:3000`, sin exposición directa por la IP. Que la validación pase **no autentica las claves externas ni comprueba alumnos, pagos, correos, Calendar o Telegram**. Esas comprobaciones operativas siguen pendientes hasta ejecutarlas expresamente en condiciones apropiadas.

La plantilla nginx conserva `Host` y `X-Forwarded-Host` para que Training funcione en `training.base12academy.es`; también cubre la web y `www`. No se copia a `sites-enabled`, no se recarga nginx y no se obtiene ningún certificado automáticamente. El certificado final debe cubrir los tres nombres. La plantilla no añade HSTS ni modifica otros sitios.

No se crean crons. Los programadores existentes de Vercel y Supabase deben revisarse dentro del plan de cambio para mantener un único ejecutor y evitar notificaciones antiguas. La instalación no los invoca ni cambia su estado.

## Reversibilidad y límites

Antes de activar o cambiar DNS deben conservarse los registros web anteriores y el release seleccionado. Volver a Vercel requiere restaurar esos registros web; estos scripts no cancelan el alojamiento anterior. Una reversión dentro de Arsys consiste en seleccionar un release conservado y reiniciar la unidad después de comprobar su configuración compatible. No se incluyen órdenes destructivas ni automatismos de borrado de releases.

Los scripts se han revisado localmente; no se han ejecutado contra el VPS por su autor delegado. Los tests locales comprueban sintaxis, serialización sin expansión de shell y ocultación de entrada de `getpass` en un TTY. El entrypoint de captura rechaza correctamente una ejecución sin root. La instalación completa, HTTPS y las pruebas funcionales de producción no están acreditadas por esas comprobaciones locales.
