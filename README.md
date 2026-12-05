# Plataforma Web (PWA) para Grupos de Guías y Scouts ⚜️

> **Guía paso a paso para personas sin conocimientos de informática.**  
> Esta guía te enseñará cómo tener tu propia aplicación web para tu Grupo Guía y Scout en internet, con tu propio dominio, correos institucionales gratuitos y sin necesidad de saber programar.

[Basada en la PWA del Grupo Guías y Scouts Nua Mana](https://nuamana.cl)

[![Manual de Uso](https://img.shields.io/badge/📘_Manual_de_Uso-MANUAL__DE__USO.md-1d4ed8?style=for-the-badge)](MANUAL_DE_USO.md)

> [!TIP]
> **📘 Manual de Uso Completo ([MANUAL_DE_USO.md](MANUAL_DE_USO.md))**  
> Guía paso a paso con capturas de pantalla para cada módulo de `/panel` y `/administracion` (configuración inicial `/setup`, fichas médicas, autorizaciones, actas, tesorería, ciclo de programa, blog educativo, bitácoras, progresión, especialidades, inventario y campamentos).

---

## 🧭 ¿Qué es esta aplicación y para qué le sirve a mi Grupo?

Esta aplicación es una **PWA (Progressive Web App)**: una página web moderna que los dirigentes, guiadoras y apoderados pueden instalar en sus celulares como si fuera una aplicación de Android o iPhone, pero sin pagar nada ni pasar por tiendas de aplicaciones. Además, almacena información en la memoria interna del teléfono para que durante campamentos y excursiones sin señal puedas seguir consultando fichas médicas y teléfonos de emergencia al instante.

### ¿Qué puede hacer tu grupo con ella?
- 📋 **Fichas Personales Digitales:** Información de apoderados, guiadoras, dirigentes, niños, niñas y jóvenes al alcance de la mano.
- 🩺 **Fichas Médicas en el Bolsillo:** El apoderado llena la ficha médica una sola vez. En campamentos y salidas, el equipo dirigente tiene los grupos sanguíneos, alergias, enfermedades y contactos de emergencia sin carpetas de papel.
- ✍️ **Autorizaciones de Salida Oficiales (PDF):** Generación automática de autorizaciones en formato PDF con firma digital, lista de participantes y constancia oficial para Carabineros y el Distrito Scout.
- 📖 **Sistema de Actas:** Registro ordenado de reuniones de unidades, consejos de grupo y asambleas de apoderados, con confirmación de lectura y seguimiento de acuerdos.
- 💰 **Tesorería y Libro de Caja:** Cobro de cuotas, seguimiento de pagos por campamento, subida de comprobantes de transferencia por los apoderados y rendición de cuentas según los estándares de la Asociación de Guías y Scouts de Chile (AGSCh).
- ⚜️ **Seguimiento de la Progresión:** Cobertura de las 6 ramas (Bandada, Manada, Compañía, Tropa, Avanzada y Clan) en las 6 áreas de desarrollo, con hitos, ceremonias y registro de especialidades.
- 🏕️ **Menús y Logística de Campamentos:** Cálculo automático de kilos de ingredientes para compras según el número de asistentes, cotización de buses y cronograma de cocina.
- 🧙‍♂️ **Asistente de Configuración Inicial (`/setup`):** Configura la identidad de tu grupo, ramas activas y crea la cuenta del Responsable de Grupo en 4 pasos visuales en tu navegador, sin escribir comandos de base de datos.

### 🏛️ Arquitectura del Sistema

```mermaid
flowchart TD
    DNS["Cloudflare DNS (migrupoguiascout.cl / api.migrupoguiascout.cl)"] --> Traefik["Traefik Proxy (Dokploy VPS)"]
    Traefik -->|migrupoguiascout.cl| NextApp["Contenedor Next.js PWA (Puerto 3000)"]
    Traefik -->|api.migrupoguiascout.cl| SupaDB[("Supabase / PostgreSQL + Storage (Puerto 8000)")]
    NextApp -->|RLS + Auth| SupaDB
```

---

## 💰 Comparativa de Costos: ¿VPS o Nube Gratuita?

| Característica | 🚀 Servidor VPS Propio (Recomendado) | ☁️ Nube Gratuita (Vercel + Supabase Free) |
| :--- | :--- | :--- |
| **Costo Mensual** | **~$4 a $6 USD / mes** (~$4.500 CLP) | **$0 / mes** |
| **Límite de Fotos / Archivos** | **Sin límites** (limitado solo por el disco del VPS, ej: 40-100 GB) | Máximo 1 GB (se llena rápido con fotos de campamentos) |
| **Tiempo de Inactividad** | Servidor siempre encendido (24/7) | Supabase pausa la base de datos tras 7 días de inactividad |
| **Correos Institucionales** | **Gratis** vía Cloudflare Email Routing + Resend | Requiere configuración externa |
| **Dominio Propio** | Compatible con `.cl` o cualquier dominio | Compatible |

> [!TIP]
> **Nuestra Recomendación:** Si tu grupo tiene más de 30 miembros o realiza campamentos con frecuencia, **un servidor VPS propio con Dokploy** es la opción más sólida, soberana y económica a largo plazo. Si solo quieres probar la plataforma antes de invertir, puedes comenzar con la opción de la nube gratuita.

---

## 🗺️ Índice de Contenidos

- 📘 **[Manual de Uso de la Plataforma (Guía de cada pestaña)](MANUAL_DE_USO.md)**
1. [🚀 Opción Recomendada: Despliegue en VPS con Dokploy, Cloudflare y Resend](#-opción-recomendada-despliegue-en-vps-con-dokploy-cloudflare-y-resend)
   - [Paso 1: Contratar tu VPS y Dominio](#paso-1-contratar-tu-vps-y-dominio)
   - [Paso 2: Configurar Cloudflare (DNS, CDN y Correos Entrantes Gratis)](#paso-2-configurar-cloudflare-dns-cdn-y-correos-entrantes-gratis)
   - [Paso 3: Configurar Resend (Correos Salientes Transaccionales)](#paso-3-configurar-resend-correos-salientes-transaccionales)
   - [Paso 4: Instalar Dokploy en tu VPS (1 solo comando)](#paso-4-instalar-dokploy-en-tu-vps-1-solo-comando)
   - [Paso 5: Desplegar Supabase con 1 clic en Dokploy](#paso-5-desplegar-supabase-con-1-clic-en-dokploy)
   - [Paso 6: Desplegar la Aplicación Web (Next.js PWA)](#paso-6-desplegar-la-aplicación-web-nextjs-pwa)
   - [Paso 7: Completar el Asistente de Configuración Inicial (`/setup`)](#paso-7-completar-el-asistente-de-configuración-inicial-setup)
2. [☁️ Opción Alternativa: Despliegue Gratuito en la Nube (GitHub + Supabase Cloud + Vercel)](#️-opción-alternativa-despliegue-gratuito-en-la-nube)
3. [📱 Cómo instalar la PWA en celulares Android y iPhone](#-cómo-instalar-la-pwa-en-celulares-android-y-iphone)
4. [⚜️ Consejos para los Responsables de Grupo](#️-consejos-para-los-responsables-de-grupo)
5. [🧪 Pruebas Locales en tu Computadora (Desarrollo)](#-pruebas-locales-en-tu-computadora-desarrollo)
6. [🔄 Actualizaciones y Ciclo de Vida: ¿Cómo mantener tu plataforma al día?](#-actualizaciones-y-ciclo-de-vida-cómo-mantener-tu-plataforma-al-día)

---

# 🚀 Opción Recomendada: Despliegue en VPS con Dokploy, Cloudflare y Resend

Esta ruta te da control total de los datos de tu grupo scout, almacenamiento amplio para fotografías y correos electrónicos con el nombre de tu grupo.

---

### Paso 1: Contratar tu VPS y Dominio

1. **Tu Dominio Web:**
   - En Chile, puedes registrar tu dominio en [nic.cl](https://www.nic.cl) (por ejemplo: `migrupoguiascout.cl` por ~$9.950 CLP al año).
   - A nivel internacional, puedes usar Namecheap, Cloudflare Registrar o Porkbun (ej: `.org` o `.com`).
2. **Tu Servidor VPS:**
   Contrata un servidor virtual con **Ubuntu 22.04 LTS o 24.04 LTS**. Opciones recomendadas:
   - **[Hetzner Cloud](https://www.hetzner.com/cloud):** Plan *CX22* (~€4/mes, 2 vCPU, 4 GB RAM, 40 GB NVMe en Alemania/Finlandia). Excelente rendimiento y estabilidad.
   - **[Contabo](https://contabo.com):** Plan *Cloud VPS 1* (~$5.5 USD/mes, 4 vCPU, 6 GB RAM, 100 GB NVMe).
   - **DigitalOcean / Linode:** Droplet de 4 GB RAM (~$20 USD/mes).
3. Una vez contratado el servidor, la empresa te entregará la **Dirección IP pública** de tu VPS (ej: `198.51.100.25`) y la contraseña de acceso `root`.

---

### Paso 2: Configurar Cloudflare (DNS, CDN y Correos Entrantes Gratis)

Cloudflare protegerá tu servidor contra ataques, acelerará la carga de la página mediante caché perimetral y te dará **correos institucionales gratuitos**.

1. **Crear cuenta en Cloudflare:**
   - Entra a [cloudflare.com](https://www.cloudflare.com) y regístrate gratis.
   - Haz clic en **Add a domain** y escribe tu dominio (ej: `migrupoguiascout.cl`).
   - Elige el plan **Free** ($0).
2. **Cambiar los Nameservers en tu registrador (NIC Chile):**
   - Cloudflare te mostrará 2 servidores de nombres (ej: `bob.ns.cloudflare.com` y `elsa.ns.cloudflare.com`).
   - Ve a [nic.cl](https://www.nic.cl), edita tu dominio y en la sección *Servidores de Nombre (DNS)* reemplaza los existentes por los dos que te dio Cloudflare.
3. **Crear los registros DNS en Cloudflare:**
   En la pestaña **DNS** de Cloudflare, agrega dos registros tipo `A` apuntando a la IP de tu VPS con la **nube naranja activada (Proxied)**:
   - Tipo: `A` | Nombre: `@` | Contenido: `TU_IP_DEL_VPS` | Proxy: **Activado** (para tu web: `migrupoguiascout.cl`)
   - Tipo: `A` | Nombre: `api` | Contenido: `TU_IP_DEL_VPS` | Proxy: **Activado** (para tu backend: `api.migrupoguiascout.cl`)
4. **Configurar SSL en Cloudflare:**
   - Ve a la pestaña **SSL/TLS**.
   - Selecciona el modo de cifrado: **Full (strict)**.
5. **Configurar Cloudflare Email Routing (Correos Entrantes Gratis):**
   - Ve a la pestaña **Email Routing** en Cloudflare y presiona **Get Started**.
   - Cloudflare añadirá automáticamente los registros MX necesarios a tu DNS.
   - En la sección **Routing Rules**, crea las casillas que tu grupo necesite y vincúlalas a correos personales reales:
     - `contacto@migrupoguiascout.cl` ➔ `responsabledegrupo@gmail.com`
     - `tesoreria@migrupoguiascout.cl` ➔ `tesoreriascout@gmail.com`
   - ¡Listo! Ahora cualquier persona puede escribir a los correos oficiales de tu grupo y los mensajes llegarán directamente al Gmail o Outlook de los dirigentes.

---

### Paso 3: Configurar Resend (Correos Salientes Transaccionales)

Para que tu plataforma envíe automáticamente correos de bienvenida con los datos de acceso, recuperación de contraseña y avisos de campamento a apoderados y autoridades:

1. Entra a [resend.com](https://resend.com) y crea una cuenta gratuita (incluye 3.000 correos gratis al mes).
2. Ve a **Domains** ➔ **Add Domain** y escribe tu dominio (ej: `migrupoguiascout.cl`).
3. Resend te mostrará 3 registros DNS (MX, TXT SPF y TXT DKIM `resend._domainkey`).
4. Ve a tu panel de **DNS en Cloudflare** y añade esos 3 registros exactamente como indica Resend. En menos de 5 minutos, Resend mostrará tu dominio como **Verified**.
5. Ve a **API Keys** en Resend, haz clic en **Create API Key**, nómbrala *"Dokploy Scout"* y copia la clave generada (comienza con `re_...`). Guárdala en un bloc de notas.

---

### Paso 4: Instalar Dokploy en tu VPS (1 solo comando)

Dokploy es un panel de control web moderno para servidores que instala y gestiona Docker, certificados SSL y bases de datos con interfaz gráfica.

1. Abre tu terminal (en Windows puedes usar PowerShell o PuTTY; en Mac/Linux la Terminal):
   ```bash
   ssh root@TU_IP_DEL_VPS
   ```
2. Ejecuta el comando oficial de instalación de Dokploy:
   ```bash
   curl -sSL https://dokploy.com/install.sh | sh
   ```
3. El instalador configurará Docker, Traefik y Dokploy automáticamente (toma unos 2 minutos).
4. Cuando termine, abre tu navegador y entra a:
   ```
   http://TU_IP_DEL_VPS:3000
   ```
5. La primera pantalla te pedirá crear tu **cuenta de Administrador de Dokploy** (email y contraseña maestra).

---

### Paso 5: Desplegar Supabase con 1 clic en Dokploy

1. En el panel de Dokploy, haz clic en **Projects** ➔ **Create Project** (nómbralo con el nombre de tu grupo `MiGrupoGuiaScout`).
2. Entra al proyecto y haz clic en **Create Service** ➔ **Templates**.
3. Busca **Supabase** y presiona **Create**.
4. En la pestaña **Environment**:
   - Define contraseñas seguras para `POSTGRES_PASSWORD` y `JWT_SECRET` (puedes usar un generador de contraseñas de 32 caracteres).
   - Genera tu `ANON_KEY` y `SERVICE_ROLE_KEY` o utiliza las provistas por el template.
   - En `API_EXTERNAL_URL`, coloca tu subdominio de API (ej: `https://api.migrupoguiascout.cl`).
5. En la pestaña **Domains**:
   - Agrega tu subdominio: `api.migrupoguiascout.cl`.
   - Selecciona el contenedor de la API Gateway (`kong`) en el puerto `8000`.
   - Activa el certificado SSL con **Let's Encrypt**.

> [!IMPORTANT]
> **Verificación en Cloudflare antes de presionar Deploy:**
> Para que Dokploy pueda emitir el certificado SSL gratuito y conectar tu aplicación, el subdominio `api` debe estar creado en tu panel de **Cloudflare (Paso 2, punto 3)** como un registro tipo `A` con nombre `api` apuntando a la IP de tu VPS. Si no lo creaste antes, agrégalo en Cloudflare ahora.

6. Presiona **Deploy**.
7. **Cargar el Esquema de Base de Datos:**
   - Abre Supabase Studio desde Dokploy (o a través del puerto configurado).
   - Ve a la pestaña **SQL Editor**.
   - Abre el archivo [`supabase/schema.sql`](supabase/schema.sql) de este repositorio, cópialo, pégalo en el editor y presiona **Run**.
   - ¡Listo! Todas las tablas, roles scouts, áreas de progresión y catálogos quedarán creados en 5 segundos.

---

### Paso 6: Desplegar la Aplicación Web (Next.js PWA)

1. En el mismo proyecto de Dokploy, haz clic en **Create Service** ➔ **Application**.
2. Nómbrala `Web-PWA`.
3. En la pestaña **Source**, selecciona **Git** o **GitHub** y conecta directamente la URL del repositorio oficial (`https://github.com/nuamana/grupos-guias-scouts`) apuntando a la rama `main`. (Conectar directamente al repo oficial te permite recibir actualizaciones y mejoras con 1 solo clic en Dokploy, ver sección de actualizaciones).
4. En la pestaña **Build**, Dokploy detectará automáticamente el archivo [`frontend/Dockerfile`](frontend/Dockerfile) optimizado para Next.js Standalone.
5. En la pestaña **Environment**, agrega las siguientes variables:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://api.migrupoguiascout.cl
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
   SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_de_supabase
   NEXT_PUBLIC_SITE_URL=https://migrupoguiascout.cl
   RESEND_API_KEY=re_tu_clave_de_resend
   RESEND_FROM_EMAIL=Mi Grupo Guia Scout <contacto@migrupoguiascout.cl>
   ```
   *(La **Clave de Registro para Miembros** ya no requiere variable de entorno: se configura visualmente en el Paso 4 de `/setup` y puede editarse en cualquier momento desde `/administracion` → **Global**).*
6. En la pestaña **Domains**:
   - Agrega tu dominio principal: `migrupoguiascout.cl` (y opcionalmente `www.migrupoguiascout.cl`).
   - Apunta al puerto `3000`.
   - Activa el certificado SSL con **Let's Encrypt**.
   *(Asegúrate de que este dominio coincida con el registro `A` con nombre `@` que configuraste en Cloudflare en el Paso 2).*
7. Presiona **Deploy**. Dokploy compilará la aplicación y la publicará en internet.

---

### Paso 7: Completar el Asistente de Configuración Inicial (`/setup`)

Una vez desplegada la web, **no necesitas ejecutar comandos de base de datos**:

1. Abre tu navegador y visita:
   ```
   https://migrupoguiascout.cl/setup
   ```
   *(Si entras a `/login`, la web detectará automáticamente que el sitio no tiene administrador configurado y te mostrará el botón hacia el asistente).*

2. **Completa los 4 pasos del Asistente:**
   - **Paso 1: Identidad Institucional:** Escribe el nombre completo de tu grupo, nombre corto, lema, zona y distrito scout.
   - **Paso 2: Unidades y Ramas:** Marca qué ramas tiene tu grupo (Bandada, Manada, Compañía, Tropa, Avanzada, Clan) y personaliza el nombre de cada una (ej: *Manada Seeonee*).
   - **Paso 3: Cuenta del Responsable de Grupo:** Ingresa tu nombre, tu R.U.T. personal, tu correo electrónico y tu contraseña. Esta cuenta se convertirá automáticamente en el **Administrador Maestro** del sistema.
   - **Paso 4: Clave de Registro:** Define la clave secreta que compartirás con tus dirigentes y apoderados para que puedan registrarse en la aplicación (ej: `scout2026`).

3. Haz clic en **¡Completar y Comenzar! ⚜️**.

El sistema guardará toda la configuración en la base de datos, creará tu usuario administrador y te redirigirá a la pantalla de ingreso. Además, **el asistente `/setup` quedará bloqueado permanentemente** para que nadie más pueda reiniciar el sistema.

¡Felicidades! Tu grupo guía y scout ya tiene su plataforma digital activa, rápida y soberana.

---

# ☁️ Opción Alternativa: Despliegue Gratuito en la Nube

Si no cuentas con una VPS y prefieres desplegar con costo $0 utilizando planes gratuitos en la nube:

1. **Crear cuenta en GitHub:** Sube este repositorio a tu cuenta privada de [github.com](https://github.com).
2. **Crear proyecto en Supabase Cloud:**
   - Regístrate gratis en [supabase.com](https://supabase.com).
   - Crea un proyecto nuevo (anota la contraseña de la base de datos).
   - Ve a **SQL Editor**, copia el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo.
3. **Crear los Buckets de Storage en Supabase:**
   En la sección **Storage**, crea los 4 buckets requeridos: `autorizaciones`, `firmas`, `fichas_medicas` y `comprobantes` (configúralos como privados o con las políticas RLS provistas).
4. **Desplegar en Vercel:**
   - Entra a [vercel.com](https://vercel.com) con tu cuenta de GitHub.
   - Importa tu repositorio y selecciona el directorio raíz como `frontend`.
   - Agrega las variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, etc.).
   - Haz clic en **Deploy**.
5. Abre la URL generada por Vercel, entra a `/setup` y completa el asistente de configuración inicial.

---

## 📱 ¿Cómo instalar la PWA en celulares Android y iPhone?

La aplicación es una PWA instalable, por lo que apoderados y dirigentes no tienen que pagar ni buscar en tiendas comerciales:

- **En Android (Google Chrome):**
  1. Abre la web de tu grupo en Chrome.
  2. Aparecerá un aviso en la parte inferior que dice *"Agregar a la pantalla principal"* (o toca los 3 puntos arriba a la derecha y presiona **Instalar aplicación**).
  3. Quedará un ícono en la pantalla de inicio junto a tus demás aplicaciones.
- **En iPhone (Safari):**
  1. Abre la web en Safari.
  2. Toca el botón **Compartir** (el ícono cuadrado con una flecha hacia arriba en la barra inferior).
  3. Desplaza hacia abajo y selecciona **Agregar al inicio** (Add to Home Screen).
  4. Presiona **Agregar**.

---

## ⚜️ Consejos para los Responsables de Grupo

1. **Comparte la Clave de Registro con prudencia:** Entrega la clave secreta definida en el asistente solo en reuniones de apoderados o por los canales oficiales del grupo para evitar registros no autorizados.
2. **Validación de Dirigentes y Guiadoras:** Cuando un dirigente se registre en `/registro`, su cuenta quedará inicialmente en estado *"Pendiente"*. Entra a `/panel` (pestaña **UNIDAD** o **GRUPO**) con tu cuenta de Responsable / Administrador y cámbiale el estado a *"Activo"* para habilitarle el acceso a las fichas y actas.
3. **Fichas Médicas Siempre Vigentes:** Pide a los apoderados que actualicen su ficha médica al inicio de cada ronda anual o antes de los campamentos de verano e invierno.

---

## 🧪 Pruebas Locales en tu Computadora (Desarrollo)

Si deseas probar la plataforma en tu equipo antes de contratar un VPS:

1. Instala las dependencias e inicia el servidor de desarrollo:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Configura tus variables locales en `frontend/.env.local` apuntando a tu instancia local de Supabase (`supabase start`) o a un proyecto de prueba en Supabase Cloud.
3. Abre `http://localhost:3000/setup` en tu navegador para completar el asistente inicial.

---

## 🔄 Actualizaciones y Ciclo de Vida: ¿Cómo mantener tu plataforma al día?

### ¿Cómo recibir mejoras y actualizaciones de la aplicación?
1. **Actualización con 1 Clic en Dokploy (Recomendado):**
   - Si conectaste tu aplicación en Dokploy directamente a la rama `main` del repositorio oficial (`https://github.com/nuamana/grupos-guias-scouts`), cada vez que publiquemos una mejora, corrección o nueva característica, solo debes ingresar a tu panel de Dokploy y presionar **"Deploy"**.
   - Dokploy compilará la nueva versión automáticamente sin tocar tus datos, usuarios ni fichas médicas en Supabase.
   - *Opcional:* Puedes configurar el **Webhook de Auto-Deploy** en Dokploy para que tu aplicación se actualice de forma desatendida cuando haya nuevos commits en `main`.
2. **¿Por qué NO recomendamos usar un Fork ni descargar un ZIP para producción?**
   - **No descargar ZIP:** Un archivo ZIP queda desvinculado de Git; tendrías que volver a subir y configurar el servidor manualmente.
   - **No usar Fork para producción:** En GitHub, los forks **NO** se actualizan automáticamente. Quedan congelados en el tiempo hasta que sincronices manualmente con *"Sync fork"*, y si modificaste archivos de código, te arriesgas a sufrir conflictos de código (`merge conflicts`) que romperán el build.
   - **¿Cuándo usar un Fork?** Únicamente si eres desarrollador y deseas crear nuevas funciones para enviar Pull Requests al proyecto oficial.
3. **Migraciones de Base de Datos:**
   - Si una versión introduce nuevas tablas o columnas, se avisará en el `CHANGELOG`. Solo debes abrir el archivo SQL en `supabase/migrations/` y ejecutarlo en el SQL Editor de tu Supabase Studio.

---

## 📄 Licencia

Este proyecto es software libre bajo la licencia **MIT**. Puedes usarlo, compartirlo, adaptarlo y mejorarlo con total libertad para el beneficio de tu Grupo Guía y Scout y del Escultismo en general.

*¡Buena Caza y Siempre Listos para Servir!* ⚜️
