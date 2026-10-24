# PWA para Grupos de Guías y Scouts ⚜️

> Plataforma web progresiva (PWA) de código abierto para la gestión integral de Grupos Guías y Scouts: fichas médicas, autorizaciones legales de salidas, progresión educativa, tesorería, actas de consejo, campamentos, menús y blog de técnicas scouts.

[![Next.js 15](https://img.shields.io/badge/Next.js-15%20App%20Router-black?logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%2015-3ECF8E?logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS%20v3-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline--First-orange?logo=pwa)](https://web.dev/progressive-web-apps/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 🧭 Tabla de Contenidos
1. [Características Principales](#-características-principales)
2. [Arquitectura del Sistema](#-arquitectura-del-sistema)
3. [Paso 1: Crear tu Propio Repositorio en GitHub](#paso-1-crear-tu-propio-repositorio-en-github)
4. [Paso 2: Base de Datos en 1 Sola Query (`schema.sql`)](#paso-2-base-de-datos-en-1-sola-query-schemasql)
5. [Paso 3: Despliegue de Backend en VPS Propia (Supabase con Docker)](#paso-3-despliegue-de-backend-en-vps-propia-supabase-con-docker)
6. [Paso 4: Despliegue del Frontend (Vercel o VPS con PM2)](#paso-4-despliegue-del-frontend-vercel-o-vps-con-pm2)
7. [Paso 5: Variables de Entorno y Notificaciones Web Push](#paso-5-variables-de-entorno-y-notificaciones-web-push)
8. [Paso 6: Primeros Pasos y Asignar el Primer Administrador](#paso-6-primeros-pasos-y-asignar-el-primer-administrador)
9. [Comandos de Desarrollo y Testing](#-comandos-de-desarrollo-y-testing)

---

## 🌟 Características Principales

- **Fichas Médicas y Autorizaciones Legales:** Asistente digital en 17 pasos que valida RUT chileno (+56 formato internacional), contactos de emergencia, seguro escolar y antecedentes médicos con generación oficial de PDF para salidas y campamentos.
- **Progresión Educativa Scout:** Seguimiento por ramas (Manada, Compañía, Tropa, Avanzada y Clan) cubriendo las 6 áreas de desarrollo educativo (Corporalidad, Creatividad, Carácter, Afectividad, Sociabilidad y Espiritualidad).
- **Tesorería y Recaudaciones:** Control de cuotas grupales y por unidad, subida de comprobantes de transferencia por apoderados, validación por dirigentes/tesoreros y rendición de cuentas en tiempo real.
- **Gestión de Consejos y Actas:** Redacción colaborativa de actas de consejo de grupo y asambleas con acuerdos vinculados directamente a fichas de actividades y firmas digitales.
- **Planificación de Campamentos y Menús Culinarios:** Estimación de raciones según cantidad de NNJ y Jefatura, generación de listas de compras con costos por ingrediente, cronogramas de cocina, cotizaciones de transporte y checklist mecánico de buses.
- **Blog de Técnicas y Recursos Educativos:** Taxonomía jerárquica de 23 categorías precargadas (Cabuyería, Pionerismo, Primeros Auxilios, Cocina, Juegos, Dinámicas, Biografías, etc.).
- **PWA Offline-First:** Funciona sin conexión a internet durante campamentos y excursiones mediante Dexie.js (IndexedDB) y sincronización reactiva al recuperar señal.

---

## 🏗 Arquitectura del Sistema

```
Grupos_Guias_Scouts/
├── .env.example                     # Plantilla documentada de variables de entorno
├── .gitignore                       # Ignora artefactos de compilación y credenciales
├── README.md                        # Esta guía maestra de instalación y despliegue
├── frontend/                        # Aplicación Web Next.js 15 (PWA)
│   ├── src/
│   │   ├── app/                     # Rutas del App Router (Portal público y Panel)
│   │   ├── components/              # Componentes de UI, Fichas, Formularios y Modals
│   │   ├── contexts/                # DashboardContext, ThemeContext, AuthContext
│   │   ├── lib/                     # Cliente Supabase, Dexie DB, Roles y Esquemas
│   │   └── utils/                   # Cálculos de presupuestos, menús, RUT y Web Push
│   ├── public/                      # Assets estáticos, manifest.json, service worker
│   └── package.json                 # Dependencias y scripts de ejecución
└── supabase/
    ├── schema.sql                   # ⭐ QUERY CONSOLIDADA ÚNICA (Crea toda la BD vacía)
    └── migrations/
        └── 00000000000000_initial_schema.sql # Misma query para Supabase CLI
```

---

## Paso 1: Crear tu Propio Repositorio en GitHub

Para que tu grupo scout tenga su propio repositorio independiente (sin historial heredado ni vínculos de fork):

1. **Crea un nuevo repositorio en GitHub:**
   - Ve a [github.com/new](https://github.com/new).
   - Nómbralo (por ejemplo: `pwa-grupo-scout-san-jorge`).
   - Elígelo como **Privado** o **Público** según prefieras.
   - **IMPORTANTE:** No marques "Add a README file" ni agregues `.gitignore`. Déjalo completamente vacío.

2. **Inicializa y sube tu código local:**
   Abre una terminal en la carpeta raíz `Grupos_Guias_Scouts`:

   ```bash
   cd Grupos_Guias_Scouts
   git init
   git add .
   git commit -m "feat: initial commit - pwa grupos guias y scouts template"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/TU_REPO_SCOUT.git
   git push -u origin main
   ```

¡Listo! A partir de este momento tu grupo cuenta con un repositorio limpio y autónomo en GitHub.

---

## Paso 2: Base de Datos en 1 Sola Query (`schema.sql`)

Toda la base de datos (tablas, relaciones, funciones, triggers, políticas de seguridad RLS y semillas iniciales) se crea en **una sola ejecución**.

### Si usas Supabase Cloud (Opción más fácil y gratuita):
1. Crea una cuenta gratuita en [supabase.com](https://supabase.com) y presiona **New Project**.
2. Dale un nombre a tu proyecto (ej: `ScoutSanJorgeDB`) y guarda tu contraseña de base de datos en un lugar seguro.
3. En el menú lateral izquierdo, ve al **SQL Editor**.
4. Haz clic en **+ New Query**.
5. Abre el archivo [`supabase/schema.sql`](supabase/schema.sql) de este proyecto, copia todo su contenido y pégalo en el editor de Supabase.
6. Presiona el botón verde **Run** (o presiona `Ctrl + Enter`).
7. ¡Tu base de datos quedará lista en menos de 5 segundos!

### ¿Qué crea esta consulta?
- **Estructura 100% limpia:** 57 tablas normalizadas con sus claves primarias, foráneas e índices.
- **Políticas RLS activas:** Seguridad estricta donde cada apoderado solo ve a sus pupilos y los dirigentes gestionan sus ramas.
- **Categorías del blog preservadas:** Las 23 categorías scouts jerárquicas listas para usar.
- **Tabla `articulos` vacía:** Cero publicaciones precargadas para que comiences desde cero con las vivencias de tu grupo.
- **Semilla metodológica:** Los 14 roles canónicos, las 5 unidades/ramas y las 6 áreas de desarrollo educativo.

### Crear los Buckets de Almacenamiento (Storage):
En el panel de Supabase, ve a **Storage** -> **Create bucket** y crea los siguientes buckets con visibilidad pública o según tu preferencia:
- `articulos`: Imágenes de noticias y actividades.
- `perfiles`: Fotos de perfil de miembros y dirigentes.
- `comprobantes`: Comprobantes de pago de tesorería.
- `documentos`: Archivos PDF y circulares de consejo.

---

## Paso 3: Despliegue de Backend en VPS Propia (Supabase con Docker)

Si tu grupo prefiere autoalojar la base de datos en un servidor propio (VPS en Hetzner, DigitalOcean, Oracle Cloud, Linode o servidor local):

### Requisitos Mínimos Recomendados:
- Sistema Operativo: Ubuntu 22.04 LTS o 24.04 LTS.
- Hardware: 2 vCPU, 4 GB de Memoria RAM, 40 GB SSD.
- Docker y Docker Compose instalados.

### Instalación de Supabase en el Servidor:
1. Conéctate a tu VPS mediante SSH:
   ```bash
   ssh root@tu-servidor-ip
   ```

2. Clona el repositorio oficial de Supabase Docker:
   ```bash
   git clone --depth 1 https://github.com/supabase/supabase
   cd supabase/docker
   cp .env.example .env
   ```

3. Edita el archivo `.env` para configurar contraseñas seguras y tus dominios:
   ```bash
   nano .env
   ```
   Asegúrate de cambiar:
   - `POSTGRES_PASSWORD`: Tu contraseña maestra de PostgreSQL.
   - `JWT_SECRET`: Una cadena secreta aleatoria de al menos 32 caracteres.
   - `ANON_KEY` y `SERVICE_ROLE_KEY`: Generadas a partir del `JWT_SECRET` (puedes usar [jwt.io](https://jwt.io)).
   - `API_EXTERNAL_URL`: La URL pública de tu API (ej: `https://api.scout.tudominio.cl`).
   - `SITE_URL`: La URL pública de tu frontend (ej: `https://scout.tudominio.cl`).

4. Inicia los servicios de Supabase:
   ```bash
   docker compose up -d
   ```

5. Configura Nginx con SSL gratuito (Let's Encrypt):
   ```bash
   sudo apt install nginx certbot python3-certbot-nginx -y
   sudo certbot --nginx -d api.scout.tudominio.cl
   ```
   En tu configuración de Nginx redirige el tráfico hacia el puerto `8000` (Supabase Kong Gateway).

6. Abre Supabase Studio en `http://tu-servidor-ip:8000` (o a través de tu subdominio), abre el **SQL Editor** y ejecuta el archivo [`supabase/schema.sql`](supabase/schema.sql).

---

## Paso 4: Despliegue del Frontend (Vercel o VPS con PM2)

### Opción A: Despliegue en Vercel (Recomendada - Costo $0)
Vercel es la plataforma creada por los creadores de Next.js. Ofrece despliegues continuos gratuitos con SSL automático y CDN global ultrarrápida.

1. Ve a [vercel.com](https://vercel.com) e inicia sesión con tu cuenta de GitHub.
2. Haz clic en **Add New** -> **Project**.
3. Selecciona tu repositorio recién creado (`pwa-grupo-scout-...`).
4. En la configuración:
   - **Root Directory:** selecciona la carpeta `frontend`.
   - **Framework Preset:** Next.js.
5. Despliega la sección **Environment Variables** y copia las variables de tu archivo `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `NEXT_PUBLIC_REGISTRATION_KEY`
6. Haz clic en **Deploy**. En menos de 2 minutos tu sitio estará en línea en `https://tu-proyecto.vercel.app` (puedes vincular tu propio dominio personalizado en Settings -> Domains).

---

### Opción B: Despliegue en VPS Propia con PM2
Si deseas correr también el frontend en tu propio servidor Ubuntu:

1. Instala Node.js 20 LTS:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   sudo npm install -g pm2
   ```

2. Clona tu repositorio en la VPS:
   ```bash
   git clone https://github.com/TU_USUARIO/TU_REPO_SCOUT.git /var/www/scout-pwa
   cd /var/www/scout-pwa/frontend
   cp ../.env.example .env.local
   nano .env.local # Configura tus variables reales
   ```

3. Instala dependencias y compila:
   ```bash
   npm install
   npm run build
   ```

4. Inicia el proceso con PM2:
   ```bash
   pm2 start npm --name "scout-frontend" -- start -- -p 3000
   pm2 save
   pm2 startup
   ```

5. Configura Nginx como Reverse Proxy hacia el puerto 3000 con Certbot SSL.

---

## Paso 5: Variables de Entorno y Notificaciones Web Push

Copia la plantilla `.env.example` a `frontend/.env.local`:

```bash
cp .env.example frontend/.env.local
```

### Generación de Llaves Web Push (VAPID):
Para que la aplicación pueda enviar notificaciones Push a los teléfonos de dirigentes y apoderados:

1. Ejecuta en tu terminal:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. La terminal imprimirá:
   - **Public Key:** Cópiala en `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
   - **Private Key:** Cópiala en `VAPID_PRIVATE_KEY`.

### Clave de Registro (`NEXT_PUBLIC_REGISTRATION_KEY`):
Define una palabra secreta (por ejemplo: `FlorDeLis2026`). Esta clave se le entrega a los apoderados y dirigentes del grupo para que personas ajenas no puedan crear cuentas en la plataforma.

---

## Paso 6: Primeros Pasos y Asignar el Primer Administrador

1. Abre la aplicación en el navegador y dirígete a `/registro`.
2. Completa el formulario de registro con tus datos y la clave de registro que definiste.
3. Por seguridad, todos los usuarios nuevos se crean inicialmente como miembros estándar.
4. Para otorgarte el rol de **Administrador / Responsable de Grupo**, ve al **SQL Editor** de tu Supabase y ejecuta:

```sql
UPDATE public.perfiles
SET rol_id = 1, estado = 'activo'
WHERE email = 'tu_correo_de_registro@gmail.com';
```

5. Cierra sesión e inicia sesión nuevamente. Ahora verás la pestaña **Panel** y el acceso al área de **Administración**.
6. Desde `/administracion`:
   - Cambia el nombre de tu grupo, slogan y logo institucional.
   - Ajusta los colores institucionales primarios y secundarios.
   - Configura las redes sociales del grupo (Instagram, Facebook, WhatsApp).

---

## 💻 Comandos de Desarrollo y Testing

Dentro de la carpeta `frontend/`:

```bash
# Instalar dependencias
npm install

# Iniciar servidor local de desarrollo (http://localhost:3000)
npm run dev

# Ejecutar la suite completa de pruebas unitarias (Vitest)
npm test

# Compilar para producción
npm run build
```

---

## 🤝 Licencia y Agradecimientos

Este proyecto se distribuye bajo la licencia **MIT**, permitiendo que cualquier grupo de Guías y Scouts del mundo lo adapte libremente para enriquecer la experiencia formativa de sus niñas, niños y jóvenes.

*¡Buena Caza y Siempre Listos!* ⚜️
