# Plataforma Web (PWA) para Grupos de Guías y Scouts ⚜️

> **Guía paso a paso para personas sin conocimientos de informática.**  
> Esta guía te enseñará cómo tener tu propia aplicación web para tu Grupo Scout, 100% gratis y en internet, sin necesidad de saber programar.

---

## 🧭 ¿Qué es esta aplicación y para qué le sirve a mi Grupo?

Esta aplicación es una **PWA (Progressive Web App)**: una página web moderna que los dirigentes, guiadoras y apoderados pueden instalar en sus celulares como si fuera una aplicación de Android o iPhone, pero sin pagar nada ni pasar por tiendas de aplicaciones.

### ¿Qué puede hacer tu grupo con ella?
- 📋 **Fichas Médicas Digitales:** Cada apoderado llena la ficha médica de su hijo/a desde su teléfono una sola vez. Al ir de excursión o campamento, la jefatura tiene todas las fichas en el bolsillo, con teléfonos de emergencia y tipos de sangre.
- ✍️ **Autorizaciones Legales de Salida:** Generación automática de autorizaciones oficiales en formato PDF con firma digital para presentar a apoderados y autoridades.
- ⚜️ **Progresión Educativa Scout:** Seguimiento pedagógico para Manada, Compañía, Tropa, Avanzada y Clan en las 6 áreas de desarrollo (Corporalidad, Creatividad, Carácter, Afectividad, Sociabilidad y Espiritualidad).
- 💰 **Tesorería Transparente:** Cobro de cuotas, subida de comprobantes de transferencia por los apoderados y rendición de cuentas al instante para el Consejo de Grupo.
- 🏕️ **Campamentos y Menús Culinarios:** Calcula cuántos kilos de comida comprar según la cantidad de niños y dirigentes que asistan, con lista de compras ordenada por pasillos de supermercado y cotización de buses.
- 📖 **Biblioteca y Blog de Técnicas:** Más de 20 categorías scouts listas para usar (Cabuyería, Pionerismo, Primeros Auxilios, Juegos, Dinámicas, Biografías de Baden-Powell, etc.).
- 📶 **Funciona sin internet:** Si están en la montaña o en la selva sin señal, la app sigue abriendo las fichas médicas y datos importantes gracias a su memoria interna.

---

## 🎒 ¿Qué necesitas antes de empezar?
Solo necesitas 3 cosas:
1. Un computador con conexión a internet.
2. Un navegador web (Google Chrome, Microsoft Edge, Firefox, Brave o Safari).
3. Tu correo electrónico habitual.

> [!NOTE]
> Todo el proceso toma entre **15 y 20 minutos**. No tienes que pagar nada: utilizaremos planes gratuitos de plataformas líderes en el mundo (GitHub, Supabase y Vercel).

---

## 🗺️ Índice del Paso a Paso
- [Paso 0: Crear tu cuenta gratuita en GitHub](#paso-0-crear-tu-cuenta-gratuita-en-github)
- [Paso 1: Crear tu propio casillero (Repositorio) en GitHub](#paso-1-crear-tu-propio-casillero-repositorio-en-github)
- [Paso 2: Crear tu Base de Datos gratuita en Supabase](#paso-2-crear-tu-base-de-datos-gratuita-en-supabase)
- [Paso 3: Cargar toda la base de datos en 1 solo clic (`schema.sql`)](#paso-3-cargar-toda-la-base-de-datos-en-1-solo-clic-schemasql)
- [Paso 4: Crear las 4 carpetas para fotos y documentos (Storage)](#paso-4-crear-las-4-carpetas-para-fotos-y-documentos-storage)
- [Paso 5: Publicar tu aplicación en internet gratis con Vercel](#paso-5-publicar-tu-aplicación-en-internet-gratis-con-vercel)
- [Paso 6: Crear tu cuenta y darte permisos de Jefe de Grupo / Administrador](#paso-6-crear-tu-cuenta-y-darte-permisos-de-jefe-de-grupo--administrador)
- [Paso 7: Personalizar tu Grupo Scout (Nombre, Logo y Pañolín)](#paso-7-personalizar-tu-grupo-scout-nombre-logo-y-pañolín)
- [Sección Avanzada: Servidor VPS propio con Docker (Opcional)](#sección-avanzada-servidor-vps-propio-con-docker-opcional)

---

## Paso 0: Crear tu cuenta gratuita en GitHub

**¿Qué es GitHub?** Es una plataforma segura donde se guarda el código fuente de tu aplicación (como un casillero virtual en internet).

1. Abre tu navegador y ve a: **[https://github.com/signup](https://github.com/signup)**
2. En la pantalla verás un recuadro oscuro. Sigue estos pasos:
   - **Enter your email:** Escribe tu correo electrónico y haz clic en **Continue**.
   - **Create a password:** Inventa una contraseña segura (anótala en un cuaderno para no olvidarla) y haz clic en **Continue**.
   - **Enter a username:** Elige un nombre de usuario (por ejemplo: `jefe-scout-santiago` o `guia-valparaiso`). Si dice que ya está ocupado, prueba agregando números. Haz clic en **Continue**.
   - **Receive product updates:** Escribe la letra `n` (de no) y haz clic en **Continue**.
3. **Verificación de seguridad:** GitHub te mostrará un pequeño acertijo visual (por ejemplo, girar una figura en la dirección correcta) para comprobar que eres una persona real.
4. Presiona el botón verde **Create account**.
5. Revisa tu bandeja de entrada de correo electrónico: GitHub te habrá enviado un código numérico de 8 dígitos. Escribe ese código en la pantalla.
6. Si te hace preguntas sobre para qué usarás GitHub, puedes hacer clic en **Skip personalization** abajo del todo.

¡Listo! Ya tienes tu cuenta oficial de GitHub.

---

## Paso 1: Crear tu propio casillero (Repositorio) en GitHub

Ahora vamos a crear un "repositorio" vacío (una carpeta en tu cuenta de GitHub donde vivirá la app de tu grupo).

1. Inicia sesión en [github.com](https://github.com/) con el usuario y contraseña que creaste recién.
2. Arriba a la derecha verás tu foto o un ícono con el signo más (`+`). Haz clic en el signo **`+`** y luego en **New repository** (o entra directo a [github.com/new](https://github.com/new)).
3. Configura las siguientes opciones:
   - **Repository name:** Escribe un nombre para la aplicación de tu grupo (por ejemplo: `pwa-grupo-scout-san-jorge`). Escríbelo todo junto o con guiones, sin tildes ni espacios.
   - **Description (opcional):** Puedes escribir: `PWA para la gestión de nuestro Grupo Scout`.
   - **Public o Private:** Elige **Private** (Privado) para que solo las personas que tú invites puedan ver la estructura interna de tu grupo.
   - ⚠️ **MUY IMPORTANTE:** **NO** marques ninguna casilla que diga *"Add a README file"*, *"Add .gitignore"* ni *"Choose a license"*. Déjalas todas desmarcadas para que la carpeta se cree completamente limpia.
4. Haz clic en el botón verde abajo del todo que dice **Create repository**.

### ¿Cómo subir los archivos de esta carpeta a tu nuevo repositorio de GitHub?

Tienes dos formas muy sencillas:

#### Opción A: Usando GitHub Desktop (La más fácil y visual, sin comandos)
1. Descarga e instala **[GitHub Desktop](https://desktop.github.com/)** en tu computador (es un programa oficial gratuito de GitHub).
2. Ábrelo e inicia sesión con tu cuenta de GitHub.
3. Haz clic en **File** (Archivo) -> **Add local repository...** (Agregar repositorio local).
4. Haz clic en **Choose...** y busca la carpeta `Grupos_Guias_Scouts` en tu computador.
5. Presiona **Publish repository** (Publicar repositorio) arriba a la derecha, asegúrate de desmarcar "Keep this code private" si lo quieres público o déjalo marcado para privado, y presiona **Publish**. ¡Todos los archivos quedarán subidos automáticamente!

#### Opción B: Usando la terminal (Git)
Si ya tienes Git instalado en tu computadora, abre la consola en la carpeta `Grupos_Guias_Scouts` y escribe estas 3 líneas (reemplazando `TU_USUARIO` y `TU_REPO` por los tuyos):

```bash
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git branch -M main
git push -u origin main
```

---

## Paso 2: Crear tu Base de Datos gratuita en Supabase

**¿Qué es Supabase?** Es la "bodega central" en la nube donde se guardarán las fichas médicas de los niños, las listas de asistencia, los comprobantes de transferencias y las autorizaciones. Es 100% gratuita y muy segura.

1. Abre tu navegador y ve a: **[https://supabase.com](https://supabase.com)**
2. Haz clic en el botón verde arriba a la derecha que dice **Start your project** (Iniciar tu proyecto).
3. En la pantalla de inicio de sesión, haz clic en el botón que dice **Continue with GitHub**.
   > [!TIP]
   > Como ya tienes tu cuenta de GitHub abierta, Supabase te pedirá autorización para conectarse. Presiona el botón verde **Authorize supabase**. ¡No necesitas inventar otra contraseña!
4. Te pedirá crear una "Organización":
   - **Name:** Escribe el nombre de tu grupo (ej: `Grupo Scout San Jorge`).
   - **Plan:** Deja seleccionado el plan **Free** ($0 / mes).
   - Haz clic en **Create organization**.
5. Ahora presiona el botón verde **New project** (Nuevo proyecto):
   - **Name:** Escribe `BaseDatosScout` (o el nombre que prefieras).
   - **Database Password:** Haz clic en **Generate a password** (Generar contraseña) o escribe una contraseña difícil.  
     ⚠️ **¡MUY IMPORTANTE! Copia esa contraseña y anótala en un bloc de notas seguro.** La necesitarás si alguna vez quieres entrar directamente a la base de datos.
   - **Region:** Selecciona la más cercana a tu país (por ejemplo, si estás en Chile o Sudamérica, elige `South America (São Paulo)`).
   - **Pricing Plan:** Asegúrate de que diga **Free Tier ($0)**.
6. Haz clic en el botón verde **Create new project**.

Supabase tardará cerca de 1 o 2 minutos en preparar tu base de datos. Verás un mensaje en pantalla que dice *"Setting up project"*. Espera a que termine.

---

## Paso 3: Cargar toda la base de datos en 1 solo clic (`schema.sql`)

Ahora vamos a cargar todas las tablas (fichas médicas, tesorería, campamentos, progresión scout y las 23 categorías de técnicas) en **una sola acción**.

1. En la pantalla de tu proyecto en Supabase, mira la barra de menú negra que está a la izquierda.
2. Busca un ícono que parece una terminal o pantalla cuadrada con el texto **SQL Editor** y haz clic en él.
3. Arriba verás una pestaña verde o botón que dice **+ New query**. Haz clic en él.
4. Ahora ve a los archivos de este proyecto en tu computador y busca el archivo:
   📁 `supabase/schema.sql`
5. Abre ese archivo `schema.sql`:
   - Puedes hacerle clic derecho -> *Abrir con* -> *Bloc de notas*.
   - O si estás en GitHub, abre el archivo `supabase/schema.sql` y presiona el botón de copiar.
6. Selecciona absolutamente todo el texto del archivo (`Ctrl + A`), cópialo (`Ctrl + C`) y pégalo dentro de la caja de texto del SQL Editor de Supabase (`Ctrl + V`).
7. Presiona el botón verde **RUN** que está abajo a la derecha (o presiona las teclas `Ctrl + Enter` en tu teclado).
8. Espera unos 5 segundos. Verás abajo un mensaje en verde que dice:
   > `Success. No rows returned.`

🎉 **¡Felicitaciones!** Toda la base de datos de tu grupo scout (57 tablas, roles, unidades y categorías de blog) quedó creada y lista para operar.

---

## Paso 4: Crear las 4 carpetas para fotos y documentos (Storage)

Para que los apoderados puedan subir fotos de sus transferencias bancarias, los niños tengan su foto de perfil y el grupo suba fotos de campamento, crearemos 4 "baldes" (carpetas de almacenamiento) en Supabase:

1. En el menú izquierdo de Supabase, haz clic en el ícono de disco o balde que se llama **Storage**.
2. Haz clic en el botón azul o verde que dice **New bucket** (o *Create bucket*).
3. Crearemos 4 carpetas una por una:

| Nombre de la Carpeta | ¿Marcar "Public bucket"? | ¿Para qué sirve? |
|---|:---:|---|
| `articulos` | ✅ **SÍ** | Fotos de actividades, campamentos y noticias del blog. |
| `perfiles` | ✅ **SÍ** | Fotos de perfil de niños, jóvenes, dirigentes y apoderados. |
| `comprobantes` | ❌ **NO** | Comprobantes de transferencias de tesorería (privado por seguridad). |
| `documentos` | ❌ **NO** | PDF de autorizaciones y actas firmadas (privado por seguridad). |

Para cada una:
- Escribe el nombre exacto (en minúsculas, sin espacios).
- Marca o desmarca el interruptor **Public bucket** según la tabla de arriba.
- Presiona **Save bucket**.

---

## Paso 5: Publicar tu aplicación en internet gratis con Vercel

**¿Qué es Vercel?** Es la empresa que alojará tu página web de forma gratuita y la mantendrá encendida las 24 horas del día, los 365 días del año, dándote una dirección de internet como `mi-grupo-scout.vercel.app` con candado de seguridad SSL.

1. Abre una nueva pestaña en tu navegador y ve a: **[https://vercel.com/signup](https://vercel.com/signup)**
2. Haz clic en el botón **Continue with GitHub**. Te pedirá autorización; presiona **Authorize Vercel**.
3. Llegarás a la pantalla principal (*Dashboard*) de Vercel. Haz clic en el botón azul **Add New...** arriba a la derecha y selecciona **Project** (o presiona **Import Project**).
4. Verás una lista con tus repositorios de GitHub. Busca el que creaste en el Paso 1 (ej: `pwa-grupo-scout-san-jorge`) y haz clic en el botón **Import** al lado de él.
5. Ahora verás la pantalla de configuración del proyecto:
   - **Project Name:** Puedes dejar el que viene o cambiarlo si prefieres.
   - **Framework Preset:** Debe decir **Next.js** de forma automática.
   - ⚠️ **PASO MUY IMPORTANTE (Root Directory):**  
     Al lado de **Root Directory**, haz clic en el botón **Edit**. Selecciona la carpeta llamada `frontend` y haz clic en **Continue**.
6. Despliega la pestaña que dice **Environment Variables** (Variables de Entorno). Aquí conectaremos la web con tu base de datos de Supabase.

### ¿De dónde saco las claves de Supabase?
Vuelve por un momento a tu pestaña de **Supabase**:
1. Abajo del todo en el menú izquierdo, haz clic en el ícono del engranaje (**Project Settings**).
2. Haz clic en la opción **API** en el submenú.
3. Ahí verás dos datos que debes copiar:
   - **Project URL:** Es una dirección que empieza con `https://...supabase.co`.
   - **Project API keys -> anon public:** Es una clave larga de letras y números.

### Ahora escribe estas 3 variables en Vercel:

| Key (Nombre exacto) | Value (Valor que debes poner) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Pega tu **Project URL** de Supabase (ej: `https://xyz.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Pega tu clave **anon public** de Supabase |
| `NEXT_PUBLIC_REGISTRATION_KEY` | Inventa una clave secreta para tu grupo (ej: `ScoutSanJorge2026`) |

> [!NOTE]
> La variable `NEXT_PUBLIC_REGISTRATION_KEY` es una clave secreta que tú inventas. Sirve para que nadie desconocido en internet pueda crearse una cuenta en la app de tu grupo sin tu autorización; solo los apoderados y dirigentes que tengan esa clave podrán registrarse.

7. Haz clic en el botón azul **Deploy** (Desplegar).
8. Espera unos 90 segundos mientras Vercel construye tu sitio... ¡Verás una animación de celebración con confeti en la pantalla!
9. Haz clic en la captura de pantalla de tu web o en el enlace que termina en `.vercel.app`.

✨ **¡Tu página web y PWA ya está viva en internet!** Puedes abrirla desde tu celular o computador.

---

## Paso 6: Crear tu cuenta y darte permisos de Jefe de Grupo / Administrador

Por seguridad, cuando cualquier persona se registra en la web entra como un usuario común sin permisos de gestión. Ahora te enseñaremos cómo darte a ti mismo el rol de **Administrador / Responsable de Grupo**.

1. Abre tu nueva página web (el enlace `.vercel.app` que te dio Vercel).
2. En la barra superior, haz clic en **Registrarse** (o ve a `tu-web.vercel.app/registro`).
3. Llena el formulario con tus datos reales:
   - Nombres, apellidos, RUT, teléfono y fecha de nacimiento.
   - En el campo **Clave de Registro**, escribe la clave que inventaste en el Paso 5 (ej: `ScoutSanJorge2026`).
   - Elige tu correo y una contraseña para entrar al sitio.
4. Presiona **Crear Cuenta**.
5. Ahora vuelve a tu pestaña de **Supabase**:
   - Ve a la izquierda y haz clic en **SQL Editor**.
   - Presiona **+ New query**.
   - Copia y pega estas 3 líneas de código, cambiando `tu_correo@gmail.com` por el correo exacto con el que te registraste:

```sql
UPDATE public.perfiles
SET rol_id = 1, estado = 'activo'
WHERE email = 'tu_correo@gmail.com';
```

6. Presiona el botón verde **RUN**.
7. Vuelve a tu página web, cierra la sesión y vuelve a iniciar sesión con tu correo y contraseña.

🎉 ¡Listo! Al entrar, notarás que arriba ahora aparece la pestaña **Panel** y el acceso a **Administración**. Tienes el control total del sistema.

---

## Paso 7: Personalizar tu Grupo Scout (Nombre, Logo y Pañolín)

¡Ya no necesitas tocar ningún archivo ni código! Todo se cambia cómodamente desde la web:

1. En tu aplicación web, entra a **Administración** (o ve a `tu-web.vercel.app/administracion`).
2. En la pestaña **Branding y Marca**:
   - Cambia el nombre por el de tu grupo real (ej: *Grupo de Guías y Scouts Antumapu*).
   - Escribe el lema de tu grupo, misión y texto de pie de página.
   - Puedes subir el enlace del logo oficial de tu grupo.
3. En la pestaña **Redes Sociales**:
   - Agrega los enlaces al Instagram, Facebook, canal de YouTube o el WhatsApp de contacto de tu grupo.
4. En la pestaña **Colores de Unidad y Tema**:
   - Puedes ajustar los colores primarios para que coincidan exactamente con los colores de tu pañolín de grupo o los colores tradicionales de tus ramas.
5. Presiona **Guardar Cambios** en cada sección.

¡Refresca la página y verás cómo tu sitio adopta la identidad visual única de tu Grupo Scout!

---

## 📱 ¿Cómo instalar la PWA en el celular de apoderados y dirigentes?

La aplicación es una PWA instalable, lo que significa que no necesitas descargarla desde Google Play ni Apple App Store:

- **En Android (Google Chrome):**
  1. Abre la web del grupo en Chrome.
  2. Aparecerá un aviso abajo que dice *"Agregar a la pantalla principal"* o toca los 3 puntos arriba a la derecha y elige **Instalar aplicación**.
  3. Quedará un ícono en el menú del celular junto a WhatsApp e Instagram.
- **En iPhone (Safari):**
  1. Abre la web en Safari.
  2. Toca el botón de Compartir (el cuadrado con una flecha hacia arriba en la barra inferior).
  3. Baja y selecciona **Agregar al inicio** (Add to Home Screen).
  4. Presiona **Agregar**.

---

## 🛠️ Sección Avanzada: Servidor VPS propio con Docker (Opcional)

> [!NOTE]  
> Esta sección es **completamente opcional**. Solo léela si en tu grupo scout cuentan con un servidor privado virtual (VPS en Hetzner, DigitalOcean, Oracle Cloud, Linode o servidor institucional propio) y prefieren autoalojar la base de datos en lugar de usar Supabase Cloud.

### Requisitos Técnicos del Servidor:
- Sistema Operativo: Ubuntu 22.04 LTS o 24.04 LTS.
- Recursos mínimos: 2 vCPU, 4 GB de Memoria RAM, 40 GB de disco SSD.
- Docker y Docker Compose instalados.

### Pasos de Despliegue en Ubuntu:

1. **Conéctate por SSH a tu servidor:**
   ```bash
   ssh root@tu-servidor-ip
   ```

2. **Clona el repositorio oficial de Supabase Docker:**
   ```bash
   git clone --depth 1 https://github.com/supabase/supabase
   cd supabase/docker
   cp .env.example .env
   ```

3. **Edita el archivo `.env`:**
   Configura tus contraseñas seguras (`POSTGRES_PASSWORD`), tu secreto JWT (`JWT_SECRET`) y las claves `ANON_KEY` y `SERVICE_ROLE_KEY` (puedes generarlas con herramientas como [jwt.io](https://jwt.io)).
   Configura la URL de tu dominio (ej: `API_EXTERNAL_URL=https://api.scout.tudominio.cl`).

4. **Inicia los servicios en segundo plano:**
   ```bash
   docker compose up -d
   ```

5. **Configura Nginx y Certificado SSL gratuito con Let's Encrypt:**
   ```bash
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
   sudo certbot --nginx -d api.scout.tudominio.cl
   ```
   En tu archivo de Nginx redirige el tráfico hacia el puerto `8000` (Kong Gateway).

6. **Ejecuta la base de datos:**
   Abre Supabase Studio en `http://tu-servidor-ip:8000` (o a través de tu subdominio seguro), entra al **SQL Editor** y ejecuta el archivo [`supabase/schema.sql`](supabase/schema.sql).

---

## ⚜️ Consejos para la Jefatura de Grupo

1. **Comparte la clave de registro con prudencia:** Entrega la clave (`NEXT_PUBLIC_REGISTRATION_KEY`) solo en las reuniones de apoderados o por los canales oficiales del grupo.
2. **Asignación de Guiadoras y Dirigentes:** Cuando un dirigente se registre, entra al SQL Editor o al panel de usuarios y asígnale su rol (`2` para Dirigente o `3` para Guiadora) para que pueda gestionar las unidades y pasar asistencia.
3. **Fichas Médicas Siempre al Día:** Pide a los apoderados que actualicen su ficha al inicio de cada año scout o antes de los campamentos de verano e invierno.

---

## 📄 Licencia

Este proyecto es software libre bajo la licencia **MIT**. Puedes usarlo, compartirlo, adaptarlo y mejorarlo con total libertad para el beneficio de tu Grupo Guía y Scout.

*¡Buena Caza y Siempre Listos para Servir!* ⚜️
