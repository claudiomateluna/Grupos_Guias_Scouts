# Manual de Uso Oficial de la Plataforma Web ⚜️
### Sistema de Gestión Integral y Pedagógica para Grupos de Guías y Scouts

Este manual detalla paso a paso el funcionamiento técnico y pedagógico de la plataforma, integrando todas las directrices, metodologías y recomendaciones explicadas en la capacitación oficial de los responsables.

---

## 🧭 Tabla de Contenidos

0. [Configuración Inicial](#0-configuración-inicial)
   - [0.1. Configurar el Grupo (`/setup`)](#01-configurar-el-grupo-setup)
   - [0.2. Primer Ingreso en la aplicación](#02-primer-ingreso-en-la-aplicación)
   - [0.3. Visión General y Funciones del Grupo](#03-visión-general-y-funciones-del-grupo)
1. [Arquitectura General y Acceso a la Plataforma](#1-arquitectura-general-y-acceso-a-la-plataforma)
   - [1.1. Instalación PWA (iOS y Android)](#11-instalación-pwa-ios-y-android)
   - [1.2. Notificaciones Push](#12-notificaciones-push)
   - [1.3. Modelo de Seguridad y Credenciales](#13-modelo-de-seguridad-y-credenciales)
   - [1.4. Registro de Usuarios Nuevos](#14-registro-de-usuarios-nuevos)
     - [1.4.1. Clave de Registro](#141-clave-de-registro)
     - [1.4.2. Datos del Usuario](#142-datos-del-usuario)
     - [1.4.3. Información Guía / Scout](#143-información-guía--scout)
     - [1.4.4. Información Escolar y Apoderado](#144-información-escolar-y-apoderado)
     - [1.4.5. Pupilos y Contactos de Emergencia](#145-pupilos-y-contactos-de-emergencia)
     - [1.4.6. Información Médica](#146-información-médica)
     - [1.4.7. Uso de Imagen, Declaración y Contraseña](#147-uso-de-imagen-declaración-y-contraseña)
2. [Gestión de Miembros, Fichas Médicas y Autorizaciones](#2-gestión-de-miembros-fichas-médicas-y-autorizaciones)
   - [2.1. Ficha Personal y enlaces rápidos](#21-ficha-personal-y-enlaces-rápidos)
     - [2.1.1. Autorización de Salidas y Campamentos](#211-autorización-de-salidas-y-campamentos)
     - [2.1.2. Crear Salida o Campamento](#212-crear-salida-o-campamento)
     - [2.1.3. Modo Offline (Botón Campamento)](#213-modo-offline-botón-campamento)
     - [2.1.4. Activar Seguro Scout (AGSCh / MAPFRE)](#214-activar-seguro-scout-agsch--mapfre)
   - [2.2. Vinculación de Apoderados y Pupilos](#22-vinculación-de-apoderados-y-pupilos)
   - [2.3. Importancia de la Información Médica y Alertas Visuales](#23-importancia-de-la-información-médica-y-alertas-visuales)
3. [Nómina de Unidad](#3-nómina-de-unidad)
   - [3.1. Nómina Activa vs. Miembros Inactivos](#31-nómina-activa-vs-miembros-inactivos)
   - [3.2. Asignación Multi-Unidad para Dirigentes](#32-asignación-multi-unidad-para-dirigentes)
   - [3.3. Descargar la Nómina de Unidad](#33-descargar-la-nómina-de-unidad)
   - [3.4. Ver Autorizaciones Firmadas](#34-ver-autorizaciones-firmadas)
   - [3.5. Historial de Autorizaciones](#35-historial-de-autorizaciones)
4. [Miembros - Listado del Grupo](#4-miembros---listado-del-grupo)
5. [Sistema de Actas y Gobernanza](#5-sistema-de-actas-y-gobernanza)
   - [5.1. Tipos de Actas y Roles de Reunión](#51-tipos-de-actas-y-roles-de-reunión)
   - [5.2. Los 4 Niveles de Confidencialidad](#52-los-4-niveles-de-confidencialidad)
   - [5.3. Estructura de Temas, Acuerdos y Firmas Electrónicas](#53-estructura-de-temas-acuerdos-y-firmas-electrónicas)
   - [5.4. Crear un Acta](#54-crear-un-acta)
     - [5.4.1. Clasificación del Acta](#541-clasificación-del-acta)
     - [5.4.2. Asistentes a la reunión](#542-asistentes-a-la-reunión)
     - [5.4.3. Tabla de la reunión](#543-tabla-de-la-reunión)
     - [5.4.4. Acuerdos y Tareas](#544-acuerdos-y-tareas)
     - [5.4.5. Cierre y Observaciones finales](#545-cierre-y-observaciones-finales)
     - [5.4.6. Firmar Actas y Visualizarlas](#546-firmar-actas-y-visualizarlas)
   - [5.5. Acuerdos y Compromisos](#55-acuerdos-y-compromisos)
   - [5.6. Eliminar Actas](#56-eliminar-actas)
6. [Tesorería y Libro Financiero Digital](#6-tesorería-y-libro-financiero-digital)
   - [6.1. Libro de Control Financiero](#61-libro-de-control-financiero)
     - [6.1.1. Emitir Vale Por](#611-emitir-vale-por)
     - [6.1.2. Registrar Movimiento](#612-registrar-movimiento)
   - [6.2. Rendiciones de Gastos](#62-rendiciones-de-gastos)
   - [6.3. Gestión de Recaudaciones (Cuotas, Rifas y Campamentos)](#63-gestión-de-recaudaciones-cuotas-rifas-y-campamentos)
   - [6.4. Fondos Específicos de Unidad y Coherencia Grupal](#64-fondos-específicos-de-unidad-y-coherencia-grupal)
7. [Ciclo de Programa de Unidad (El Núcleo Pedagógico)](#7-ciclo-de-programa-de-unidad-el-núcleo-pedagógico)
   - [7.1. Fase 1: Diagnóstico y Énfasis](#71-fase-1-diagnóstico-y-énfasis)
   - [7.2. Fase 2: Juego Democrático y Votación](#72-fase-2-juego-democrático-y-votación)
   - [7.3. Fase 3: Calendarización](#73-fase-3-calendarización)
   - [7.4. Fase 4: Ejecución de Actividades](#74-fase-4-ejecución-de-actividades)
   - [7.5. Fase 5: Evaluación y Progresión](#75-fase-5-evaluación-y-progresión)
8. [Banco de Actividades, Técnicas y Recursos (Blog Educativo)](#8-banco-de-actividades-técnicas-y-recursos-blog-educativo)
   - [8.1. Creación de Contenidos y Taxonomías](#81-creación-de-contenidos-y-taxonomías)
   - [8.2. Metadatos Educativos y Fichas en PDF](#82-metadatos-educativos-y-fichas-en-pdf)
   - [8.3. Interoperabilidad (Compartir entre Grupos y Distritos)](#83-interoperabilidad-compartir-entre-grupos-y-distritos)
9. [Libro de Mowha / Tally y Bitácoras Juveniles](#9-libro-de-mowha--tally-y-bitácoras-juveniles)
10. [Progresión Personal, Evaluación de Progresión y Especialidades](#10-progresión-personal-evaluación-de-progresión-y-especialidades)
    - [10.1. Asignar Etapas y Celebrar Ceremonias](#101-asignar-etapas-y-celebrar-ceremonias)
    - [10.2. Autoevaluación de Objetivos Educativos (Escala 1 al 8)](#102-autoevaluación-de-objetivos-educativos-escala-1-al-8)
    - [10.3. Módulo de Especialidades en 4 Fases Metodológicas](#103-módulo-de-especialidades-en-4-fases-metodológicas)
      - [10.3.1. Fase 1 de la Especialidad: Exploración](#1031-fase-1-de-la-especialidad-exploración)
      - [10.3.2. Fase 2 de la Especialidad: Planificación](#1032-fase-2-de-la-especialidad-planificación)
      - [10.3.3. Fase 3 de la Especialidad: Desarrollo](#1033-fase-3-de-la-especialidad-desarrollo)
      - [10.3.4. Fase 4 de la Especialidad: Reconocimiento](#1034-fase-4-de-la-especialidad-reconocimiento)
    - [10.4. Ceremonias e Hitos de Progresión](#104-ceremonias-e-hitos-de-progresión)
11. [Inventario y Custodia de Materiales](#11-inventario-y-custodia-de-materiales)
12. [Planificación y Organización de Campamentos](#12-planificación-y-organización-de-campamentos)
    - [12.1. Presupuesto de Campamento](#121-presupuesto-de-campamento)
    - [12.2. Alimentación de Campamento](#122-alimentación-de-campamento)
      - [12.2.1. Cronograma de Alimentación](#1221-cronograma-de-alimentación)
      - [12.2.2. Compras de Alimentación](#1222-compras-de-alimentación)
      - [12.2.3. Presupuesto de Alimentación](#1223-presupuesto-de-alimentación)
    - [12.3. Transporte hacia el Campamento](#123-transporte-hacia-el-campamento)
    - [12.4. Lugar de Campamento](#124-lugar-de-campamento)
    - [12.5. Cronogramas de Campamento](#125-cronogramas-de-campamento)
13. [Panel de Administración del Sitio (`/administracion`)](#13-panel-de-administración-del-sitio-administracion)

---

## 0. Configuración Inicial

Una vez completada la instalación del servidor debemos hacer la configuración inicial de la aplicación; para ello ingresamos en el navegador al dominio del grupo agregando la ruta `/setup` (ej. `https://migrupo.cl/setup`) y presionamos Enter.

### 0.1. Configurar el Grupo (`/setup`)

Es importante realizar esta configuración en cuanto esté lista la instalación y, por temas de seguridad, **NO** puede esperar. Una vez dentro de `/setup`, el asistente de configuración te guiará en 4 pasos visuales:

- **Paso 1: Identidad Institucional**: Nombre del grupo, lema o slogan, dirección, comuna, ciudad, zona, distrito, horarios de funcionamiento, colores institucionales y pie de página (todos estos datos se pueden editar posteriormente desde **[Administración](#13-panel-de-administración-del-sitio-administracion)**).
- **Paso 2: Ramas y Unidades del Grupo**: Selecciona cuáles de las 6 ramas funcionan en tu grupo (Bandada, Manada, Compañía, Tropa, Avanzada, Clan) y personaliza el nombre de cada unidad.
- **Paso 3: Cuenta del Responsable de Grupo (Administrador)**: Crea el usuario administrador inicial de la plataforma (R.U.T. válido, nombres, apellidos, correo, teléfono, confesión religiosa y contraseña). Es de vital importancia no perder estas credenciales, ya que con ellas ingresarás a personalizar colores, menú y gestionar el grupo. Si cambia la persona administradora, simplemente se le asigna otro rol y se traspasa la administración (lo recomendable es mantener solo un administrador).
- **Paso 4: Seguridad y Clave de Registro**: Define la **[Clave de Registro para Miembros](#141-clave-de-registro)**, el código secreto que la plataforma solicitará a cada persona que quiera crear una cuenta para evitar registros de personas ajenas al grupo. Si en el futuro necesitas cambiarla, podrás editarla desde **[Administración](#13-panel-de-administración-del-sitio-administracion) → Global**.

Para completar el asistente presionamos **Finalizar Configuración**. **Es de suma importancia** señalar que, una vez completada la configuración, `/setup` queda bloqueado permanentemente por seguridad.

### 0.2. Primer Ingreso en la aplicación

Una vez completados los pasos de configuración inicial ya podremos iniciar sesión ingresando a `/login` o directamente haciendo clic en el botón **`ACCEDER`**.

![Iniciar Sesión por Primera Vez](./docs/manual/screenshots/00_login.png)
*Figura 0.2.1: Iniciar Sesión por Primera Vez.*

Ingresaremos con el **R.U.T.** y la **CONTRASEÑA** que configuramos en el *Paso 3* del asistente `/setup` y haremos clic en **INGRESAR**.

### 0.3. Visión General y Funciones del Grupo

Al ingresar a `/panel` verás en la parte superior todas las pestañas disponibles para la gestión integral de tu grupo:

- **[FICHA](#21-ficha-personal-y-enlaces-rápidos)**: Información personal y médica del usuario, accesos rápidos, firmas de autorizaciones, modo offline y activación del seguro scout.
- **[UNIDAD](#3-nómina-de-unidad)**: Fichas de NNJ y adultos de tu unidad, activación de cuentas pendientes y control de autorizaciones firmadas.
- **[GRUPO](#4-miembros---listado-del-grupo)**: Listado general de todos los miembros del grupo (NNJ, dirigentes, guiadoras y apoderados) con buscador y exportación a Excel.
- **[ACTAS](#5-sistema-de-actas-y-gobernanza)**: Registro formal de reuniones, acuerdos, responsables, niveles de confidencialidad y firmas digitales.
- **[TESORERÍA](#6-tesorería-y-libro-financiero-digital)**: Libro de control financiero (AGSCh), vales por, rendiciones de gastos y gestión de recaudaciones.
- **[CICLO](#7-ciclo-de-programa-de-unidad-el-núcleo-pedagógico)**: Planificación pedagógica en 5 fases para cada unidad, historial de ciclos y vista de otras unidades.
- **[ARTÍCULOS](#8-banco-de-actividades-técnicas-y-recursos-blog-educativo)**: Base de conocimiento con fichas de actividades, técnicas, categorías, objetivos educativos e importación/exportación entre grupos.
- **[LIBRO DE MOWHA / DIARIO DE VUELO / TALLY / BITÁCORA](#9-libro-de-mowha--tally-y-bitácoras-juveniles)**: Registro de aventuras, fotografías y tradiciones de cada unidad con control de privacidad.
- **[PROGRESIÓN](#10-progresión-personal-evaluación-de-progresión-y-especialidades)**: Evaluación triangular en escala de 1 a 8 con diagrama de radar, seguimiento de especialidades en 4 fases y ceremonias.
- **[INVENTARIO](#11-inventario-y-custodia-de-materiales)**: Control de materiales del grupo, estado de conservación, ubicación y responsables de custodia.
- **[CAMPAMENTOS](#12-planificación-y-organización-de-campamentos)**: Planificación integral de menús (recetas atómicas y plantillas), compras, presupuesto, transporte, lugares y cronogramas.

![Panel Inicial de Grupo](./docs/manual/screenshots/00_panel_inicial_grupo.png)
*Figura 0.3.1: Panel inicial del grupo.*

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 1. Arquitectura General y Acceso a la Plataforma

La plataforma está desarrollada como una **PWA (Progressive Web Application)** desacoplada sobre Next.js y Supabase. Esto permite que funcione como una aplicación nativa en teléfonos móviles sin necesidad de descargas desde tiendas comerciales, optimizando el consumo de datos y habilitando trabajo sin conexión.

### 1.1. Instalación PWA (iOS y Android)

![Vista Móvil PWA](./docs/manual/screenshots/01_pwa_vista_movil.png)
*Figura 1.1: Interfaz adaptada para dispositivos móviles PWA sin barras de navegador.*

- **En Android (Chrome / Brave / Firefox)**:
  1. Abrir la URL del sitio en el navegador.
  2. Tocar el menú contextual del navegador (tres puntos verticales arriba a la derecha).
  3. Seleccionar **"Instalar aplicación"** o **"Agregar a la pantalla principal"**.
  4. La aplicación creará un ícono independiente en el menú de aplicaciones, abriéndose en pantalla completa sin la barra del navegador.
- **En iOS (Safari)**:
  1. Abrir la URL en Safari (los navegadores de terceros en iOS no permiten instalar PWAs de forma nativa).
  2. Tocar el botón central de **"Compartir"** (cuadrado con flecha hacia arriba).
  3. Deslizar hacia abajo y pulsar **"Agregar a pantalla de inicio"**.
  4. Confirmar el nombre y presionar **"Agregar"**.

### 1.2. Notificaciones Push
- Para evitar spam invasivo al ingresar por primera vez, el sistema **no solicita permisos inmediatamente**.
- Cada usuario debe ir a su perfil dentro de la intranet (`/panel`) y pulsar el botón **"Activar Notificaciones"**.
- Las notificaciones alertan de forma instantánea sobre:
  - Nueva salida o [campamento](#12-planificación-y-organización-de-campamentos) programado.
  - Firma de [autorización](#211-autorización-de-salidas-y-campamentos) requerida para un pupilo.
  - Comprobante de pago aprobado o rechazado por [tesorería](#6-tesorería-y-libro-financiero-digital).
  - Asignación de [acuerdos y compromisos](#55-acuerdos-y-compromisos) en [actas](#5-sistema-de-actas-y-gobernanza).

### 1.3. Modelo de Seguridad y Credenciales

![Acceso al Portal y Login](./docs/manual/screenshots/01_acceso_login.png)
*Figura 1.3: Acceso protegido al portal mediante R.U.N. y contraseña cifrada.*

- **Política de Recuperación**: Por estrictas normas de protección de datos de menores de edad, **no existe botón de reseteo automático anónimo**. 
- Si un apoderado o dirigente pierde su contraseña, debe solicitar el restablecimiento a la directiva o administrador del grupo, quien validará su identidad y emitirá un enlace temporal seguro desde `/panel/usuarios`.

### 1.4. Registro de Usuarios Nuevos

Para que los NNJ, Apoderados y Dirigentes puedan usar su nueva aplicación deben registrarse en la misma. Durante el registro se completarán datos de la [ficha personal](#21-ficha-personal-y-enlaces-rápidos), [ficha médica](#23-importancia-de-la-información-médica-y-alertas-visuales) y la autorización de uso de imagen; toda esta información se almacena dentro de la aplicación para que luego, cuando firmen **[Autorizaciones](#211-autorización-de-salidas-y-campamentos)**, toda la información esté cargada y el usuario solo deba revisarla y actualizarla.

El Registro de Usuarios filtra para cada rol de la aplicación datos diferentes y se los entrega en una cantidad de pasos que veremos a continuación, con cada elemento detallado y explicado para facilitar el proceso.

---

#### 1.4.1. Clave de Registro

El **Paso 1** pide ingresar la clave de registro, que es la misma que se configuró en el **[Paso 4 del asistente `/setup`](#01-configurar-el-grupo-setup)** (y que se puede actualizar en cualquier momento desde **[Administración](#13-panel-de-administración-del-sitio-administracion) → Global**).

<details>
<summary><strong>Ver captura de referencia (Paso 1)</strong></summary>

![Paso 1 del Registro](./docs/manual/screenshots/151_paso_1_registro.png)
*Figura 1.4.1.1: Paso 1 del Registro.*

</details>

---

#### 1.4.2. Datos del Usuario

Recopila el tipo de usuario (que define qué pasos se mostrarán), datos personales, R.U.T. único y válido, teléfono, fecha de nacimiento, correo electrónico único (ver [Modelo de Seguridad](#13-modelo-de-seguridad-y-credenciales)), dirección, sexo asignado al nacer y confesión religiosa.

<details>
<summary><strong>Ver paso a paso con capturas (Pasos 2 al 10)</strong></summary>

El **Paso 2** pide seleccionar el tipo de usuario entre las diferentes unidades para NNJ, Guiadora, Dirigente o Apoderado; de acuerdo con esta selección los pasos siguientes serán diferentes para cada rol.

![Paso 2 Tipo de Usuario](./docs/manual/screenshots/151_paso_2_tipo_usuario.png)
*Figura 1.4.2.2: Paso 2 Tipo de Usuario.*

El **Paso 3** pide ingresar los nombres del usuario, los apellidos y la nacionalidad.

![Paso 3 Nombre, Apellido, Nacionalidad](./docs/manual/screenshots/151_paso_3_nombre.png)
*Figura 1.4.2.3: Paso 3 Nombre, Apellido y Nacionalidad.*

El **Paso 4** pide ingresar el R.U.T. del usuario; ese R.U.T. debe ser único y válido, ya que el campo cuenta con un validador de formato y dígito verificador que no permitirá registrar un R.U.T. ya existente en la plataforma.

![Paso 4 R.U.T.](./docs/manual/screenshots/151_paso_4_rut.png)
*Figura 1.4.2.4: Paso 4 RUT.*

El **Paso 5** pide ingresar el Teléfono del usuario; el campo tiene un formato estándar para teléfonos de Chile que se configura como +56 X XXXX XXXX.

![Paso 5 Teléfono](./docs/manual/screenshots/151_paso_5_telefono.png)
*Figura 1.4.2.5: Paso 5 Teléfono.*

El **Paso 6** pide ingresar la fecha de nacimiento del usuario.

![Paso 6 Fecha de Nacimiento](./docs/manual/screenshots/151_paso_6_nacimiento.png)
*Figura 1.4.2.6: Paso 6 Fecha de Nacimiento.*

El **Paso 7** pide ingresar el correo electrónico del usuario; a este correo llegarán los avisos y enlaces para restablecer la contraseña cuando sean solicitados por la directiva o el administrador (ver [Modelo de Seguridad](#13-modelo-de-seguridad-y-credenciales)), y debe ser único por cuenta, es decir, el apoderado no puede colocar un email propio aquí y luego repetirlo en su cuenta personal.

![Paso 7 Correo Electrónico](./docs/manual/screenshots/151_paso_7_email.png)
*Figura 1.4.2.7: Paso 7 Correo Electrónico.*

El **Paso 8** pide ingresar la dirección del usuario: un campo es para el nombre de la calle y el número, y el otro es un selector para la comuna.

![Paso 8 Dirección](./docs/manual/screenshots/151_paso_8_direccion.png)
*Figura 1.4.2.8: Paso 8 Dirección.*

El **Paso 9** pide la asignación masculina/femenina al momento de nacer del usuario.

![Paso 9 asignación masculina/femenina al nacer](./docs/manual/screenshots/151_paso_9_asignacion.png)
*Figura 1.4.2.9: Paso 9 asignación masculina/femenina al momento de nacer.*

El **Paso 10** pide la condición religiosa del usuario, en otras palabras la fe que profesa; el listado de selección es bastante amplio.

![Paso 10 Condición Religiosa](./docs/manual/screenshots/151_paso_10_religion.png)
*Figura 1.4.2.10: Paso 10 condición religiosa.*

</details>

---

#### 1.4.3. Información Guía / Scout

La aplicación también recopila datos scouts; en el siguiente paso tendremos que seleccionar el **Grupo**, que tendrá como única opción al grupo propietario de la aplicación o del sitio; la **Unidad**, que es relevante ya que asignará a la persona a esa unidad dentro de la aplicación; la **Zona**, que cuenta con todas las zonas administrativas de la AGSCh; y el **Distrito**, que se muestra de acuerdo con la zona seleccionada antes.

<details>
<summary><strong>Ver captura de referencia (Paso 11)</strong></summary>

![Paso 11 Información Scout](./docs/manual/screenshots/151_paso_11_grupo.png)
*Figura 1.4.3.1: Paso 11 Información Scout.*

</details>

---

#### 1.4.4. Información Escolar y Apoderado

Para las y los NNJ la aplicación recopila información escolar sobre el nivel escolar que está cursando; además de eso le solicita la información de su apoderado. En el paso 12 puede seleccionar un colegio y el nivel educacional, mientras que en el paso 13 debe ingresar los datos del apoderado: el **Nombre del Apoderado**, la **Relación** que tiene con su apoderada y el **Teléfono** del Apoderado. Esta información, por razones obvias, solo se les solicita a los NNJ y no a los demás perfiles.

<details>
<summary><strong>Ver capturas de referencia (Pasos 12 y 13)</strong></summary>

![Paso 12 Información Escolar](./docs/manual/screenshots/151_paso_12_escolar.png)
*Figura 1.4.4.1: Paso 12 Información Escolar.*

![Paso 13 Información de la Apoderada](./docs/manual/screenshots/151_paso_13_apoderado.png)
*Figura 1.4.4.2: Paso 13 Información de la Apoderada.*

</details>

---

#### 1.4.5. Pupilos y Contactos de Emergencia

A los apoderados, guiadoras y dirigentes en el paso 14 se les solicita información sobre sus pupilos, donde deben completar los datos de los mismos: **Nombre**, **Relación** y **Unidad** a la que pertenece el pupilo. Mientras que en el paso 15 a los NNJ, Guiadoras y Dirigentes se les solicita información sobre sus contactos de emergencia, pidiéndoles **Nombre**, **Relación** y **Teléfono**.

<details>
<summary><strong>Ver capturas de referencia (Pasos 14 y 15)</strong></summary>

![Paso 14 Información sobre Pupilos](./docs/manual/screenshots/151_paso_14_pupilos_1.png)
*Figura 1.4.5.1: Paso 14 Información sobre Pupilos.*

![Paso 14 Información sobre Pupilos](./docs/manual/screenshots/151_paso_14_pupilos_2.png)
*Figura 1.4.5.2: Paso 14 Información sobre Pupilos datos solicitados.*

![Paso 15 Información sobre Contactos de Emergencia](./docs/manual/screenshots/151_paso_15_contactos_1.png)
*Figura 1.4.5.3: Paso 15 Información sobre Contactos de Emergencia.*

![Paso 15 Información sobre Contactos de Emergencia datos a completar](./docs/manual/screenshots/151_paso_15_contactos_2.png)
*Figura 1.4.5.4: Paso 15 Información sobre Contactos de Emergencia.*

</details>

---

#### 1.4.6. Información Médica

Recopila previsión de salud y seguro complementario, tipo de sangre, alergias (generan alerta visual en la [ficha médica](#23-importancia-de-la-información-médica-y-alertas-visuales)), enfermedades crónicas, tratamientos médicos, consumo de medicamentos y dieta/intolerancias alimentarias.

<details>
<summary><strong>Ver paso a paso con capturas (Pasos 16 al 22)</strong></summary>

En el **paso 16** tendremos que completar información sobre el sistema de previsión del usuario y si tiene o no un seguro complementario; la información de ese seguro complementario debe ser adjuntada en cada salida o campamento al que asista el usuario.

![Paso 16 Información sobre la previsión del usuario](./docs/manual/screenshots/151_paso_16_prevision.png)
*Figura 1.4.6.1: Paso 16 Información sobre la previsión del usuario.*

En el **paso 17** tendremos que completar información sobre el tipo de sangre del usuario, y aunque es posible indicar **"No Sabe"** para facilitar el registro, es también importante informarles a los usuarios que este dato puede salvar la vida de las personas que asistan a una actividad.

![Paso 17 Tipo de Sangre](./docs/manual/screenshots/151_paso_17_sangre.png)
*Figura 1.4.6.2: Paso 17 Tipo de Sangre.*

En el **paso 18** tendremos que completar información sobre alergias que pueda tener la persona; si no tiene alergias debe marcar **NO**, pero si tiene alergias, al marcar la opción **SÍ** se abrirá una casilla para describirlas. Al mismo tiempo, quienes registren alguna alergia aparecerán en sus fichas con un signo de exclamación para alertar a sus guiadoras o dirigentes.

![Paso 18 Alergias](./docs/manual/screenshots/151_paso_18_alergias.png)
*Figura 1.4.6.3: Paso 18 Alergias.*

En el **paso 19** indicaremos las enfermedades crónicas que tenga la persona; si no presenta ninguna debe marcar la opción **Ninguna**, de lo contrario selecciona la o las enfermedades correspondientes.

![Paso 19 Enfermedades Crónicas](./docs/manual/screenshots/151_paso_19_enfermedades_cronicas.png)
*Figura 1.4.6.4: Paso 19 Enfermedades Crónicas.*

En el **paso 20** indicaremos los tratamientos médicos actuales de la persona; si no está en ningún tratamiento médico debe indicar **NINGUNO**.

![Paso 20 Tratamiento Médico](./docs/manual/screenshots/151_paso_20_tratamiento.png)
*Figura 1.4.6.5: Paso 20 Tratamiento Médico.*

En el **paso 21** indicaremos si la persona está consumiendo algún medicamento; si no consume ninguno debe indicar **No Consume**.

![Paso 21 Consumo de medicamentos](./docs/manual/screenshots/151_paso_21_medicamento.png)
*Figura 1.4.6.6: Paso 21 Consumo de medicamentos.*

En el **paso 22** indicaremos la dieta (menú general, vegetariano o vegano) de la persona y si tiene alguna intolerancia alimentaria, como por ejemplo a la lactosa o al gluten.

![Paso 22 Dieta e Intolerancias Alimentarias](./docs/manual/screenshots/151_paso_22_dieta.png)
*Figura 1.4.6.7: Paso 22 Dieta e Intolerancias Alimentarias.*

</details>

---

#### 1.4.7. Uso de Imagen, Declaración y Contraseña

Cierra el registro con la autorización previa de uso de imagen, la declaración de veracidad de los datos y la creación de la contraseña de acceso.

<details>
<summary><strong>Ver paso a paso con capturas (Pasos 23 al 25)</strong></summary>

En el **paso 23** veremos el Uso de Imagen; acá quien se registra podrá indicar de antemano si autoriza o no el uso de imagen dentro de la aplicación y en general para las actividades del grupo.

![Paso 23 Uso de Imagen](./docs/manual/screenshots/151_paso_23_uso_imagen.png)
*Figura 1.4.7.1: Paso 23 Uso de Imagen.*

En el **paso 24** veremos un acto sencillo: la confirmación de que todos los datos proporcionados son verdaderos.

![Paso 24 Fe Pública](./docs/manual/screenshots/151_paso_24_fe_publica.png)
*Figura 1.4.7.2: Paso 24 Fe Pública.*

El **paso 25** y final del asistente de registro es el establecimiento de la contraseña para poder ingresar en la aplicación.

![Paso 25 Contraseña](./docs/manual/screenshots/151_paso_25_pass.png)
*Figura 1.4.7.3: Paso 25 Contraseña.*

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 2. Gestión de Miembros, Fichas Médicas y Autorizaciones

Cuando la página de grupo esté configurada, podrás ingresar al dominio de tu grupo a la URL **[`/login`](#13-modelo-de-seguridad-y-credenciales)** e iniciar sesión con la cuenta que creaste en la configuración anterior.

### 2.1. Ficha Personal y enlaces rápidos

En el acceso al `/panel` veremos la primera pestaña **FICHA**, donde estarán los datos personales del usuario además de otros botones de acceso rápido. En la Ficha tenemos los datos de la ficha médica, los datos de contacto de emergencia y las autorizaciones firmadas, además de si autoriza el uso de imagen o no.

<details>
<summary><strong>Ver Figura 2.1: Ficha Personal y enlaces rápidos superiores.</strong></summary>

![Ficha Personal](./docs/manual/screenshots/02_ficha.png)
*Figura 2.1: Ficha Personal y enlaces rápidos superiores.*

</details>

---

Más abajo tenemos los botones de acceso rápido, que varían según el rol en el grupo. Sin considerar al administrador, los usuarios con roles de dirigentes o guiadoras tienen todos los accesos y permisos.

Los accesos rápidos disponibles para **todos los usuarios** son:

- **Salir**: presiona el botón **Salir** para cerrar sesión en la aplicación.
- **Contraseña**: permite cambiar la contraseña propia ingresando la nueva clave y presionando **Actualizar**.

<details>
<summary><strong>Ver captura de referencia (Cambio de Contraseña)</strong></summary>

![Cambio de Contraseña](./docs/manual/screenshots/021_pass.png)
*Figura 2.1.1: Cambio de Contraseña.*

</details>

- **Actualizar Datos**: permite modificar la información personal en la ficha y guardarla al final con el botón **GUARDAR FICHA PERMANENTE**.

<details>
<summary><strong>Ver capturas de referencia (Actualizar Datos)</strong></summary>

![Actualizar Datos Primera Vista](./docs/manual/screenshots/021_actualizar_datos_1.png)
![Actualizar Datos Botón Guardar](./docs/manual/screenshots/021_actualizar_datos_2.png)
*Figura 2.1.2: Actualizar Datos.*

</details>

- **Autorización**: abre el asistente de 18 pasos para firmar autorizaciones de salidas y campamentos (detallado en [2.1.1](#211-autorización-de-salidas-y-campamentos)).

Los accesos exclusivos para **guiadoras y dirigentes** son: **[Crear Salida](#212-crear-salida-o-campamento)**, **Revisar Salidas** (historial de autorizaciones firmadas, ver también [3.4. Ver Autorizaciones Firmadas](#34-ver-autorizaciones-firmadas)), **[Campamento (Modo Offline)](#213-modo-offline-botón-campamento)** y **[Activar Seguro Scout](#214-activar-seguro-scout-agsch--mapfre)**.

<details>
<summary><strong>Ver captura de referencia (Revisar Salidas)</strong></summary>

![Visualizar Autorizaciones en la aplicación](./docs/manual/screenshots/021_asistente_autorizacion_27.png)

</details>

---

#### 2.1.1. Autorización de Salidas y Campamentos

Asistente guiado de 18 pasos que permite completar y firmar digitalmente la ficha médica, el uso de imagen y la autorización para salidas o campamentos. El apoderado puede completarla desde su propio perfil si tiene **[vinculado](#22-vinculación-de-apoderados-y-pupilos)** a su pupilo, o directamente desde el perfil del NNJ; cada dato actualizado queda guardado automáticamente para futuras salidas.

<details>
<summary><strong>Ver paso a paso con capturas (Asistente de Autorización)</strong></summary>

El apoderado puede completar la autorización directamente desde su perfil si tiene **[vinculado](#22-vinculación-de-apoderados-y-pupilos)** a su pupilo como se ve acá abajo.

![Asistente de Autorización 1](./docs/manual/screenshots/021_asistente_autorizacion_01.png)

Desde ahí, al presionar el botón **Autorización** se abrirá una selección sobre para quién es el documento; seleccione el perfil del NNJ que va a autorizar para que asista a la salida o campamento. También se puede completar desde el perfil del NNJ en los casos en que el apoderado no tenga vinculado a su pupilo.

![Asistente de Autorización 2](./docs/manual/screenshots/021_asistente_autorizacion_02.png)

Ahora debe seleccionar la actividad para la que está completando el formulario; en general no se mostrarán salidas o campamentos de otras unidades o cuya fecha ya haya pasado, por lo que normalmente solo aparecerán una o dos opciones.

![Asistente de Autorización 3](./docs/manual/screenshots/021_asistente_autorizacion_03.png)

Luego debemos completar los campos que muestra el asistente lo más fidedignamente posible. Cabe destacar que cualquier cambio realizado también se actualiza automáticamente en el perfil del usuario; así, en la próxima salida toda la información ya estará precargada y solo habrá que revisarla y ajustar lo necesario.

![Asistente de Autorización 4](./docs/manual/screenshots/021_asistente_autorizacion_04.png)
![Asistente de Autorización 5](./docs/manual/screenshots/021_asistente_autorizacion_05.png)
![Asistente de Autorización 6](./docs/manual/screenshots/021_asistente_autorizacion_06.png)
![Asistente de Autorización 7](./docs/manual/screenshots/021_asistente_autorizacion_07.png)
![Asistente de Autorización 8](./docs/manual/screenshots/021_asistente_autorizacion_08.png)
![Asistente de Autorización 9](./docs/manual/screenshots/021_asistente_autorizacion_09.png)
![Asistente de Autorización 10](./docs/manual/screenshots/021_asistente_autorizacion_10.png)
![Asistente de Autorización 11](./docs/manual/screenshots/021_asistente_autorizacion_11.png)
![Asistente de Autorización 12](./docs/manual/screenshots/021_asistente_autorizacion_12.png)
![Asistente de Autorización 13](./docs/manual/screenshots/021_asistente_autorizacion_13.png)
![Asistente de Autorización 14](./docs/manual/screenshots/021_asistente_autorizacion_14.png)
![Asistente de Autorización 15](./docs/manual/screenshots/021_asistente_autorizacion_15.png)
![Asistente de Autorización 16](./docs/manual/screenshots/021_asistente_autorizacion_16.png)

El asistente cuenta durante todo el proceso con elementos informativos: si posiciona el mouse encima de la *"i"* con un círculo, le mostrará el detalle de la información que se solicita en caso de dudas.

![Asistente de Autorización 17](./docs/manual/screenshots/021_asistente_autorizacion_17.png)
![Asistente de Autorización 18](./docs/manual/screenshots/021_asistente_autorizacion_18.png)
![Asistente de Autorización 19](./docs/manual/screenshots/021_asistente_autorizacion_19.png)

En algunos pasos puede ser necesario desplazarse hacia abajo para ver los cuadros de texto pendientes y leer toda la información que está firmando.

![Asistente de Autorización 20](./docs/manual/screenshots/021_asistente_autorizacion_20.png)
![Asistente de Autorización 21](./docs/manual/screenshots/021_asistente_autorizacion_21.png)
![Asistente de Autorización 22](./docs/manual/screenshots/021_asistente_autorizacion_22.png)
![Asistente de Autorización 23](./docs/manual/screenshots/021_asistente_autorizacion_23.png)

En el último paso el apoderado debe firmar digitalmente usando el mouse o el dedo en pantalla táctil. Una vez completada la firma debe presionar **Confirmar Firma** y finalmente **Finalizar**.

![Asistente de Autorización 24](./docs/manual/screenshots/021_asistente_autorizacion_24.png)
![Asistente de Autorización 25](./docs/manual/screenshots/021_asistente_autorizacion_25.png)

Una vez completada y firmada la autorización, el apoderado la puede visualizar en el listado de sus pupilos para cada uno de ellos.

![Asistente de Autorización 26](./docs/manual/screenshots/021_asistente_autorizacion_26.png)

Mientras que la guiadora o dirigente puede verla en **[Unidad > Salidas y Autorizaciones](#34-ver-autorizaciones-firmadas)** entrando al nombre de la salida o campamento.

![Asistente de Autorización 27](./docs/manual/screenshots/021_asistente_autorizacion_27.png)

</details>

---

#### 2.1.2. Crear Salida o Campamento

Asistente de 4 pasos exclusivo para guiadoras y dirigentes que cumple tres funciones a la vez: habilita la firma de [autorizaciones](#211-autorización-de-salidas-y-campamentos) para los apoderados, envía el aviso oficial al distrito (con copia al correo del grupo) y genera el documento de aviso para entregar en el retén de Carabineros más cercano al lugar de campamento.

<details>
<summary><strong>Ver paso a paso con capturas (Pasos 1 al 4)</strong></summary>

Para crear la salida o campamento solo debemos completar los 4 pasos del asistente y firmar digitalmente al final.

![Asistente de Creación de Salidas Paso 1](./docs/manual/screenshots/021_asistente_crear_salida_1.png)
![Asistente de Creación de Salidas Paso 2](./docs/manual/screenshots/021_asistente_crear_salida_2.png)
![Asistente de Creación de Salidas Paso 3](./docs/manual/screenshots/021_asistente_crear_salida_3.png)
![Asistente de Creación de Salidas Paso 4](./docs/manual/screenshots/021_asistente_crear_salida_4.png)

</details>

---

#### 2.1.3. Modo Offline (Botón Campamento)

Permite sincronizar y guardar información de la aplicación en el dispositivo móvil para consultarla en terreno sin señal de internet. **Importante:** antes y después de presionar **Campamento**, visite cada pestaña del panel que necesitará (el dispositivo solo almacena en caché lo que haya cargado) y descargue igualmente los PDF de autorizaciones como respaldo seguro.

<details>
<summary><strong>Ver capturas de referencia (Sincronización Offline)</strong></summary>

![Sincronizar la aplicación en su dispositivo](./docs/manual/screenshots/021_sincronizar_camp_1.png)
![Sincronización completada](./docs/manual/screenshots/021_sincronizar_camp_2.png)

</details>

---

#### 2.1.4. Activar Seguro Scout (AGSCh / MAPFRE)

Abre un asistente para completar digitalmente la **Constancia de Accidente** y el **Formulario MAPFRE** con los datos precargados del perfil del NNJ (además mantiene siempre disponibles los formularios en blanco en PDF y la guía de uso del seguro). El formulario MAPFRE debe imprimirse para firma médica y enviarse escaneado a la AGSCh antes de tramitarlo en MAPFRE.

<details>
<summary><strong>Ver paso a paso con capturas (Activación del Seguro Scout)</strong></summary>

El botón del **Seguro** nos permitirá hacer varias acciones independientes una de otra o todas juntas si así lo deseamos.

En la parte superior siempre tendremos acceso al artículo que explica *¿Cómo se usa el seguro guía-scout de MAPFRE?*, junto con los botones para descargar los documentos en blanco en formato PDF (para llenarlos en línea o a mano).

![Seguro Scout Descargar Documentos](./docs/manual/screenshots/021_seguro_1.png)

Si elegimos completarlo digitalmente, vamos al cuadro de texto y colocamos el nombre o R.U.T. del NNJ que tuvo el accidente en las actividades.

![Ingresa el nombre o el RUT en el cuadro de texto](./docs/manual/screenshots/021_seguro_2.png)

Esto nos mostrará la lista de usuarios en la aplicación que coincide con lo que escribiste.

![Vea cómo aparecen los usuarios que coinciden con lo que buscó](./docs/manual/screenshots/021_seguro_3.png)

Cuando seleccionamos el usuario en la aplicación, puede presionar el botón Siguiente para continuar al segundo paso.

![Continúa con el asistente de ingreso para el Seguro](./docs/manual/screenshots/021_seguro_4.png)

Los datos médicos que van a ir en los formularios se sacarán directamente del perfil del usuario, pero puede cambiar los datos que necesite; además tiene un botón para llamar directamente al teléfono registrado de la apoderada. Una vez modificada la información puede continuar con el botón Siguiente.

![Datos Precargados desde el perfil del NNJ](./docs/manual/screenshots/021_seguro_5.png)

En el siguiente paso del asistente, entregaremos los datos del accidente y colocaremos la firma digital.

![Datos del accidente](./docs/manual/screenshots/021_seguro_6.png)
![Datos del accidente](./docs/manual/screenshots/021_seguro_7.png)
![Datos del accidente](./docs/manual/screenshots/021_seguro_8.png)

Los campos de testigos pueden autocompletar la información, si así le facilita la gestión, con cualquier usuario registrado; solo debemos escribir el nombre o el R.U.T.

![Testigos autocompletados](./docs/manual/screenshots/021_seguro_7a.png)

Con los datos ingresados se generan dos documentos: la **Constancia de Accidente** y el **Formulario de Accidente MAPFRE**. Este último debe descargarse e imprimirse de todas formas, ya que el médico debe llenar su sección y firmarlo. También podremos guardar el caso en la web para futuras referencias o reimprimirlo más adelante (si no se guarda, no podrá volver a descargarse).

![Descargar los Formularios](./docs/manual/screenshots/021_seguro_9.png)

Debido a que los formularios se deben imprimir de todas formas para presentarlos ante el médico y ante la aseguradora, luego vamos a necesitar escanearlos o sacarles una foto para enviarlos a la AGSCh, a la encargada del seguro; por ello en el siguiente paso podremos copiar la plantilla del email a cualquier correo y luego adjuntar los formularios escaneados para enviárselos. Este paso por supuesto no quita la parte en que se tiene que ir a las oficinas de MAPFRE para cobrar el seguro, pero antes de ello la institución debe estar informada del hecho, ya que es la AGSCh la asegurada contra accidentes personales.

![Enviar correo a la AGSCh](./docs/manual/screenshots/021_seguro_10.png)

</details>

---

### 2.2. Vinculación de Apoderados y Pupilos

Cualquier adulto registrado como guiadora, dirigente o apoderado puede vincular a sus pupilos; esto le permitirá hacer seguimiento de su [progresión](#10-progresión-personal-evaluación-de-progresión-y-especialidades), evaluar sus objetivos educativos y firmar sus [autorizaciones](#211-autorización-de-salidas-y-campamentos), entre otras funciones.

Lo recomendable es que la apoderada se registre primero en la aplicación y, una vez que esté registrada, proceda a registrar a sus pupilos y pupilas; para ello contará con el botón **+ Agregar Nuevo**, que abrirá el asistente de registro de 25 pasos (ver [Proceso de Registro](#14-registro-de-usuarios-nuevos)) y, una vez creado ese nuevo usuario, quedará relacionado automáticamente como pupila o pupilo del apoderado.

![Asistente de Registro](./docs/manual/screenshots/22_vincular_1.png)

---

La otra opción es que la o el NNJ se haya registrado antes por su cuenta, y en este caso deba vincular a su pupilo o pupila mediante el botón **Vincular Existente**; para ello, en la ventana que se abre podemos ingresar el nombre o el R.U.N. de la NNJ y luego presionamos en el botón **Vincular**.

![Vincular NNJ existente al apoderado](./docs/manual/screenshots/22_vincular_2.png)

---

### 2.3. Importancia de la Información Médica y Alertas Visuales

![Ficha Médica y Alertas](./docs/manual/screenshots/02_ficha_medica_alertas.png)
*Figura 2.3: Ficha médica del participante y visor de antecedentes clínicos prioritarios.*

- **Peso y Estatura**: Es un requisito enfático del equipo de salud. **El peso y la estatura son obligatorios para calcular dosis pediátricas exactas** si un beneficiario debe ser atendido de urgencia en campamento.
- **Alergias e Intolerancias**: Registro específico diferenciando alergias alimentarias (ej. maní, mariscos, huevo), medicamentosas (ej. penicilina, AINEs) e intolerancias (celiaquía, lactosa), con campo de texto libre para detallar protocolos de emergencia.
- **Enfermedades Crónicas y Medicación Habitual**: Asma (y uso de inhaladores), diabetes, epilepsia, cardiopatías, indicando horarios y dosis.
- **Salud Mental y Necesidades de Apoyo**: Diagnósticos médicos, dificultades sensoriales o necesidades de contención emocional, permitiendo al equipo dirigente anticipar adaptaciones pedagógicas con empatía y confidencialidad.
- **Alertas Visuales en Nómina**: En la vista de unidad de los dirigentes, los miembros con condiciones críticas muestran un **distintivo médico rojo** que despliega su protocolo de emergencia en un toque.

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 3. Nómina de Unidad

La pestaña **UNIDAD** tiene a todos los usuarios asignados a su unidad; en ella puede ver cada una de las fichas de las guiadoras, dirigentes y NNJ dentro de su unidad. Cuando un usuario tiene reportado algún tema médico, como una alergia, en su cuadro se verá una alerta que dice **SALUD** con el fin de poder ver rápido esa información.

![Nómina de Unidad y Contacto](./docs/manual/screenshots/03_nomina_unidad_contacto.png)
*Figura 3.1: Nómina de miembros de la unidad con estado activo/inactivo y teléfonos directos.*

Solo para usuarios con rol dirigente o guiadora, cuando crean su cuenta en la aplicación —debido a que tienen más privilegios de seguridad— su cuenta queda en estado **PENDIENTE** (si intentan ingresar antes de ser validados, verán el aviso *"La directiva aún no valida su cuenta"*). Cualquier otro dirigente o guiadora puede activarla presionando el botón **EDITAR**, cambiando **ESTADO DE CUENTA** a **ACTIVO** y presionando **GUARDAR FICHA PERMANENTE** al final de la edición.

<details>
<summary><strong>Ver capturas de referencia (Activar cuenta pendiente)</strong></summary>

![Cuenta de Dirigente o Guiadora en Estado Pendiente](./docs/manual/screenshots/03_pendiente.png)
![Cuenta de Dirigente o Guiadora en Estado Pendiente](./docs/manual/screenshots/03_pendiente_1.png)

</details>

### 3.1. Nómina Activa vs. Miembros Inactivos

- Cuando un niño, niña o joven deja de asistir al grupo, **nunca se debe eliminar su perfil**.
- El dirigente marca al participante como **"Inactivo"**. Esto:
  1. Oculta al beneficiario de las listas de asistencia diaria y [recaudaciones](#63-gestión-de-recaudaciones-cuotas-rifas-y-campamentos) activas.
  2. Preserva intacto todo su historial de [progresión](#10-progresión-personal-evaluación-de-progresión-y-especialidades), etapas alcanzadas, [especialidades](#103-módulo-de-especialidades-en-4-fases-metodológicas) y [actas](#5-sistema-de-actas-y-gobernanza) pasadas.
  3. Permite reactivarlo inmediatamente si regresa en futuros años.

<details>
<summary><strong>Ver capturas de referencia (Marcar como inactivo)</strong></summary>

![Marcar Perfil como inactivo](./docs/manual/screenshots/031_inactivo_1.png)
![Marcar Perfil como inactivo](./docs/manual/screenshots/031_inactivo_2.png)

</details>

---

### 3.2. Asignación Multi-Unidad para Dirigentes
- Si un adulto voluntario apoya en más de una rama (por ejemplo, es dirigente de Manada pero apoya técnicamente en la Tropa):
  - Desde su perfil o en el selector superior de la pestaña **UNIDAD** (y también en **[CICLO](#7-ciclo-de-programa-de-unidad-el-núcleo-pedagógico)**), puede alternar entre sus unidades asignadas.
  - La interfaz adapta instantáneamente nóminas, asistencia, etapas de [progresión](#10-progresión-personal-evaluación-de-progresión-y-especialidades) y objetivos educativos a la rama activa.

### 3.3. Descargar la Nómina de Unidad

Dentro de las funciones de la pestaña **UNIDAD** existe un botón para **Descargar Excel** de la nómina completa de integrantes para tenerlo a mano en caso de ser necesario y no tener acceso a una conexión de internet.

<details>
<summary><strong>Ver captura de referencia (Descargar Nómina)</strong></summary>

![Descargar Nómina de Unidad](./docs/manual/screenshots/033_nomina.png)

</details>

---

### 3.4. Ver Autorizaciones Firmadas

En la pestaña de **UNIDAD** podemos ver de forma rápida las [autorizaciones](#211-autorización-de-salidas-y-campamentos) firmadas: en el selector de la derecha de nombre **CONTROL DE AUTORIZACIONES** podemos seleccionar una salida o campamento de la lista e inmediatamente los usuarios que hayan completado su autorización aparecerán con una barra de color verde a la izquierda de su nombre.

<details>
<summary><strong>Ver captura de referencia (Control de Autorizaciones)</strong></summary>

![Control de Autorizaciones Firmadas](./docs/manual/screenshots/034_verificar_autorizaciones.png)

</details>

---

### 3.5. Historial de Autorizaciones

Existe una subpestaña para ver las autorizaciones históricas firmadas por cada NNJ haciendo clic en **SALIDAS Y AUTORIZACIONES**. Acá podremos ver todas las autorizaciones ordenadas por salida que firmó cada NNJ; además podemos bajar la nómina con los datos de los que firmaron la autorización en formato Excel.

<details>
<summary><strong>Ver capturas de referencia (Salidas y Autorizaciones)</strong></summary>

![Salidas y Autorizaciones](./docs/manual/screenshots/035_salidas_autorizaciones_1.png)
![Autorización de Ejemplo](./docs/manual/screenshots/035_autorizacion.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 4. Miembros - Listado del Grupo

La pestaña **GRUPO** (listado de miembros) contiene la lista de todos los usuarios registrados en la aplicación: los cuadros en colores son NNJ o Adultos que están asignados a una unidad, mientras que los cuadros que no tienen color específico son para apoderadas y apoderados.

En esta pestaña se puede descargar un Excel con la nómina de todos los usuarios activos; al descargarlo se excluye a los apoderados.

Cuando la lista de usuarios es muy extensa se puede usar el buscador por nombre o R.U.N. para encontrar a la persona.

<details>
<summary><strong>Ver captura de referencia (Pestaña Grupo)</strong></summary>

![Pestaña Grupo](./docs/manual/screenshots/04_miembros.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 5. Sistema de Actas y Gobernanza

La pestaña de actas permite mantener registro de todas las actas de reuniones, desde las asambleas de unidad hasta los consejos de grupo, pasando por reuniones de comité, de equipo de unidad y reuniones de staff; además tiene diferentes niveles de confidencialidad para las reuniones, permite asignar responsabilidades a tareas concretas con fechas de ejecución e incluye la firma de las actas por parte de los asistentes.

![Gestión de Actas y Acuerdos](./docs/manual/screenshots/05_actas_gobernanza.png)
*Figura 5.1: Panel de actas con estados de confidencialidad, puntos de tabla y acuerdos.*

El módulo de actas formaliza la toma de decisiones institucionales, consejos de unidad y comités de grupo, sustituyendo cuadernos de notas dispersos.

### 5.1. Tipos de Actas y Roles de Reunión
- **Ámbitos**:
  - *Consejo de Grupo*: Responsable de grupo, responsables de unidad y directiva de apoderados.
  - *Equipo de Unidad*: Guiadoras y dirigentes de la rama respectiva.
  - *Consejo de Unidad*: Instancias juveniles de toma de decisiones (Corte de Honor en Tropa/Compañía, Consejo de Roca en Manada, Parlamento en Clan).
  - *Comité de Padres y Apoderados*: Asambleas y directivas familiares.
- **Roles en el Acta**:
  - **Propietario**: Creador y custodio del documento.
  - **Tomador de Notas**: Encargado de redactar acuerdos en tiempo real.
  - **Asistentes**: Miembros con derecho a voz y voto que deben firmar el acta.
  - **Invitados**: Personas presentes sin compromiso de firma obligatoria.

---

### 5.2. Los 4 Niveles de Confidencialidad

| Nivel | Quién puede verla | Cuándo utilizarla |
| :--- | :--- | :--- |
| **Pública** | Toda la comunidad del grupo y apoderados | Informativos generales, asambleas abiertas |
| **Pública Interna** *(Por defecto)* | Todos los dirigentes del grupo | Consejos de grupo de los sábados, coordinación de campamentos |
| **Restringida** | Únicamente los asistentes convocados en el acta | Consejos de unidad específicos, evaluaciones de equipo |
| **Confidencial** | Solo el creador y la Directiva del Grupo | Asuntos disciplinarios delicados, becas sociales, situaciones médicas privadas |

---

### 5.3. Estructura de Temas, Acuerdos y Firmas Electrónicas
- **Desglose de Temas**: Cada reunión se organiza por puntos de tabla. El sistema permite registrar el tiempo estimado versus tiempo real de discusión, resumen del debate y la conclusión aprobada.
- **Gestión de Acuerdos**: Cada tarea aprobada contiene un responsable individual, fecha límite y nivel de prioridad. Al guardarse, se notifica automáticamente al responsable en su panel.
- **Firma de Lectura y Aprobación**: Los asistentes reciben un aviso para firmar electrónicamente que leyeron el acta. El sistema estampa el registro con marca de tiempo inmutable.

---

### 5.4. Crear un Acta

Para crear una nueva acta solo debemos hacer clic en el botón **+ Nueva Acta**.

<details>
<summary><strong>Ver captura de referencia (Nueva Acta)</strong></summary>

![Nueva Acta](./docs/manual/screenshots/054_nueva_acta.png)

</details>

---

#### 5.4.1. Clasificación del Acta

Al abrirse la ventana para la creación del acta tendremos arriba a la izquierda la clasificación, donde podremos seleccionar el **[tipo de reunión](#51-tipos-de-actas-y-roles-de-reunión)**, la **fecha**, la **[confidencialidad](#52-los-4-niveles-de-confidencialidad)** y un **resumen** sobre lo tratado.

<details>
<summary><strong>Ver captura de referencia (Clasificación del Acta)</strong></summary>

![Clasificación del Acta](./docs/manual/screenshots/054_acta_clasificar.png)

</details>

---

#### 5.4.2. Asistentes a la reunión

A la derecha se encuentra la lista de asistentes, donde se puede indicar el [rol](#51-tipos-de-actas-y-roles-de-reunión) de cada uno de los asistentes e invitados, si estuvo o no presente, si su ausencia fue justificada debidamente o si participó de forma remota; también podremos agregar como invitados a cualquiera de las usuarias y usuarios que tengan una cuenta en la aplicación.

En general, la aplicación discriminará por rol a las personas que carga automáticamente a la lista de asistentes; por ejemplo, para un consejo de unidad colocará a todas las y los NNJ, Guiadoras y Dirigentes de la Unidad de la persona que está creando el acta, mientras que para una reunión de apoderados cargará a todas y todos los usuarios que tengan el rol de apoderados, etc.

<details>
<summary><strong>Ver captura de referencia (Asistentes a la reunión)</strong></summary>

![Asistentes a la reunión](./docs/manual/screenshots/054_acta_asistentes.png)

</details>

---

#### 5.4.3. Tabla de la reunión

En la parte central del acta está la Tabla: cada elemento de la tabla se compone de un **TÍTULO o TEMA**, una **DESCRIPCIÓN**, las **CONCLUSIONES O DECISIONES** del tema, un **tiempo estimado de duración** que se colocará cuando se planifica la reunión y un **tiempo real de duración** que se colocará cuando se termine de discutir el tema en la reunión; este último elemento está destinado a ir optimizando y mejorando la calidad de las reuniones con el tiempo.

Finalmente, podremos agregar o quitar todos los temas que queramos en la reunión; por ejemplo, ex post podemos desglosar los varios en diferentes temas. Es importante señalar de antemano que cualquier edición posterior solo la podrán hacer los usuarios que tengan asignado el [rol](#51-tipos-de-actas-y-roles-de-reunión) de *propietario* o *tomador de notas*; el resto solo podrá leer y firmar el acta.

<details>
<summary><strong>Ver captura de referencia (Tabla de la reunión)</strong></summary>

![Tabla de la reunión](./docs/manual/screenshots/054_acta_tabla.png)

</details>

---

#### 5.4.4. Acuerdos y Tareas

Posterior a la tabla tenemos los acuerdos y tareas, pensados para actos concretos y tangibles (por ejemplo, realizar un bingo para financiar un campamento o definir una actividad grupal en cierta fecha). Para cada tarea indicamos **¿Qué se hará?**, el **Detalle de la tarea**, un **Responsable** registrado en la aplicación, un **Plazo** o fecha límite y una **Prioridad**. Finalmente, si el acuerdo corresponde a una **actividad grupal**, marcamos la casilla correspondiente para reservar automáticamente esa fecha en los calendarios y ciclos de todas las unidades del grupo (ver [Fase 3: Calendarización](#73-fase-3-calendarización)).

Podemos agregar o quitar todos los acuerdos o tareas que estimemos necesarios en cada reunión.

<details>
<summary><strong>Ver captura de referencia (Acuerdos y Tareas)</strong></summary>

![Acuerdos y Tareas del Acta](./docs/manual/screenshots/054_actas_tareas.png)

</details>

---

#### 5.4.5. Cierre y Observaciones finales

Al final del acta podremos establecer, en caso de estimarse necesario, la fecha de la **próxima reunión** y algunas **observaciones finales** o comentarios sobre la reunión, sobre cómo poder mejorar la velocidad o dinamismo de la reunión, etc. Para guardar todo simplemente presionamos el botón **Guardar Acta** y el acta quedará almacenada y será visible por los usuarios de acuerdo con la configuración en la [clasificación](#541-clasificación-del-acta) y a los [asistentes](#542-asistentes-a-la-reunión) que registró.

<details>
<summary><strong>Ver captura de referencia (Cierre del Acta)</strong></summary>

![Cierre y Observaciones finales del Acta](./docs/manual/screenshots/054_acta_cierre.png)

</details>

---

#### 5.4.6. Firmar Actas y Visualizarlas

Para validar que los asistentes leyeron el acta realizada está el botón **✍️ Firmar**; para ver el acta puede presionar el botón **📂 Abrir**, lo que desplegará todo el detalle del acta; el botón **✏️** solo lo verán aquellos asignados como *Owner* o como *Tomador de Notas* en la lista de asistentes.

<details>
<summary><strong>Ver capturas de referencia (Firmar y Ver Actas)</strong></summary>

![Visualizar Acta](./docs/manual/screenshots/054_acta_ver_1.png)
![Firmar Acta](./docs/manual/screenshots/054_acta_ver_2.png)

</details>

---

### 5.5. Acuerdos y Compromisos

Los acuerdos y compromisos pueden generar tareas con responsables concretos y fechas concretas para su cumplimiento; eso que se genera durante la reunión luego se puede concretar con evidencias dentro de la misma acta de reunión. Para ello vamos a **📂 Abrir** el acta y nos desplazaremos a la sección "**Acuerdos y Compromisos**": si una de las tareas tiene asignado un responsable, ese responsable puede dejar evidencia y cambiar el estado de la tarea.

Al hacer clic en el botón **📝 Actualizar Estado / Entregar Evidencia**, en **Estado de la Tarea** podremos cambiar entre *Abierta*, *En Progreso*, *Cumplida* y *Cancelada*. En **Evidencia / Respaldo (URL o Detalle)** podemos pegar una URL de respaldo en la nube (*recuerde configurarla como visible para cualquiera que tenga el enlace*).

<details>
<summary><strong>Ver capturas de referencia (Acuerdos y Compromisos)</strong></summary>

![Acuerdos y Compromisos 1](./docs/manual/screenshots/054_acta_tarea_1.png)
![Acuerdos y Compromisos 2](./docs/manual/screenshots/054_acta_tarea_2.png)
![Acuerdos y Compromisos 3](./docs/manual/screenshots/054_acta_tarea_3.png)

</details>

---

### 5.6. Eliminar Actas

*¿Se pueden eliminar las actas?* La respuesta para la mayoría de los usuarios es **NO**, salvo en casos de error concretos: únicamente el administrador del sitio tiene permiso para borrar un acta, motivo por el cual se recomienda asignar ese rol a una sola persona.

<details>
<summary><strong>Ver capturas de referencia (Eliminar Actas)</strong></summary>

![Eliminar Acta](./docs/manual/screenshots/054_acta_eliminar.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 6. Tesorería y Libro Financiero Digital

El sistema de tesorería está diseñado usando como referencia el libro de control financiero institucional de la AGSCh y contiene las mismas funciones y otras adicionales que le pueden ser útiles a su grupo. La subpestaña **[Libro](#61-libro-de-control-financiero)** permite registrar todos los movimientos financieros del grupo, ingresos y egresos, y adjuntar comprobantes para que queden almacenados.

![Panel de Tesorería y Balance](./docs/manual/screenshots/06_tesoreria_general.png)

*Figura 6.1: Vista general de tesorería con balances y estados de cuenta.*

---

La subpestaña **[Rendiciones](#62-rendiciones-de-gastos)** nos permitirá generar rendiciones del año o del período requerido y tenerlas a la mano para presentarlas ante quien corresponda.

![Panel de Rendiciones](./docs/manual/screenshots/06_rendiciones.png)

*Figura 6.2: Vista general de las rendiciones generadas.*

---

La última subpestaña, **[Recaudaciones](#63-gestión-de-recaudaciones-cuotas-rifas-y-campamentos)**, es para esos momentos donde se junta el dinero de pagos de campamentos o de eventos concretos, para llevar la cuenta de quién ha pagado y tener los comprobantes de esos pagos en un lugar centralizado; es por su funcionamiento que está dividida por unidades o por grupo, ya que muchas veces es solo una unidad la que hace una recaudación para algo concreto.

![Panel de Recaudaciones](./docs/manual/screenshots/06_recaudaciones.png)

*Figura 6.3: Vista general de las recaudaciones generadas.*

---

### 6.1. Libro de Control Financiero

Primero revisemos el funcionamiento del Libro de Control Financiero.

En la subpestaña **LIBRO** veremos el **Saldo Anterior** (lo que viene de la suma de ingresos y egresos anteriores), los **Ingresos Mes** (todo lo que se ha ingresado en el registro durante el mes o periodo seleccionado), los **Egresos Mes** (todo lo que ha salido por gastos y compras durante el periodo seleccionado) y el **Saldo Final** (lo que queda de juntar Ingresos y Egresos en el periodo seleccionado).

![Libro de Control Financiero Números Totales](./docs/manual/screenshots/061_saldos.png)

Más abajo veremos la sección de filtros, donde podremos filtrar por **Año**, **Mes** y **Unidades**; por defecto siempre nos mostrará el mes en el que se ingresa y a todo el grupo.

![Libro de Control Financiero Filtros de Búsqueda](./docs/manual/screenshots/061_filtros.png)

Todos los movimientos se imputan estrictamente a uno de los 6 ítems oficiales:
1. **Administrativo**: Gastos de oficina, papelería, internet de sede, artículos de aseo.
2. **Operativo**: Cuotas anuales de registro distrital y nacional (AGSCh).
3. **Programa**: Insumos para actividades de sábado, pasajes de excursiones, arriendo de predios de campamento.
4. **Proyecto**: Fondos concursables, campañas económicas, venta de calendarios, bingos y rifas.
5. **Infraestructura**: Adquisición y mantención de carpas, toldos, herramientas de pionerismo y reparaciones de sede.
6. **Endeudamiento**: Amortización de deudas contraídas y préstamos internos transitorios.

#### 6.1.1. Emitir Vale Por

El Vale Por es un documento que nos permite registrar algunos tipos de gastos menores, lo que se conoce como gastos de caja chica; un vale por en ningún caso debería superar un monto total de $20.000.- y nos puede servir, por ejemplo, para detallar gastos como compra de pan, pago de pasajes en transporte urbano, compras de cosas pequeñas en las que se puede haber perdido la boleta, etc.

La aplicación permite emitir un Vale Por generando un documento archivable con un número de documento que puede ser asociado a los gastos dentro de las cuentas del grupo; para ello hacemos clic en **🖨️ EMITIR VALE POR**.

En la ventana que se despliega completamos los siguientes campos:
- **PAGADO A** o **RECIBIDO DE**: nombre de la persona o institución (ej.: *Dueño del lugar de campamento*).
- **FECHA**: día en que se efectuó o recibió el pago.
- **FORMA DE PAGO**: *efectivo*, *transferencia*, *depósito* o *documento*.
- **NÚMERO DE TRANSACCIÓN o DOCUMENTO**: opcional; útil para registrar el número de comprobante de una transferencia.
- **REGISTRADO POR**: campo invariable que indica siempre al usuario que lo genera.
- **UNIDAD ASOCIADA**: indica a qué unidad corresponde el gasto o ingreso, clave para los filtros posteriores.
- **Detalle del comprobante** (hasta 4 líneas):
  - **ÍTEM**: clasificación oficial de la AGSCh para los gastos e ingresos.
  - **DESCRIPCIÓN DEL CONCEPTO**: detalle de en qué se gastó (ej.: *"Pan del día XX-XX-XXXX"*).
  - **MONTO**: valor en pesos escrito con números para que el sistema lo sume o reste.

Finalmente presionamos el botón **🖨️ EMITIR VALE POR**.

**¿Se pueden editar o eliminar los Vales Por?** Solo pueden hacerlo el administrador del sitio, la persona que lo generó y/o la tesorera o tesorero del grupo (pasando el mouse sobre la fila y usando **✏️** para editar o **🗑️** para eliminar; para ver el documento, clic en **📄**).

<details>
<summary><strong>Ver capturas de referencia (Emitir, Ver y Editar Vale Por)</strong></summary>

![Emitir Vale por](./docs/manual/screenshots/0611_vale_por_0.png)
![Formulario Vale por](./docs/manual/screenshots/0611_vale_por_1.png)
![Vale por Completado](./docs/manual/screenshots/0611_vale_por_2.png)

Para ver el vale por hacemos clic en el ícono del Documento **📄**.

![Ver el Vale por](./docs/manual/screenshots/0611_vale_por_3.png)
![Vale por](./docs/manual/screenshots/0611_vale_por_4.png)

Para editarlo o eliminarlo pasamos el mouse sobre la fila y presionamos **✏️** o **🗑️**.

![Editar o Eliminar el Vale por](./docs/manual/screenshots/0611_vale_por_5.png)

</details>

---

#### 6.1.2. Registrar Movimiento

La aplicación no hace magia, requiere que se le provea de información como suministro para que sea visible y transparente para todos. En el caso de la tesorería necesitamos indicar cada ingreso y egreso que se haga en las arcas del grupo para que se mantenga al día; si, por ejemplo, realizamos una visita para evaluar un lugar de campamento debemos rendir cada gasto generado con las respectivas boletas y/o facturas de esos gastos.

Veamos cómo registrar un movimiento: primero hacemos clic en el botón **Registrar Movimiento**, esto abrirá una ventana donde podremos dar el detalle.

Primero la **FECHA**, indicando el día, mes y año, todo indicado con números.

Después indicamos el **Tipo de Documento**; explicaremos las opciones acá:
- *Ingreso*, para todas esas oportunidades donde se ingresa dinero pero no hay una boleta o factura de la mano;
- *Egreso*, para esos gastos donde por alguna razón extraordinaria y que no debería superar los $20.000.- no hay una boleta o factura que acompañe el gasto, por ejemplo, cuando compramos pan en el lugar de campamento y la persona no tiene boletas ya que es un acuerdo de palabra entre las partes. **¡IMPORTANTE!** ESTO SE DEBE ACOMPAÑAR DE UN **[VALE POR](#611-emitir-vale-por)**;
- *Boleta*, para los gastos que llevan una boleta;
- *Factura*, para los gastos que implican una factura;

**Número de Comprobante / boleta**: aquí colocaremos el número de boleta, factura o transferencia que aparece en el comprobante. Todo comprobante estará numerado por razones fiscales; si está usando la función **[EMITIR VALE POR](#611-emitir-vale-por)** no es necesario volver a ingresar el valor o monto, ya que el mismo fue incorporado en la contabilidad al momento de generarlo.

**Ítem Presupuestario (Glosario)**: esta es la clasificación institucional de la AGSCh para el movimiento dentro de la contabilidad; debe escoger uno adecuado a la razón por la que se hizo el movimiento de dinero.

**Descripción Detallada**: aquí debemos ser minuciosos y detallar lo más posible la razón del movimiento económico en la tesorería del grupo; esto evitará futuras confusiones cuando se haga la comisión revisora de cuentas.

**Ingreso** o **Egreso** están en cuadros separados para evitar confusiones de signos positivos o negativos; la aplicación impide que se ingresen ambos en el mismo movimiento, de esta manera mantenemos movimientos con menos errores humanos.

**Asignación de Unidad** tiene la finalidad de ayudar posteriormente al filtrado de movimientos de acuerdo a la unidad o si afecta a todo el grupo; es necesario que seleccione una de las opciones.

**Documento de Respaldo (Boleta/Factura)**: aunque se explica por sí mismo, es una de las piezas más importantes; acá adjuntamos la foto de la boleta o documento de evidencia del gasto o ingreso.

Finalmente, para almacenar el movimiento financiero presionamos el botón correspondiente.

<details>
<summary><strong>Ver capturas de referencia (Formulario Registrar Movimiento)</strong></summary>

![Registrar Movimiento](./docs/manual/screenshots/0612_movimiento_0.png)
![Formulario Registrar Movimiento Parte 1](./docs/manual/screenshots/0612_movimiento_1.png)
![Formulario Registrar Movimiento Parte 2](./docs/manual/screenshots/0612_movimiento_2.png)

</details>

---

Una vez que hayamos registrado el movimiento, este se reflejará en el desglose del sistema y podremos ver la boleta o factura presionando en el botón de documento **📄**; de la misma manera, el usuario que ingresó el movimiento, el o la tesorera y el usuario con permisos de administrador podrán editar **✏️** o eliminar **🗑️** el movimiento financiero de la aplicación.

<details>
<summary><strong>Ver capturas de referencia (Ver, Editar o Eliminar Movimiento)</strong></summary>

![Ver Documento](./docs/manual/screenshots/0612_movimiento_3.png)
![Boleta o Factura siendo visualizada](./docs/manual/screenshots/0612_movimiento_4.png)
![Editar o Eliminar Movimiento](./docs/manual/screenshots/0612_movimiento_5.png)

</details>

De esta forma, ingresando la información tendremos un libro de control financiero fácil de ver y de filtrar por unidad, por grupo o incluyéndolo todo, con los comprobantes a mano para poder hacer fácilmente las [rendiciones](#62-rendiciones-de-gastos).

![Flujo de Movimientos](./docs/manual/screenshots/0612_movimiento_6.png)

---

### 6.2. Rendiciones de Gastos

Las rendiciones consolidan el total gastado contra los fondos entregados, calculando automáticamente el saldo a reintegrar o reembolsar. Pero además sirven para poder entregar la información del estado de cuentas totales para las y los apoderados, y al distrito cuando es solicitado.

Para las rendiciones es necesario comprender la separación de unidades: si una unidad tiene gastos e ingresos, esos datos no van a ser incluidos en el **cálculo del balance anual**, ya que ese botón corresponde a los gastos de grupo. Para rendir cuentas anuales al Distrito o a las y los apoderados, el grupo debe consolidar todo (los movimientos generales del grupo más los de todas sus unidades).

Esto es intencional para mantener las cuentas de las unidades separadas de las del grupo. Si una unidad quiere traspasar fondos al grupo, debe registrar dos movimientos: un egreso desde la unidad indicando el traspaso al grupo y el ingreso correspondiente en el grupo.

Para generar una rendición vamos a hacer clic en el botón **➕ Nueva Rendición** y completaremos los datos en el formulario:

- primero el nombre de quien rinde, el **Responsable**: la aplicación normalmente pondrá ahí el nombre del usuario que presionó el botón, pero se puede editar;
- el **Cargo**, donde la aplicación pondrá el rol (guiadora, dirigente, apoderado, presidente, secretaria, etc.);
- la **Fecha Reporte**;
- el **Motivo / Actividad** de la rendición, es decir, una explicación de por qué se está generando esta rendición, por ejemplo, visita de evaluación de lugar de campamento;
- la **Unidad** que está generando esta rendición: este campo es clave para hacer el balance anual; si seleccionamos una unidad se basará en los datos ingresados para esa unidad, si seleccionamos grupo utilizará los datos ingresados al grupo;
- los **Movimientos a Rendir**: es el espacio donde seleccionamos los gastos e ingresos que aparecen en el **[Libro de Control Financiero](#612-registrar-movimiento)** y que serán los gastos e ingresos que se rendirán, entregándonos si hay un saldo a devolver o un saldo a reembolsar al que está rindiendo;
- más abajo tenemos los **montos totales**, que se explican por sí mismos; solo aclarar que el primer cuadro **MONTO A RENDIR $** está destinado al balance del año para mostrar a apoderadas, apoderados o al distrito;
- y al final del formulario los **Datos para Reembolso (Si aplica)**, en caso de que sea necesario reembolsar a la persona que está haciendo la rendición.

<details>
<summary><strong>Ver capturas de referencia (Rendiciones de Gastos)</strong></summary>

![Nueva Rendición](./docs/manual/screenshots/062_rendiciones_nueva.png)
![Formulario de rendición](./docs/manual/screenshots/062_rendiciones_formulario.png)
![Vista de Rendiciones](./docs/manual/screenshots/062_rendiciones_cuentas.png)
![Comprobante de Rendición](./docs/manual/screenshots/062_rendiciones_comprobante.png)

</details>

---

- **Fotografía de Boletas**: Desde la Aplicación, los dirigentes pueden usar la cámara de su celular para capturar el comprobante al momento de la compra en el supermercado o ferretería.
- **Figura "Vale Por"**: Para gastos de movilización local en transporte público o compras en ferias donde no se emite boleta formal, se utiliza la opción de *[Vale Por](#611-emitir-vale-por)*, especificando el concepto, monto y responsable que rinde.
- **Impresión de Planilla de Rendición**: Genera un documento con la misma disposición exigida por los auditores de distrito y la oficina nacional.

---

### 6.3. Gestión de Recaudaciones (Cuotas, Rifas y Campamentos)
- **Creación de Cobros**: El tesorero crea un evento recaudatorio indicando título, monto sugerido o fijo, fecha de inicio y fecha tope de pago.
- **Asignación**: Se define si aplica a todo el grupo o a unidades específicas. Solo aparecen los beneficiarios activos.
- **Descuentos Justificados**: Es posible aplicar descuentos (por ejemplo, beneficio de hermanos o becas socioeconómicas). **El sistema exige registrar el motivo del descuento** para asegurar la transparencia contable en asambleas.
- **Flujo de Pago por Apoderados**:
  1. El apoderado ingresa a `/panel` → **TESORERÍA** → **Recaudaciones** desde su celular.
  2. Sube la fotografía o comprobante PDF de su transferencia bancaria.
  3. El tesorero revisa el comprobante en su bandeja de entrada:
     - Si es correcto, presiona **"Aprobar"** y el saldo del beneficiario se actualiza en verde.
     - Si hay inconsistencias, presiona **"Rechazar"** y **escribe obligatoriamente el motivo** (ej: *"El monto transferido ($15.000) no coincide con la cuota fijada ($20.000)"*).
  4. El apoderado recibe una notificación inmediata para corregir y reenviar su comprobante.

<details>
<summary><strong>Ver paso a paso con capturas (Recaudaciones y Validación)</strong></summary>

Primero debemos crear la recaudación.

![Nueva Recaudación](./docs/manual/screenshots/063_recaudacion_nueva.png)

Ingresamos los datos solicitados para crear la recaudación.

![Crear Recaudación](./docs/manual/screenshots/063_recaudacion_crear.png)

Así se verá una recaudación activa: toda apoderada y apoderado podrá enviar un comprobante presionando el botón **✉️ Enviar comprobante**.

![Gestionar Recaudaciones](./docs/manual/screenshots/063_recaudacion_gestion.png)

Para enviarlo, el o la apoderada busca y selecciona a la persona que paga, indica el monto y la **fecha del comprobante**, adjunta el respaldo y presiona **ENVIAR COMPROBANTE**.

![Enviar comprobantes](./docs/manual/screenshots/063_recaudacion_enviar_comprobante.png)

Cada comprobante debe ser validado por el o la tesorera: veremos la notificación **⚠️ XX comprobante por validar**; para validar, hacemos clic en el botón **🔎 Ver Detalle**.

![Validar comprobantes](./docs/manual/screenshots/063_recaudacion_validar.png)

Luego la o el tesorero pueden aprobar o rechazar la evidencia de transferencia o pago; una notificación comunicará al usuario el estado de su comprobante.

![Aprobar o rechazar comprobantes](./docs/manual/screenshots/063_recaudacion_aprobar_rechazar.png)

Si decidimos rechazar debemos dejar indicado un motivo —por ejemplo, comprobante adjunto no corresponde, o monto en comprobante incompleto, etc.—; para ello, al presionar rechazar se abrirá una ventana que le preguntará el motivo.

![Indicar el motivo del rechazo](./docs/manual/screenshots/063_recaudacion_motivo_rechazo.png)

Ahora, si el usuario tiene algún descuento —por ejemplo, por haber participado en alguna actividad económica y la repartición le entregó un monto, o por tener alguna beca o premio, etc.— podemos colocar el monto del descuento en la recaudación.

![Aplicar descuentos](./docs/manual/screenshots/063_recaudacion_dcto.png)

</details>

---

### 6.4. Fondos Específicos de Unidad y Coherencia Grupal
- Aunque las unidades recauden fondos propios para sus proyectos (ej. venta de completos de la Tropa para su campamento de verano), **todos los dineros se registran contablemente en el libro general del grupo**.
- El sistema permite filtrar por unidad para conocer su saldo disponible real, manteniendo la cuenta bancaria comunitaria en regla y previniendo desórdenes financieros.

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 7. Ciclo de Programa de Unidad (El Núcleo Pedagógico)

El ciclo de programa es la herramienta que materializa el Método Scout en las unidades, estructurando períodos de 3 a 6 meses a través de 5 fases progresivas.

```mermaid
flowchart LR
    F1["1. Diagnóstico y Énfasis"] --> F2["2. Juego Democrático y Votación"]
    F2 --> F3["3. Calendarización"]
    F3 --> F4["4. Ejecución de Actividades"]
    F4 --> F5["5. Evaluación y Progresión"]
    F5 -.->|Nuevo Ciclo| F1
```

Dentro del ciclo hay 3 pestañas que se explican prácticamente por sí solas: la primera es el ciclo de la unidad del dirigente o guiadora, el momento y la fase en la que se encuentran del **CICLO ACTIVO**; la segunda pestaña es el **HISTORIAL** de ciclos, donde podemos revisar los ciclos anteriores de la unidad para ver en qué estaba la unidad antes de este momento; y la última pestaña es donde podemos ver en qué se encuentra el ciclo de las **OTRAS UNIDADES** de nuestro grupo.

La segunda y tercera pestaña solo nos permiten visualizar y no interactuar con esos ciclos; por supuesto que podemos hacer acciones como copiar y pegar o ver detalles de actividades, pero nada profundo porque no podemos intervenir en ciclos completados o de otras unidades.

**¡¡IMPORTANTE!!** No se puede volver atrás en una fase del ciclo: si nos faltó incorporar algo debemos eliminar el ciclo y volverlo a crear, esto porque no queremos que lo que esté consolidado sea alterado posteriormente.

### 7.1. Fase 1: Diagnóstico y Énfasis

![Gestor del Ciclo de Programa](./docs/manual/screenshots/071_ciclo_nuevo.png)

*Figura 7.1: Vista del ciclo de programa de unidad y navegación entre sus fases pedagógicas.*

- Los responsables de unidad y los jóvenes analizan la realidad de la rama.
- Se define un **Lema o Énfasis del Ciclo** (ej: *"Guardianes de la Naturaleza"* o *"Forjando la Autonomía"*), una fecha de inicio y una fecha de término.
- Se cargan los objetivos de desarrollo que se priorizarán durante el período.
- Los jóvenes proponen actividades, juegos, proyectos y excursiones que sueñan realizar.
- Cada propuesta puede redactarse libremente.
- **Regla de Avance Sin Retorno**:
  > **¡IMPORTANTE!**
  > Una vez que se confirma el avance entre fases del ciclo, el sistema consolida la etapa. Asegúrate de tener todas las actividades cargadas y acordadas antes de pasar a la fase siguiente.


Para eso vamos a hacer clic en **✨ Iniciar Nuevo Ciclo**. Se abrirá una ventana con los datos iniciales:
- **NOMBRE DEL CICLO**: una referencia rápida que le haga sentido a su unidad (se recomiendan nombres como *1° Semestre 2026*).
- **ÉNFASIS DEL CICLO**: la frase motivadora que resume el objetivo de la unidad para ese período.
- **DIAGNÓSTICO DE LA UNIDAD**: su visión sobre la situación actual de la unidad (en directa relación con la evaluación del ciclo anterior y con el énfasis).
- **FECHA ESTIMADA DE TÉRMINO**: fecha proyectada de cierre del ciclo.

Completados los datos, presionamos **🚀 Lanzar Ciclo de Programa**.

<details>
<summary><strong>Ver captura de referencia (Iniciar Nuevo Ciclo)</strong></summary>

![Iniciar nuevo Ciclo de Programa](./docs/manual/screenshots/071_ciclo_nuevo_iniciar.png)

</details>

---

Con el ciclo iniciado veremos la pantalla de la Fase 1 "**Diagnóstico y Énfasis**": en la misma tendremos los datos ingresados en la ventana de iniciar el ciclo, el **🩺 Diagnóstico de la Unidad** y más abajo estará la **LLUVIA DE IDEAS**. Para poder avanzar a la siguiente fase debemos ingresar al menos 4 ideas para el ciclo; las ideas son las actividades propuestas por los NNJ para este ciclo, y en esta primera etapa no es necesario asociarlas a una actividad concreta, solo enumerarlas para que luego puedan ser votadas en la Fase 2.

Para agregar ideas presionamos el botón **💡 Proponer Idea**, que nos mostrará la ventana para proponer una idea; muy simple: colocamos el Nombre de la idea donde dice **¿Qué Quieres Hacer?** y abajo colocamos una **Descripción** simple de la **Idea** o actividad; finalmente presionamos el botón **📤 Subir Idea** para agregar la idea a la Lluvia de ideas.

Todos los usuarios —Guiadoras, Dirigentes y NNJ— pueden agregar todas las ideas que quieran; las Guiadoras y Dirigentes pueden atribuir esa idea a algún NNJ o alguien más dentro de la unidad donde dice **👤 Atribuir Propuesta a** para darle el mérito de la idea a quien corresponda.

Luego cada tarjeta de idea contiene quién la propuso, el nombre y la descripción de la idea; estos datos quedan ahí para poder ayudar en la votación posterior del [juego democrático](#72-fase-2-juego-democrático-y-votación).

Una vez que hayamos agregado todas las ideas propuestas para el Ciclo debemos hacer la preselección: para ello simplemente hacemos clic en el botón **PRESELECCIONAR**; también podemos presionar el botón **🗑️** para *Eliminar* la idea en caso de que algo haya quedado mal escrito o tenga algún error.

Para avanzar a la siguiente Fase presionamos el botón "**⏭️ Siguiente Fase**", pero es **¡IMPORTANTE!** antes de eso haber **PRESELECCIONADO** las ideas que van a participar del juego democrático: si no presionó el botón **PRESELECCIONAR**, esas actividades no podrán participar de la votación posterior y al avanzar a la **⏭️ Siguiente Fase** ¡NO SE PUEDE VOLVER ATRÁS PARA EDITAR!.

<details>
<summary><strong>Ver capturas de referencia (Fase 1: Lluvia de Ideas y Preselección)</strong></summary>

![Ciclo de Programa Fase 1](./docs/manual/screenshots/071_ciclo_fase_1.png)
![Proponer Ideas](./docs/manual/screenshots/071_ciclo_proponer_idea.png)
![Proponer Ideas](./docs/manual/screenshots/071_ciclo_fase_1_a.png)
![Proponer Ideas](./docs/manual/screenshots/071_ciclo_fase_1_b.png)

</details>

---

### 7.2. Fase 2: Juego Democrático y Votación
- El dirigente configura las reglas de votación según la rama (por ejemplo, cada patrulla tiene 5 votos ponderados, o votación individual en Manada).
- Los beneficiarios votan democráticamente sus actividades favoritas directamente en la aplicación.
- Las actividades más votadas pasan automáticamente a la nómina de preselección.
- **Regla de Avance Sin Retorno**:
  > **¡IMPORTANTE!**
  > Una vez que se confirma el avance entre fases del ciclo, el sistema consolida la etapa. Asegúrate de tener todas las actividades cargadas y acordadas antes de pasar a la fase siguiente.

La Fase 2 **JUEGO DEMOCRÁTICO** es bastante sencilla y se explica prácticamente sola, tenemos las ideas que vienen desde la **LLUVIA DE IDEAS** en la Fase 1 y hay que votar por esas ideas, todo eso se puede hacer dentro de la misma aplicación pero quizás es poco recomendable usar siempre la misma metodología para el Juego democrático, así que le damos flexibilidad.

En la parte superior dirigentes y guiadoras pueden configurar la votación según la dinámica elegida. Por ejemplo, si realizan el clásico mercado de ideas con un presupuesto ficticio por NNJ, pueden ingresar ese monto como **máximo de votos por participante** para que "compren" sus actividades favoritas; también pueden habilitar **votos ilimitados** o **limitar la cantidad de votos por idea**, permitiendo infinidad de combinaciones.

Más abajo hay un botón que es clave, **🎲 Vincular Dinámica**. ¿Para qué sirve? Con este botón podemos vincular el juego democrático a una ficha de actividad; para poder vincularlo vamos a [Crear un Artículo](#81-creación-de-contenidos-y-taxonomías) y lo clasificaremos como **Juego Democrático**. Con ello, cada vez que creemos un juego democrático lo tendremos almacenado dentro de la aplicación e iremos acumulando un gran historial de actividades para simplificarnos la vida en el futuro, tanto a nosotros como a otras unidades dentro de nuestro grupo, y como las actividades son exportables también tendremos a nuestra disposición actividades que otros grupos hayan creado en sus propias aplicaciones.

Finalmente tenemos los votos: como dijimos antes, los usuarios con perfil de NNJ pueden votar directamente acá o la guiadora y dirigente pueden usarlo para transparentarle a su unidad la votación en un futuro. En cuanto a los votos es **importante** también indicar que los usuarios con roles de dirigente o guiadora siempre tendrán votos ilimitados, y esto está pensado para que puedan simplemente traspasar la votación de los NNJ en el juego democrático.

Cuando la votación está terminada avanzamos a la **⏭️ Siguiente Fase**.

<details>
<summary><strong>Ver capturas de referencia (Fase 2: Juego Democrático)</strong></summary>

![Ciclo de Programa Fase 2](./docs/manual/screenshots/072_ciclo_fase_2.png)
![Vincular Juego Democrático](./docs/manual/screenshots/072_ciclo_vincular_juego_democratico.png)
![Juego Democrático Vinculado e ideas votadas](./docs/manual/screenshots/072_ciclo_vincular_juego_democratico_2.png)
![Ciclo de Programa Fase 2 siguiente fase](./docs/manual/screenshots/072_ciclo_fase_2_siguiente.png)

</details>

---


### 7.3. Fase 3: Calendarización
- **El Calendario Visual**: Las actividades seleccionadas se distribuyen en los sábados del ciclo, asignando horarios y responsables.
- **Códigos de Color**: El calendario distingue con claridad actividades propias de unidad y **actividades grupales o distritales** programadas mediante [actas](#544-acuerdos-y-tareas) (ej: Aniversario del Grupo o San Jorge).
- **Regla de Avance Sin Retorno**:
  > **¡IMPORTANTE!**
  > Una vez que se confirma el avance entre fases del ciclo, el sistema consolida la etapa. Asegúrate de tener todas las actividades cargadas y acordadas antes de pasar a la fase siguiente.

La **Fase 3** es la calendarización de las ideas votadas: con una interfaz muy simple tenemos a la izquierda las ideas **Resultados de Votación** con sus nombres ordenados desde la más votada a la menos votada; a la derecha tenemos un calendario. En la imagen de ejemplo vemos que ese calendario tiene un punto azul (bandada) marcado en el día 21: este punto corresponde a la salida que creamos en [Crear Salida](#212-crear-salida-o-campamento) y, como está creada, ya aparece en el calendario. Más abajo del calendario vemos el **Calendario Detallado del Ciclo**; de la misma manera, si se programó una actividad grupal mediante un acta, también aparecerá en el calendario marcada con rojo.

![Visión General de la calendarización](./docs/manual/screenshots/073_calendarizacion_gral.png)
![Visión General de la calendarización](./docs/manual/screenshots/073_calendarizacion_gral_2.png)

Calendarizar es muy sencillo: simplemente presionamos el botón **AGENDAR** al lado de la idea, seleccionamos la fecha de **¿Cuándo se Realizará?** y finalmente presionamos el botón **✅ Aprobar y Agendar** para establecer la fecha de la actividad; cuando se haya completado se marcará un punto en el calendario en la fecha que se seleccionó y la idea desaparecerá de los **Resultados de Votación**.

En el ejemplo de las imágenes calendarizamos las actividades en días cercanos para que se apreciara la diferencia en el calendario: hay 3 actividades el día 28 y una el día 5, y en el calendario en esas fechas hay 3 puntos para el día 28 y un punto para el día 5, además de la actividad que programamos antes en [Crear Salida](#212-crear-salida-o-campamento) que aparece con un punto el día 21.

**Vincular** la idea a una ficha es el último paso del calendario y lo que convertirá la idea en una actividad scout real con objetivos educativos, objetivos generales y un propósito para el juego en sí mismo. Cada idea calendarizada ahora tiene un mensaje que dice **FALTA FICHA** *VINCULAR* y esto nos permite crear o asociar la idea con una actividad dentro de los [artículos del sitio](#8-banco-de-actividades-técnicas-y-recursos-blog-educativo); es el mismo concepto que explicamos con *🎲 Vincular Dinámica* en el [paso anterior](#72-fase-2-juego-democrático-y-votación). Si equivocamos la fecha simplemente presionamos el botón **DESAGENDAR**.

Una vez que estén todas las ideas relacionadas con actividades concretas que tengan objetivos educativos podremos avanzar a la **⏭️ Siguiente Fase**.

<details>
<summary><strong>Ver capturas de referencia (Fase 3: Calendarización y Vinculación)</strong></summary>

![Calendarización Agendar Idea](./docs/manual/screenshots/073_calendarizacion_agendar.png)
![Calendarización Calendario de ideas](./docs/manual/screenshots/073_calendarizacion_calendario.png)
![Calendarización Calendario de ideas](./docs/manual/screenshots/073_calendarizacion_calendario_2.png)
![Calendarización Vincular ideas a actividad](./docs/manual/screenshots/073_calendarizacion_vincular_1.png)
![Calendarización Vincular ideas a actividad](./docs/manual/screenshots/073_calendarizacion_vincular_2.png)
![Calendarización Actividad Planificada](./docs/manual/screenshots/073_calendarizacion_planificada.png)

</details>

---

### 7.4. Fase 4: Ejecución de Actividades
- **Flexibilidad ante Imprevistos**: Si un sábado llueve o surge un evento imprevisto, el dirigente puede reorganizar actividades en el calendario o incorporar compromisos aprobados en actas de consejo de unidad sin romper la estructura pedagógica.
- **Evaluación de Actividades**: Guarda la opinión de los dirigentes y guiadoras de la unidad sobre la actividad de forma simple: qué funcionó, qué no funcionó, qué mejorar, etc.
- **Calificar**: Permite a los NNJ poner una nota y dejar su opinión sobre la actividad.
- **Control de Asistencia**: Permite llevar la asistencia a las actividades y, cuando un NNJ tiene asistencia, puede autoevaluar los objetivos educativos de esa actividad en la fase 5.
- **Escribir en la Bitácora**: Se puede agregar la experiencia de esa actividad en el [Diario de Vuelo / Libro de Mowha / Tally / Bitácora](#9-libro-de-mowha--tally-y-bitácoras-juveniles) de la unidad con fotos y anécdotas.
- **Regla de Avance Sin Retorno**:
  > **¡IMPORTANTE!**
  > Una vez que se confirma el avance entre fases del ciclo, el sistema consolida la etapa. Asegúrate de tener todas las actividades cargadas y acordadas antes de pasar a la fase siguiente.

![Ejecución de Actividades - Vista Guiadoras y Dirigentes](./docs/manual/screenshots/074_ejecucion_dirigentes.png)
![Ejecución de Actividades - Vista NNJ](./docs/manual/screenshots/074_ejecucion_nnj.png)

Veamos el detalle de los botones de la **Fase 4**: lo primero es que vemos un listado con las actividades ordenadas por fecha y que se pueden **MOVER** y cambiar de fecha para los casos en los que sea necesario. **Mover** una actividad cuando no fue ejecutada en X día es importante porque en la Fase 5 el NNJ podrá evaluar los objetivos educativos que cumplió y el sistema le mostrará cuáles son los objetivos educativos que se trabajaron durante este ciclo.

El botón **🆕 Nueva Actividad** permite agregar una actividad al ciclo; hay momentos en que la planificación hecha por las y los NNJ no alcanza a cubrir todo el día, por lo que es necesario agregar otras actividades: con este botón podemos agregar actividades desde los [artículos](#81-creación-de-contenidos-y-taxonomías) para que queden asociadas también a los objetivos educativos.

**📝 Evaluar** permite que dirigentes y guiadoras hagan observaciones a la actividad para la mejora de la misma en el futuro: responde la pregunta *¿Cómo resultó "Parque"?* o haz un **Resumen y Observaciones** de la actividad. Mientras que **👥 Asistencia** permite indicar qué NNJ participó de la actividad; con esto las y los NNJ podrán después evaluar los objetivos educativos de esa actividad.

**Escribir en la Bitácora** (Diario de Vuelo, Libro de Mowha, Tally o Bitácora) permite llevar la historia de la unidad desde la visión de las y los NNJ a través del tiempo y, aunque menos romántico que un libro físico (que también se puede llevar en paralelo), tiene varios beneficios como facilitar el acceso a todas y todos y evitar que el libro se pueda perder por variadas razones; esta bitácora siempre permanecerá en la aplicación mientras el servidor exista, además de llevarlo a una realidad más cercana a las presentes generaciones de NNJ.

**⭐ Calificar** es un botón que solo ven los y las NNJ; sirve para que puedan dar su opinión personal de forma simple sobre cómo sintieron que estuvo la actividad y con sus palabras (buena, mala, me gustó, no me gustó aquello). Esa evaluación luego se mostrará en la página de esa actividad junto con la calificación de 1 a 7 que le pongan.

<details>
<summary><strong>Ver paso a paso con capturas (Fase 4: Ejecución de Actividades)</strong></summary>

Las actividades se pueden cambiar de fecha en caso de ser necesario: solo selecciona la nueva fecha y presiona el botón **✅ Confirmar Nueva Fecha**.

![Mover Actividad](./docs/manual/screenshots/074_ejecucion_mover_actividad.png)

Para agregar una nueva actividad completa los datos del formulario: **Título** para el nombre de la actividad, una **Descripción** breve que sea simple sobre la actividad, la **Fecha de Ejecución** para ver dónde se ubica la actividad en el calendario y finalmente vincúlala con un artículo ya creado; para agregarla presiona el botón **✨ Crear Actividad**.

![Nueva Actividad](./docs/manual/screenshots/074_ejecucion_nueva_actividad.png)

Evalúa la actividad como guiadora o dirigente para hacer comentarios a futuro de la misma y mejorarla.

![Evaluar Actividad](./docs/manual/screenshots/074_ejecucion_evaluar.png)

Para llevar la asistencia es sencillo: simplemente seleccionamos a los NNJ de nuestra unidad que estén registrados en la aplicación y que hayan participado de la actividad, y luego presionamos en **💾 Guardar Asistencia**.

![Control de asistencia](./docs/manual/screenshots/074_ejecucion_asistencia.png)

Al ingresar desde una actividad, la aplicación completará varios campos automáticamente como se muestra en la imagen (el nombre, la fecha, una parte base del relato); todos se pueden modificar y editar de acuerdo con lo que estime quien escribe. El botón de visibilidad permite que lo vean todos o que solo lo vean las y los NNJ (aunque el usuario administrador siempre puede verlos por temas de seguridad).

![Escribir en el Diario de Vuelo](./docs/manual/screenshots/074_ejecucion_bitacora.png)

Simplemente las y los NNJ pueden solo dejar su nota o agregar igualmente un comentario; lo pueden publicar con su nombre o de forma anónima (si lo publican anónimamente, de todas maneras dirá, por ejemplo, "una golondrina — XX Fecha" en la página de la actividad).

![Calificar actividad](./docs/manual/screenshots/074_ejecucion_resena.png)

</details>

---

### 7.5. Fase 5: Evaluación y Progresión
- **Evaluación de Progresión Personal**: Guiadoras y Dirigentes pueden evaluar la [progresión](#10-progresión-personal-evaluación-de-progresión-y-especialidades) de las y los NNJ en esta fase; los NNJ pueden hacer su [autoevaluación de los Objetivos Educativos](#102-autoevaluación-de-objetivos-educativos-escala-1-al-8) que vivieron.
- **Evaluación del Ciclo**: Los dirigentes y guiadoras pueden escribir la evaluación del ciclo y su énfasis para poder comenzar el siguiente ciclo.
- **Resumen del Ciclo**: Al final hay un pequeño resumen de lo que fue el ciclo en general.
- **Regla de Avance Sin Retorno**:
  > **¡IMPORTANTE!**
  > Una vez que se confirma el avance entre fases del ciclo, el sistema consolida la etapa. Asegúrate de tener todas las actividades cargadas y acordadas antes de pasar a la fase siguiente.

![Evaluación del Ciclo](./docs/manual/screenshots/075_evaluacion_1.png)

La **Fase 5** "Evaluación y Progresión" es la fase final del ciclo: en ella dirigentes, guiadoras, apoderados y NNJ pueden evaluar los objetivos educativos de cada NNJ; las y los NNJ pueden evaluar sus propios objetivos por cada actividad realizada (en el caso de los apoderados, su evaluación se realiza desde la pestaña **[Progresión](#102-autoevaluación-de-objetivos-educativos-escala-1-al-8)**, y si aún no la completan, el radar replica el valor del equipo dirigente para que el NNJ no se sienta mal). Además veremos la evaluación sobre cómo resultó cada actividad, la evaluación del Énfasis y la evaluación general del ciclo; más abajo, un resumen de qué objetivos y actividades se realizaron.

Para evaluar los **OBJETIVOS EDUCATIVOS**, guiadoras y dirigentes verán una tarjeta por cada NNJ con los nombres de las actividades; al hacer clic se abrirá una ventana donde pueden evaluar en una escala de 1 a 8 cuánto ese NNJ cumplió con el objetivo, pudiendo revisar la descripción de la actividad y la frase "¿Cómo se cumple?" de esa actividad para efectos de orientación.

Para **EVALUAR EL ÉNFASIS**, dirigentes y guiadoras simplemente deben escribir la evaluación de los NNJ en el cuadro.

Para **EVALUAR EL CICLO**, igual que el anterior, escriben la evaluación del ciclo de los NNJ en el cuadro que corresponde.

Una vez completadas las evaluaciones presionamos el botón **GUARDAR EVALUACIONES CUALITATIVAS** y luego podemos presionar el botón **🔒 Cerrar Ciclo Oficialmente**.

<details>
<summary><strong>Ver capturas de referencia (Fase 5: Evaluación y Radar de Progresión)</strong></summary>

![Evaluación del Ciclo - Vista 2](./docs/manual/screenshots/075_evaluacion_1a.png)
![Evaluación del Ciclo - Vista 3](./docs/manual/screenshots/075_evaluacion_2.png)
![Evaluación del Ciclo - Vista 4](./docs/manual/screenshots/075_evaluacion_3.png)

Evaluar en escala de 1 a 8 para todos los usuarios es la misma pantalla; toda evaluación se ubica posteriormente en el radar de cada usuario.

![Evaluación de Objetivos Educativos](./docs/manual/screenshots/075_evaluacion_obj.png)

Cada NNJ tiene su propio radar de progresión; los números son un promedio de los objetivos trabajados durante el ciclo. Como se ve en la imagen, los números de dirigentes/guiadoras y apoderados son los mismos: esto es intencional; en el ejemplo el o la apoderada no evaluó el cumplimiento de objetivos de su NNJ y, para evitar que el NNJ se sienta mal por ello, el número se repite; en caso de que sí lo haya hecho, el número se mostrará diferente. Adicionalmente, esa evaluación del apoderado no se hace en la pestaña ciclo, sino en la pestaña progresión para ellos, ya que el apoderado no necesariamente sabrá cómo se comportó su NNJ durante una actividad.

![Radar de Progresión](./docs/manual/screenshots/075_evaluacion_radar.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 8. Banco de Actividades, Técnicas y Recursos (Blog Educativo)

El eje central de la aplicación, el motor que lo hace funcionar todo, son los artículos del blog: esta es la base de conocimiento de su grupo en cuanto a actividades, técnicas, talleres, historia, etc. Aquí se pueden crear las fichas de actividades que se vinculan en el [Ciclo](#7-ciclo-de-programa-de-unidad-el-núcleo-pedagógico).

![Banco de Recursos y Blog](./docs/manual/screenshots/08_banco_actividades_blog.png)
*Figura 8.1: Repositorio público e interoperable de actividades scouts.*

El blog no es solo un portal de noticias, sino un banco de recursos pedagógicos para planificar el programa de sábado a sábado.

### 8.1. Creación de Contenidos y Taxonomías

Crear un artículo y editarlo tienen el mismo formulario. Lo más importante es la clasificación de categoría: si seleccionamos "Actividad" aparecerán muchos más campos en el formulario; cada campo en el formulario se debe completar, aunque **no son obligatorios**, ya que utilizarlos facilitará encontrar el artículo a los usuarios y con ello será más fácil poder vincularlos posteriormente.

Como el tipo de artículo más importante es el clasificado como actividad, lo veremos en detalle y con ejemplos a continuación. Primero, los campos básicos:
- **TÍTULO DEL ARTÍCULO**: nombre de la actividad o publicación.
- **DESCRIPCIÓN**: contenido principal o desarrollo paso a paso de la actividad.
- **DESCARGAS**: espacio para adjuntar anexos útiles (como listas, plantillas o mapas).

**IMAGEN DESTACADA**: aunque en la descripción también se pueden insertar fotos, esta será la portada principal. Conviene usar un archivo **CUADRADO** de 600 × 600 px en formato `.webp` y lo más liviano posible para acelerar la carga del sitio. Además, la plataforma permite alojarla en el propio servidor o de forma externa (si usas Vercel y Supabase en plan gratuito, almacénala siempre externamente). Acá abajo te dejamos algunas herramientas web para optimizarla y usar GitHub como CDN:

- [ILoveImg](https://www.iloveimg.com/es): tiene herramientas para cambiar formatos, tamaños y comprimir imágenes.
- [GitHub as a CDN](https://gaac.vercel.app/): con esta herramienta puedes usar tu cuenta de GitHub para almacenar las imágenes de tu aplicación.
- [Convertio](https://convertio.co/es/): es una página donde puedes cambiar formatos; acá puedes pasar la imagen a formato `.webp`.

Las **CATEGORÍAS** tienen categorías padre y categorías hijo: si seleccionas una categoría padre como "ACTIVIDADES", "HISTORIA" o "TÉCNICAS" debes seleccionar una categoría hijo; para "ACTIVIDADES" deberías elegir una entre "DINÁMICAS", "JUEGOS", "JUEGOS DEMOCRÁTICOS", "JUEGOS NOCTURNOS" o "TALLERES"; dependiendo de la categoría que elijas pueden aparecer campos adicionales que debes completar.

Las **ETIQUETAS** son una forma de clasificación y agrupación libre: por ejemplo, para actividades con globos puedes poner "Globos" ahí y luego, si haces clic en el enlace dentro del artículo, podrás ir a una página donde estén todos los artículos que tengan la etiqueta Globos.

**[IMPORTAR ACTIVIDAD EXTERNA](#83-interoperabilidad-compartir-entre-grupos-y-distritos)** hace justamente lo que dice: con este botón puedes importar actividades desde otras páginas que usen esta aplicación como base; también puedes importar actividades de otras páginas, pero vas a tener que completar varios de los campos y básicamente lo que funcionaría en esos casos sería el título y la descripción.

![Formulario de Creación de Actividades](./docs/manual/screenshots/081_creador_articulos_formulario.png)
*Figura 8.2: Editor de actividades con selección multi-categoría y objetivos educativos.*

- **Categorías Estructuradas**:
  - *Actividades*: Dinámicas, Juegos, Juegos Democráticos, Juegos Nocturnos, Talleres.
  - *Administrativo*: Apoderados, Información.
  - *Ciudadanía*.
  - *Historia*: Biografías, Historia Scout, Historias Scouts.
  - *Reflexión*.
  - *Técnicas*: Animación, Cabuyería, Campismo, Claves y Pistas, Cocina, Pionerismo, Primeros Auxilios.
- **Metadatos para Actividades (Recomendados)** *(seleccionar al menos una Unidad y un Área de Desarrollo es necesario para desplegar los Objetivos Educativos)*:
  - *Unidades*: Bandada, Manada, Compañía, Tropa, Avanzada, Clan.
  - *Áreas de Desarrollo*: Afectividad, Carácter, Corporalidad, Creatividad, Espiritualidad, Sociabilidad.
  - *Lugar*:
    - *Exterior*:
      - *Campo Abierto*: Bosque, Cerro, Río, Montaña.
      - *Campo Delimitado*: Cancha, Piscina.
    - *Interior*: Bus, Gimnasio, Sala, Salón.

<details>
<summary><strong>Ver detalles y captura (Unidades, Áreas de Desarrollo y Lugar)</strong></summary>

Los metadatos sirven para muchas cosas; la más evidente, además de la clasificación, es que permiten agrupar las actividades por similitud: si luego en el artículo hacemos clic, por ejemplo, en la unidad, vamos a ir a una página que agrupa todas las actividades para esa unidad; lo mismo para las áreas de desarrollo, el lugar, etc.

Acá debemos clasificar la actividad: ¿qué **UNIDADES** pueden hacer esta actividad?, ¿a qué **ÁREAS DE DESARROLLO** corresponde esta actividad? (esto luego se enlaza con los objetivos educativos que se pueden seleccionar), ¿en qué **LUGAR** es mejor hacer la actividad? y finalmente una **justificación** sobre por qué se eligen esas áreas de desarrollo.

![Ficha de Actividad](./docs/manual/screenshots/081_creador_ficha_actividad_1.png)

</details>

---

- *Objetivos Generales*: indica con qué objetivo general se relaciona esta actividad, por ejemplo: Trabajo en equipo, Estimular el Liderazgo, Desarrollar la Motricidad, etc.
- *Materiales*: detalla los materiales que se utilizarán en la actividad.
- *Duración*: estimada (ej: 20 minutos) u óptima para el desarrollo de la actividad; esto se basa en números predefinidos a intervalos de 5 minutos.
- *Cantidad de participantes*: mínima para desarrollar la actividad; esto es importante, considera siempre la cantidad mínima necesaria para que la actividad funcione.

<details>
<summary><strong>Ver detalles y captura (Objetivos Generales, Materiales y Duración)</strong></summary>

Los **Objetivos Generales** se enlazan entre sí, por lo que es recomendable usar siempre los mismos conceptos (obviamente que tengan relación con la actividad); esos objetivos (los que ya se hayan ingresado) se muestran en una lista para facilitar que se autocompleten.

Los **Materiales** se vinculan de la misma forma que los objetivos generales, y se muestran en la medida que escribes con los que ya tengas ingresados en la aplicación.

La **Duración** y la **Cantidad de Participantes** son listas estructuradas para que sea fácil vincular la actividad con las ya existentes.

![Ficha de Actividad](./docs/manual/screenshots/081_creador_ficha_actividad_2.png)

</details>

---

- **Variaciones** de la actividad: por ejemplo, para una pelea de pañolines una variación puede ser hacerla con los ojos vendados o hacerlo cruzándose rápidamente, etc.
- **Recomendaciones** de seguridad para que la actividad sea lo más segura posible para las y los NNJ: por ejemplo, si hay que correr, una recomendación puede ser que el terreno sea parejo y sin variaciones que puedan generar caídas.

<details>
<summary><strong>Ver captura de referencia (Variaciones y Recomendaciones)</strong></summary>

![Ficha de Actividad](./docs/manual/screenshots/081_creador_ficha_actividad_3.png)

</details>

---

- **Objetivos Educativos**: para poder visualizar los objetivos educativos primero debemos haber seleccionado al menos una *unidad* y un *área de desarrollo*; cuando los hayamos seleccionado podremos ver el listado de objetivos educativos completo para la o las unidades seleccionadas en la o las áreas de desarrollo seleccionadas.
- *¿Cómo se Cumple?*: es un cuadro de texto donde se puede indicar a las y los NNJ cómo se cumple ese objetivo educativo dentro de la actividad, por ejemplo, corriendo con entusiasmo y sin discriminar a las y los demás.

<details>
<summary><strong>Ver detalles y capturas (Objetivos Educativos y "¿Cómo se Cumple?")</strong></summary>

Cuando seleccionamos al menos una unidad y un área de desarrollo podremos visualizar los objetivos educativos correspondientes a la unidad.

![Ficha de Actividad - Objetivos Educativos](./docs/manual/screenshots/081_creador_ficha_actividad_4.png)

En la tarjeta del objetivo veremos primero arriba con letras en mayúsculas el **OBJETIVO TERMINAL**; más abajo cada tarjeta contiene el **objetivo educativo**, la **Unidad** a la que pertenece, el **área de desarrollo** del objetivo educativo y el **rango etario** al que pertenece ese objetivo.

![Ficha de Actividad - Objetivos Educativos](./docs/manual/screenshots/081_creador_ficha_actividad_4a.png)

Al seleccionar un **objetivo educativo**, se despliega abajo la casilla **¿Cómo se Cumple?** para explicar en lenguaje cercano qué deben hacer las y los NNJ para lograrlo durante esa actividad.

![Ficha de Actividad - Objetivos Educativos](./docs/manual/screenshots/081_creador_ficha_actividad_4b.png)

</details>

---

### 8.2. Metadatos Educativos y Fichas en PDF
- **Objetivos Educativos Oficiales**: Toda actividad debe vincularse con los objetivos del catálogo oficial de la [progresión](#102-autoevaluación-de-objetivos-educativos-escala-1-al-8) y detallar el campo: **"¿Cómo se cumple en esta actividad?"**.
- **Generación de Ficha Técnica PDF**:
  - Genera un documento PDF oficial con el logo institucional del grupo estampado en el encabezado.
  - Cuenta con un selector interactivo por Rama y Área de desarrollo, garantizando que el PDF descargado solo incluya los objetivos pertinentes al momento formativo.

### 8.3. Interoperabilidad (Compartir entre Grupos y Distritos)
- Cada actividad publicada cuenta con un botón **"Compartir Ficha"**.
- Permite transferir la actividad completa (título, descripción, HTML, objetivos, materiales y tiempos) a otro grupo o distrito mediante:
  1. Enlace directo de importación remota.
  2. Paquete de datos en formato JSON estructurado.
- El sistema normaliza automáticamente objetivos, categorías y etiquetas al importarse en la plataforma receptora.

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 9. Libro de Mowha / Tally y Bitácoras Juveniles

![Libro de Mowha / Tally](./docs/manual/screenshots/09_libro_mowha_tally.png)
*Figura 9.1: Bitácora de tradiciones y registros de patrulla con privacidad de rama.*

El *Diario de Vuelo* / *Libro de Mowha* / *Tally* / *Bitácora* es el lugar donde las seisenas, patrullas, comunidades y equipos plasman sus anécdotas, crónicas de campamento, fotografías y tradiciones; adopta el nombre tradicional de cada unidad. También se pueden crear entradas directamente desde una actividad en curso en **[Fase 4: Ejecución de Actividades](#74-fase-4-ejecución-de-actividades)**.

- **Creación por Beneficiarios**: Los jóvenes pueden redactar crónicas desde sus dispositivos, agregando imágenes tomadas durante las actividades.
- **Privacidad y Mística Juvenil**:
  - Una entrada puede marcarse como **Privada de Unidad**: en este caso, queda visible solo para los integrantes de la rama y oculta para los dirigentes regulares, fomentando la intimidad de patrulla.
  - **Supervisión de Protección**: Para salvaguardar la seguridad de los menores, los administradores siempre tienen capacidad de auditoría sobre el contenido global, pero si un dirigente consulta la bitácora, las entradas marcadas como privadas permanecerán ocultas para él.

<details>
<summary><strong>Ver paso a paso con captura (Nueva entrada en Bitácora)</strong></summary>

Para escribir en el *Diario de Vuelo* / *Libro de Mowha* / *Tally* / *Bitácora* ingresamos un **Título de la aventura**, la Fecha de **¿Cuándo ocurrió?** el relato, marcamos **¿Quién lo puede ver?** (si toda la unidad o si se excluye a los adultos), el **Relato de la Historia** que será la historia que queda en el registro y las **Fotos de la Aventura** para que sea recordada.

![Ingresar Bitácora](./docs/manual/screenshots/09_bitacora_1.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 10. Progresión Personal, Evaluación de Progresión y Especialidades

En la pestaña **PROGRESIÓN** tenemos 3 subpestañas: **[MI PROGRESO](#102-autoevaluación-de-objetivos-educativos-escala-1-al-8)**, donde podemos ver la evaluación de objetivos educativos para un NNJ evaluado por 3 partes (el o la apoderada, la o el NNJ y la guiadora o el dirigente) en escala de 1 a 8; **[MIS ESPECIALIDADES](#103-módulo-de-especialidades-en-4-fases-metodológicas)**, donde los y las NNJ pueden llevar sus especialidades; y **[CEREMONIAS E HITOS](#104-ceremonias-e-hitos-de-progresión)**, donde pueden ver los hitos de su progresión, fotografías de ceremonias y las fechas y lugares de las mismas.

![Seguimiento de Progresión](./docs/manual/screenshots/10_progresion_evaluacion.png)
*Figura 10.1: Panel de progresión personal y desafíos educativos.*

### 10.1. Asignar Etapas y Celebrar Ceremonias

Para asignar una etapa de forma simple, primero seleccionamos al NNJ de la lista en la parte superior donde dice "**VER PROGRESIÓN DE:**"; luego de ello, en la esquina superior izquierda está el cuadro "**ASIGNAR ETAPA**": simplemente seleccionamos una etapa de la lista y queda asignada al NNJ.

Sin embargo, la mejor manera o la manera adecuada es presionar el botón "**ENTREGAR INSIGNIA**" para que podamos colocar información de la ceremonia; eso a su vez colocará la insignia que indiquemos en la ventana que aparece. Los otros botones son para almacenar las ceremonias de cada NNJ: Promesa y Paso a la siguiente unidad.

<details>
<summary><strong>Ver capturas de referencia (Etapas, Promesa y Paso)</strong></summary>

![Entregar Etapa](./docs/manual/screenshots/0101_progresion_etapa_1.png)
![Entregar Etapa](./docs/manual/screenshots/0101_progresion_etapa_2.png)
![Entregar Etapa](./docs/manual/screenshots/0101_progresion_etapa_3.png)
![Entregar Promesa](./docs/manual/screenshots/0101_progresion_promesa.png)
![Realizar Paso](./docs/manual/screenshots/0101_progresion_paso.png)

</details>

---

### 10.2. Autoevaluación de Objetivos Educativos (Escala 1 al 8)

- Periódicamente, cada NNJ puede ingresar a su perfil de progresión y evaluar sus desafíos educativos en una **escala cuantitativa del 1 al 8**; de la misma manera lo pueden hacer sus apoderados para hacer la misma evaluación sobre su NNJ y por supuesto que también pueden hacer lo mismo Guiadoras y Dirigentes para cada uno de los y las NNJ en su unidad:

  - `1`: Siento que no se pudo ver el objetivo.
  - `2`: Creo que la actividad algo tenía que ver con el objetivo.
  - `3`: Sentí que en momentos desarrollé este objetivo.
  - `4`: Desarrollo un tema en especial de este objetivo.
  - `5`: Participé en la actividad desarrollando este objetivo.
  - `6`: Me sentí cómodo desarrollando este objetivo y me gustó mucho.
  - `7`: Logré desarrollar este objetivo y en conjunto con mis compañeros.
  - `8`: Lo que logré en este objetivo se puede proyectar a mi vida.

Además de evaluar en escala, la guiadora y el dirigente también pueden marcar el objetivo como logrado, esto por supuesto después de una conversación con la o el apoderado y el o la NNJ; esta acción hará avanzar el progreso del área, pero no hará lo mismo con el gráfico de radar a menos que hayan hecho una evaluación en la escala de 1 a 8.

<details>
<summary><strong>Ver capturas de referencia (Autoevaluación de Objetivos)</strong></summary>

![Autoevaluación](./docs/manual/screenshots/0102_progresion_evaluacion_1.png)
![Autoevaluación](./docs/manual/screenshots/0102_progresion_evaluacion_2.png)
![Autoevaluación](./docs/manual/screenshots/0102_progresion_evaluacion_3.png)
![Autoevaluación](./docs/manual/screenshots/0102_progresion_evaluacion_4.png)

</details>

---

Esto también se relaciona con el proceso de [Evaluación del ciclo](#75-fase-5-evaluación-y-progresión), donde la plataforma genera un gráfico tipo radar sobre las 6 áreas de desarrollo (*Corporalidad, Creatividad, Carácter, Afectividad, Sociabilidad y Espiritualidad*) comparando 3 miradas:
1. **La autopercepción del joven**: Su propia autoevaluación.
2. **La mirada pedagógica del dirigente**: Calificación asignada por el equipo de unidad.
3. **La percepción familiar**: Evaluación completada por el apoderado desde el hogar.

Esta comparativa triangular permite una conversación rica y constructiva en el consejo de unidad al momento de planificar el siguiente ciclo. Al cerrar oficialmente el ciclo, los datos se archivan en el historial y la unidad queda lista para un nuevo diagnóstico.

---

### 10.3. Módulo de Especialidades en 4 Fases Metodológicas

Las especialidades también pueden ser trabajadas a través de la aplicación: en la pestaña de progresión hacemos clic en la subpestaña "**MIS ESPECIALIDADES**", ahí podremos ver el listado de NNJ de la unidad y además las tutorías de especialidades que tenga o haya tomado la guiadora y/o dirigente.

Para cualquier NNJ solo deben hacer clic en el botón **🎖️ Nueva Especialidad** para comenzar un proceso de especialidad; es un proceso que consta de 4 pasos que explicamos más abajo y que la aplicación maneja con un asistente donde deben completar la información.

¿Qué pasa con las unidades mayores? **AVANZADA** y **CLAN** en esta pestaña pueden trabajar sus proyectos personales y colectivos también con un asistente que deben ir completando en la medida que desarrollan sus proyectos; funciona relativamente similar, por lo que explicaremos acá el proceso de especialidades y dejaremos que pioneras, pioneros y caminantes exploren la aplicación para sus proyectos.

![Módulo de Especialidades](./docs/manual/screenshots/0103_progresion_especialidades_1.png)
*Figura 10.2: Las 4 fases metodológicas de una especialidad (Exploración, Planificación, Desarrollo, Reconocimiento).*

El sistema acompaña al scout en el desarrollo de sus especialidades vocacionales mediante sus 4 etapas reglamentarias:
1. **[Exploración](#1031-fase-1-de-la-especialidad-exploración)**: El participante elige un tema de interés (ej: Astronomía, Primeros Auxilios, Cocina, Fotografía).
2. **[Planificación](#1032-fase-2-de-la-especialidad-planificación)**: Se asigna un **Monitor de Especialidad** (dirigente del grupo o profesional externo de la comunidad) y se pactan los objetivos a cumplir, se diseñan tareas concretas con plazos definidos y vinculación con las actividades de campamento.
3. **[Desarrollo](#1033-fase-3-de-la-especialidad-desarrollo)**: El beneficiario demuestra prácticamente sus conocimientos ante su unidad o equipo y el monitor aprueba la entrega de la insignia.
4. **[Reconocimiento](#1034-fase-4-de-la-especialidad-reconocimiento)**: Se le entrega un diploma de certificación de la especialidad, mientras espera la ceremonia de entrega de la insignia de su unidad.

La aplicación contiene un catálogo similar al que existe para cada unidad en documentos institucionales con el listado completo de especialidades estándar, pero también permitirá hacer especialidades personalizadas para cada NNJ.

![Catálogo de Especialidades](./docs/manual/screenshots/0103_progresion_especialidades_2.png)
*Figura 10.3: Catálogo de especialidades.*

---

#### 10.3.1. Fase 1 de la Especialidad: Exploración

La o el NNJ elige un área (*Arte y Cultura*, *Deportes y Juegos*, *Ciencia y Tecnología*, *Aire Libre*, *Espiritualidad* o *Servicio*), selecciona una especialidad del catálogo (o crea una personalizada) y registra qué investigó sobre ella, pudiendo guardarla para retomar después o avanzar a la planificación.

<details>
<summary><strong>Ver paso a paso con capturas (Fase 1: Exploración)</strong></summary>

El paso 1 de la fase de exploración es para que NNJ puedan ver qué especialidades se motivan a realizar; lo primero es que elijan un área entre las 6 existentes:
- *Arte y Cultura*
- *Deportes y Juegos*
- *Ciencia y Tecnología*
- *Aire Libre*
- *Espiritualidad*
- *Servicio*

Dentro de esas áreas aparecerán diferentes especialidades en la lista de más abajo, o pueden crear su propia especialidad; cuando seleccionamos la especialidad podremos visualizar abajo la insignia propuesta por la institución.

![Fase 1 Selección de Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_1.png)
![Fase 1 Selección de Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_1a.png)

En el paso 2 las y los NNJ pueden poner qué averiguaron sobre la especialidad y tienen dos alternativas: Guardar eso para más adelante o avanzar hacia la fase de planificación. En caso de que la hayan guardado para más adelante, el progreso se guardará en la pestaña *Mis Especialidades* de él o la NNJ; esta puede ser retomada después en cualquier momento haciendo clic en la especialidad y avanzando a la siguiente fase.

Si se abre desde la pestaña de *Mis Especialidades*, el o la NNJ puede hacer modificaciones a su exploración de especialidad y guardarla, eliminarla, pausarla o pasar a la siguiente fase.

![Fase 1 Selección de Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_1b.png)
![Fase 1 Selección de Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_1c.png)
![Fase 1 Selección de Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_1d.png)

</details>

---

#### 10.3.2. Fase 2 de la Especialidad: Planificación

Se elige un tutor o monitor (del grupo o externo), se definen metas y tareas con fechas de cumplimiento —pudiendo agendar automáticamente actividades con la unidad en el [calendario del ciclo](#73-fase-3-calendarización)— y se guarda o avanza a la fase de desarrollo.

<details>
<summary><strong>Ver paso a paso con capturas (Fase 2: Planificación)</strong></summary>

La planificación es la segunda fase de la especialidad: en ella la o el NNJ elige un tutor o monitor de la especialidad, una persona que lo guíe y verifique sus pruebas; puede ser una persona del grupo o una persona externa. Si es una persona del grupo, esta persona luego la tendrá en "Mis Tutorías" para poder revisar sus pruebas.

Lo primero es que el o la NNJ decida sus metas para la especialidad: ¿para qué quiere hacer la especialidad? ¿Qué espera aprender de la especialidad? Con la meta clara podemos definir las tareas; cada tarea que se decida entre el monitor y la o el NNJ queda registrada con una fecha de cumplimiento, y las fechas se pueden modificar después en caso de ser necesario.

Dentro de las tareas está la casilla **¿Esta tarea involucra una actividad con la unidad? (Agendar al Calendario)**: si se marca esta casilla se agrega una actividad dentro del [ciclo de la unidad](#73-fase-3-calendarización) en la fecha que se seleccionó para esa tarea.

Se pueden agregar todas las tareas que se estime conveniente de acuerdo con la meta que se decidió para la especialidad. Finalmente, al igual que en la fase anterior, la planificación se puede guardar para después o se puede avanzar a la siguiente fase.

![Fase 2 Tareas de la Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_2a.png)
![Fase 2 Tareas de la Especialidad](./docs/manual/screenshots/0103_progresion_especialidades_fase_2b.png)

</details>

---

#### 10.3.3. Fase 3 de la Especialidad: Desarrollo

El Desarrollo es la Fase 3, donde la o el NNJ realizará las pruebas que acordó en la Fase de Planificación; para ello entregará la evidencia compartiendo archivos o fotografía o lo que corresponda a la prueba en cuestión.

Cada prueba puede ser reagendada a otra fecha, se le puede hacer una ficha para planificar una actividad o se le puede subir la evidencia de que la prueba fue cumplida; una vez que el monitor o tutor de la especialidad da su visto bueno a la prueba se pasa a la siguiente prueba, y así sucesivamente hasta cumplir con toda la especialidad.

<details>
<summary><strong>Ver paso a paso con capturas (Fase 3: Desarrollo y Revisión del Monitor)</strong></summary>

Subir evidencia de prueba:

![Especialidad - Fase 3](./docs/manual/screenshots/0103_progresion_especialidades_fase_3a.png)
![Especialidad - Fase 3](./docs/manual/screenshots/0103_progresion_especialidades_fase_3b.png)
![Especialidad - Fase 3](./docs/manual/screenshots/0103_progresion_especialidades_fase_3c.png)

Del lado del monitor de la especialidad, en cada avance desde que es marcado como monitor recibirá una notificación, incluida la entrega de las tareas para que pueda revisarlas.

![Especialidad - Fase 3 - Notificaciones del Monitor](./docs/manual/screenshots/0103_progresion_especialidades_fase_3d.png)

Luego, en la pestaña **MIS ESPECIALIDADES** -> **MIS TUTORÍAS**, el monitor podrá ver el mensaje pendiente de aprobación sobre la especialidad para poder revisarla y aprobarla. Para revisarla haga clic en el enlace que dejó el o la NNJ; luego puede aprobar o corregir o hacer una observación sobre la tarea para que la o el NNJ corrija y vuelva a entregar.

![Especialidad - Fase 3 - Mis Tutorías](./docs/manual/screenshots/0103_progresion_especialidades_fase_3e.png)
![Especialidad - Fase 3 - Mis Tutorías](./docs/manual/screenshots/0103_progresion_especialidades_fase_3f.png)
![Especialidad - Fase 3 - Mis Tutorías](./docs/manual/screenshots/0103_progresion_especialidades_fase_3g.png)

Cuando el monitor ha validado la tarea, la o el NNJ verá que la barra de progreso de su especialidad avanza.

![Especialidad - Fase 3 - Mis Tutorías](./docs/manual/screenshots/0103_progresion_especialidades_fase_3h.png)

Si para una tarea es necesario crear una actividad, el botón **CREAR FICHA PARA ESTA TAREA** permite crear el borrador de una actividad y luego con el botón **✏️ Editar** podemos [agregar la información necesaria](#81-creación-de-contenidos-y-taxonomías); cualquier actividad que cree un o una NNJ quedará como borrador hasta que un dirigente o guiadora apruebe su publicación. Sin embargo, crear la ficha no dará el paso de aprobación: necesitamos enviar la información de evidencia; si la evidencia era la ficha, entonces se puede colocar la URL de la ficha como evidencia, pero el comentario de Autoevaluación del o de la NNJ es vital para el progreso de la especialidad.

![Especialidad - Fase 3 - Crear Ficha para esta tarea](./docs/manual/screenshots/0103_progresion_especialidades_fase_3i.png)
![Especialidad - Fase 3 - Crear Ficha para esta tarea](./docs/manual/screenshots/0103_progresion_especialidades_fase_3j.png)

También es posible hacer correcciones a través de la aplicación, solicitando gestiones por parte del monitor a la o el NNJ; en la medida que se vaya dando el flujo, los mensajes aparecerán o desaparecerán cuando el o la NNJ haga modificaciones en las entregas.

![Especialidad - Fase 3 - Crear Ficha para esta tarea](./docs/manual/screenshots/0103_progresion_especialidades_fase_3k.png)
![Especialidad - Fase 3 - Crear Ficha para esta tarea](./docs/manual/screenshots/0103_progresion_especialidades_fase_3l.png)
![Especialidad - Fase 3 - Crear Ficha para esta tarea](./docs/manual/screenshots/0103_progresion_especialidades_fase_3m.png)

Cuando todas las tareas estén aprobadas se habilitará la última fase, la ceremonia de entrega.

</details>

---

#### 10.3.4. Fase 4 de la Especialidad: Reconocimiento

Se habilita una vez aprobadas todas las tareas: el monitor aprueba y firma digitalmente, el nuevo especialista registra su evaluación final, y el equipo de unidad ingresa la fecha de ceremonia y firma para emitir el **diploma oficial en PDF** (descargable en cualquier momento por el NNJ y sus dirigentes).

<details>
<summary><strong>Ver paso a paso con capturas (Fase 4: Firmas y Certificado PDF)</strong></summary>

![Fase 4 Validación de la Especialidad](./docs/manual/screenshots/0104_progresion_especialidades_fase_4a.png)
![Fase 4 Validación de la Especialidad](./docs/manual/screenshots/0104_progresion_especialidades_fase_4b.png)

Cuando el monitor presiona el botón **APROBAR ESPECIALIDAD Y FIRMAR**, la siguiente ventana le pedirá su firma; esta aparecerá luego en el diploma que genera la aplicación.

![Fase 4 Validación de la Especialidad - Firma](./docs/manual/screenshots/0104_progresion_especialidades_fase_4c.png)

Cuando el monitor haya firmado, el siguiente paso es del nuevo **especialista**, que simplemente debe hacer un resumen de lo que aprendió y dar una evaluación final de la especialidad y luego solicitar el reconocimiento.

![Fase 4 Validación de la Especialidad - Evaluación del Especialista](./docs/manual/screenshots/0104_progresion_especialidades_fase_4d.png)

Y con la evaluación final del nuevo especialista, el siguiente paso vuelve al monitor para entregar el Certificado.

![Fase 4 Validación de la Especialidad - Evaluación del Especialista](./docs/manual/screenshots/0104_progresion_especialidades_fase_4e.png)

Como el monitor ha aprobado la especialidad técnica, el equipo de unidad puede ingresar la fecha en la que se entregará la insignia y firmar para expedir el certificado oficial del grupo.

![Fase 4 Validación de la Especialidad - Fecha de Ceremonia](./docs/manual/screenshots/0104_progresion_especialidades_fase_4f.png)

Al poner la fecha y aprobar, lo siguiente será la firma de la guiadora o dirigente que también irá en el diploma de la especialidad.

![Fase 4 Validación de la Especialidad - Firma Dirigente o Guiadora](./docs/manual/screenshots/0104_progresion_especialidades_fase_4g.png)

Ya con eso se iniciará la descarga del PDF para que lo puedan imprimir y después tanto la o el NNJ, como sus dirigentes y guiadoras, podrán descargar el certificado.

![Fase 4 Validación de la Especialidad - Descarga del Certificado](./docs/manual/screenshots/0104_progresion_especialidades_fase_4h.png)
![Fase 4 Validación de la Especialidad - Descarga del Certificado](./docs/manual/screenshots/0104_progresion_especialidades_fase_4i.png)

Así se verá el Certificado de la Especialidad:

![Fase 4 Validación de la Especialidad - Certificado](./docs/manual/screenshots/0104_progresion_especialidades_fase_4j.png)

</details>

---

### 10.4. Ceremonias e Hitos de Progresión
- Registro formal de investiduras de etapas (ej. *Cernícalo, Halcón, Cóndor* en Tropa o *Pista, Senda, Rumbo* en Manada) y entrega de Promesas Scouts.
- Se registra la fecha exacta, lugar del campamento, dirigentes presentes, testigos de patrulla y la fotografía oficial de la ceremonia.

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 11. Inventario y Custodia de Materiales

![Gestión de Inventario](./docs/manual/screenshots/11_inventario_materiales.png)
*Figura 11.1: Inventario institucional, estado de conservación y custodia por unidad.*

El inventario funciona de forma sencilla: es una lista de artículos que se pueden crear, editar y eliminar, que almacena el estado de los objetos y dónde se encuentran ubicados. La ubicación es clave; con cada cambio o movimiento se debe registrar para que siempre se sepa en manos de quién se encuentra el objeto.

Permite llevar el inventario físico del grupo sin perder rastro de los equipos de campamento:
- **Ficha de Artículo**:
  - *Nombre del Objeto*
  - *Categoría* (Camping, Cocina, Material Didáctico, Herramientas, Uniformes, Alimentos, Otros)
  - *Cantidad*
  - *Marca*
  - *Modelo*
  - *Número de Serie*
  - *Etiqueta del Inventario*
- **Estado de Conservación**:
  - *Estado Logístico* (Disponible, En Uso, En Reparación, Baja / Perdido)
  - *Condición Física* (Nuevo, Casi Nuevo, Funcional, Deteriorado, Necesita Cambio, Roto)
  - *Asignación* (Grupal, Bandada, Manada, Compañía, Tropa, Avanzada, Clan)
- **Fotografía del Estado** (Permite agregar múltiples fotografías)
- **Garantías y Procedencia**:
  - *Origen* (Comprado, Donado)
  - *Fecha de Adquisición*
  - *Caducidad* (Alimentos)
  - *¿Tiene Garantía?* (Sí, No)
    - *Fecha Límite de Garantía*
    - *Comprobante de Compra*
- **Ubicación**: Una lista personalizable; puedes agregar nuevos lugares guardándolos al crear o editar un objeto del inventario.
- **Responsable de Custodia**: Dirigente o miembro del equipo asignado como guardalmacén del ítem (Cuadro de texto libre).

Luego, para editar o eliminar un objeto del inventario vamos al artículo y nos desplazamos hacia la derecha hacia los botones **✏️** y **🗑️** respectivamente.

<details>
<summary><strong>Ver capturas de referencia (Crear, Editar y Eliminar Artículo)</strong></summary>

![Crear Objeto de Inventario](./docs/manual/screenshots/11_inventario_crear.png)
![Editar o Eliminar Objeto de Inventario](./docs/manual/screenshots/11_inventario_editar_1.png)
![Editar o Eliminar Objeto de Inventario](./docs/manual/screenshots/11_inventario_editar_2.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 12. Planificación y Organización de Campamentos

La última pestaña del panel se llama **CAMPAMENTOS** y sirve para tratar de simplificar algunas tareas repetitivas de un campamento; en concreto, para la planificación de los menús, los cronogramas de grupo y/o de unidad, el presupuesto y las compras, las visitas a lugares de campamento, entre otras cosas.

**CAMPAMENTOS** nos permitirá acumular en un mismo lugar conocimientos sobre qué cosas funcionan y qué cosas no, nos permitirá simplificar la creación de menús y entender las porciones para con ello saber cuáles y qué cantidad de ingredientes comprar. Podemos crear recetas e ir colocando los ingredientes, establecer para cuántas personas es la receta y la aplicación hará el cálculo para saber cómo adaptar esa receta a la cantidad de personas que asiste a este o aquel campamento.

Para crear nuestro primer campamento en la aplicación vamos a la pestaña **CAMPAMENTOS** y hacemos clic en el botón **➕ Nuevo Campamento**; eso abrirá una ventana emergente donde debemos llenar los datos básicos del campamento:

- *Nombre del Campamento*: Puedes darle el nombre que quieras, pero se recomienda colocar el año para referencias posteriores.
- *Responsable de Campamento*: Debes elegir una guiadora o dirigente de la lista desplegable; para que aparezca, el dirigente o guiadora debe estar registrado en la aplicación.
- *Tipo de Campamento*: Elige una de las opciones; es más que nada para fines estadísticos posteriores de tu grupo.
- *Lugar / Destino Tentativo*: En caso de que no se tenga aún un lugar específico al momento de crearlo, coloca un área donde quieren ir para colocar después las visitas a lugares.
- *Fecha de Inicio* y *Fecha de Término*: Para calcular la cantidad de días; este es un dato crítico para todo el cálculo.
- *Asistencia Estimada*: Para calcular porciones y espacio en el bus de traslado.

Finalmente le damos al botón **COMENZAR PLANIFICACIÓN**.

![Vista General de la Pestaña Campamentos](./docs/manual/screenshots/12_campamentos_gral.png)
![Crear un nuevo campamento](./docs/manual/screenshots/12_campamentos_crear.png)

Cuando hemos creado el campamento la vista será diferente; iremos viendo y explicando cada ítem acá abajo. Lo primero son las subpestañas y la información general: arriba tenemos una *lista desplegable* con todos los campamentos creados por el grupo, podemos seleccionar cualquiera de ellos. Luego tenemos 5 subpestañas:
- *[Presupuesto](#121-presupuesto-de-campamento)*: Que tendrá los costos generales del campamento.
- *[Alimentación](#122-alimentación-de-campamento)*: Que tendrá el desglose alimentario, los ingredientes a comprar, las recetas y la asignación por día para cada comida.
- *[Transporte](#123-transporte-hacia-el-campamento)*: Donde podremos agregar cotizaciones de buses para elegir la mejor opción de traslado, con la correspondiente lista de chequeo de elementos por bus revisado.
- *[Lugar](#124-lugar-de-campamento)*: Para detallar las cotizaciones de lugares para el campamento, los costos por día por persona o por el costo total del lugar.
- *[Cronogramas](#125-cronogramas-de-campamento)*: Para colocar el cronograma grupal y/o por unidades; de esta manera sabremos los momentos de actividades grupales en caso de que existan para reservarlo en las actividades de cada unidad.

![Subpestañas de Campamentos](./docs/manual/screenshots/12_campamentos_subpestanas.png)

### 12.1. Presupuesto de Campamento

La pestaña de **📊 PRESUPUESTO** de campamento permite una mirada rápida a los costos del campamento; en la parte superior tenemos el lugar, las fechas y el responsable del campamento.

Más abajo en números grandes tenemos 4 conceptos de costos: el primero es el **costo total** del campamento, que se saca de cada una de las subpestañas mencionadas antes. El segundo es el **costo por participante**, el monto total dividido por la cantidad de personas que pagan; normalmente, por defecto la aplicación considera que los dirigentes, como voluntarios y adultos necesarios para que se pueda efectuar el campamento, no pagan, y lo mismo hace para los apoderados que vayan como voluntarios, por ejemplo, a cocinar o a apoyar en las tareas de campamento.

Lo que nos lleva al tercer cuadro de presupuesto, que siempre se muestra: cuánto saldría el campamento por persona si es que los adultos voluntarios que asisten tuvieran que pagar el campamento. El último cuadro es cuánto está aportando cada persona que paga para que puedan asistir esos voluntarios al campamento.

Más abajo tenemos el cuadro de **asistentes y exención para voluntarios**, donde podemos ajustar a la realidad la **cantidad de asistentes** y el **monto reservado para imprevistos** durante el campamento. Además está el cuadro de texto donde podemos indicar la cantidad que el grupo recaudó para asignarlo a todas y todos los NNJ; esto descontará ese valor del total del campamento. Dentro del mismo tenemos dos cuadros de check que permiten quitar la opción de que los voluntarios (por un cuadro guiadoras y dirigentes y por el otro check los apoderados) no paguen por el campamento.

Más abajo en la pestaña de **📊 PRESUPUESTO** tenemos dos cuadros: el primero es la **Distribución del Presupuesto**, que permite ver cuánto se está gastando en cada ítem en general, y el segundo es **Otros Gastos y Materiales de Campamento**, que permite especificar y detallar los gastos de imprevistos de forma rápida; esto no quita la necesidad de rendir esos gastos donde corresponde en la pestaña de **[TESORERÍA](#6-tesorería-y-libro-financiero-digital)**.

Al final tenemos el detalle de pagos individuales; acá podemos relacionar el campamento a una [Recaudación](#63-gestión-de-recaudaciones-cuotas-rifas-y-campamentos) para que puedan dejar los comprobantes y registrar los ingresos.

![Subpestaña Presupuesto](./docs/manual/screenshots/0121_campamentos_presupuesto.png)
![Subpestaña Presupuesto](./docs/manual/screenshots/0121_campamentos_presupuesto_2.png)

### 12.2. Alimentación de Campamento

La subpestaña más compleja pero al mismo tiempo la más útil es la de **🍲 ALIMENTACIÓN**; en ella tenemos el **[CRONOGRAMA](#1221-cronograma-de-alimentación)**, las **[COMPRAS](#1222-compras-de-alimentación)** y el **[PRESUPUESTO](#1223-presupuesto-de-alimentación)** de alimentación, cada una hace lo suyo.

#### 12.2.1. Cronograma de Alimentación

El **CRONOGRAMA** de alimentación es el más complejo y sus funciones las detallamos acá:
- Primero las *comidas por día de campamento*: podemos agregar o quitar las que necesitemos por día; cada comida se agrega en dos botones antes de agregarlas al cronograma, primero están las...
- *Recetas Atómicas*, que son recetas de un solo elemento, por ejemplo, receta de arroz o carne al jugo; detallamos cómo se hace y cuántas porciones rinde. Luego tenemos...
- Las *Plantillas de Menú*: para entenderlo, si en las recetas atómicas tenemos el arroz y la carne al jugo, acá tenemos la plantilla de la comida que pondremos en el Cronograma, es decir, Arroz con Carne al Jugo. Podemos agregar a las recetas atómicas la ensalada, el jugo, el postre, etc., y todo lo juntamos en esta *plantilla de menú* y lo colocamos en el cronograma.

El **CRONOGRAMA** de alimentos en sí mismo también nos permitirá asignar turnos; por ejemplo, el día 1 el desayuno lo hace la manada, o la seisena 1, el almuerzo la tropa, etc.

Como dato adicional, la aplicación ya trae algunas *Recetas Atómicas* y *Plantillas de Menú* para que sea más fácil comprender cómo funcionan; estas se pueden eliminar o editar, o agregar nuevas. Lo que viene en la aplicación fue creado aleatoriamente por lo que recomendamos que lo revise y vea las proporciones, o mejor aún que trabaje con las suyas; de todas maneras ambas se pueden compartir con otros grupos para facilitar el trabajo de todos.

<details>
<summary><strong>Ver paso a paso con capturas (Recetas Atómicas, Plantillas y Cronograma)</strong></summary>

Primero en la parte superior tenemos los botones de **Recetas Atómicas** y **Plantillas de Menú**.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_1.png)

Veamos primero las **Recetas Atómicas**: al presionar el botón se abrirá esta ventana. En la parte superior están los filtros: primero por tipo de horario de comida —no es lo mismo un almuerzo que un desayuno; en el desayuno encontraremos la leche, el té, el café, el pan con agregado, etc., y en el almuerzo los acompañamientos y los platos principales, etc.—; luego está el segundo filtro de detalle por categoría: el jugo, el té, el café y la leche estarán como bebidas mientras que el arroz estará como Agregado.

Y si te preguntas *¿es necesario ese nivel de detalle?*, la respuesta es sí: sin ese detalle no se pueden calcular los ingredientes que hay que comprar y para qué días hay que tenerlos; por eso, aunque sea muy obvio cómo se hace, por ejemplo, un pan con paté, tenemos que colocarlo para que la aplicación pueda luego calcularlo. Y nunca olvidemos que esta aplicación se basa en la colaboración entre equipos, entre grupos, entre distritos y entre zonas; por eso lo que tú hagas hoy le facilitará el trabajo a los que vienen detrás.

A la izquierda está el botón **+ Nueva Ficha** para crear una nueva ficha de receta atómica, y abajo están todas las recetas atómicas; cada receta, como se ve acá, se puede editar y eliminar.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_2.png)

La edición y la creación son lo mismo en cuanto a la información que necesitamos ingresar, así que lo revisaremos a continuación editando una ficha: la primera parte es la clasificación y sin duda el campo más importante acá es el rendimiento del plato; en el ejemplo, vemos un arroz con zanahoria, calculamos que un kilo de arroz (paquete estándar) alcanza para 10 personas.

Luego tenemos toda la clasificación que facilitará después encontrar la receta; el último elemento es si el plato es apto para vegetarianos, intolerantes a la lactosa y celíacos.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_3.png)

La segunda sección de la *receta atómica* son los ingredientes para la preparación; acá debemos detallar con la mayor precisión posible para que la aplicación pueda después hacer el cálculo de las compras necesarias. El arroz es un buen ejemplo, porque requiere elementos que podemos pasar por alto en algunas ocasiones, como la cantidad de aceite o de sal.

Cada ingrediente tiene los mismos elementos que le permitirán el cálculo a la aplicación:
- *Ingrediente*: para poner el nombre del ingrediente.
- *Categoría*: para ayudar a la clasificación y posterior compra.
- *Cantidad*: que está relacionada con la *unidad* al lado.
- *Unidad*: de a cuánto viene el contenedor del ingrediente.
- *Contenedor de*: en referencia al formato de compra.
- *Alcanza para*: este valor, si está vacío, tomará el valor que pusimos en la sección anterior.
- *Valor de Referencia*: para poder hacer los cálculos en general; no es tan relevante ya que también lo detallaremos en la pestaña de *Compras*.
- *🗑️*: para eliminar el ingrediente.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_4.png)

Finalmente, las instrucciones de preparación de la receta y el botón Cerrar: instrucciones claras pueden facilitar el trabajo a quien lo prepare; no tome nada como obvio y sea detallado. En la parte superior estaba el botón **Guardar Ficha** para que pueda guardar los cambios, mientras que el botón **Volver a la Lista** le permitirá volver al listado de *recetas atómicas*.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_5.png)

Veamos ahora las **PLANTILLAS DE MENÚ**: una plantilla contiene una o varias *recetas atómicas*; desde ahí es fácil comprenderlo: como ya creamos la receta del arroz, podemos utilizarla varias veces en una plantilla, porque puede ser arroz con vienesas, arroz con pollo, arroz con carne vegetal, etc.

Arriba tenemos los filtros por rango horario o por comidas principales en Chile, y luego el botón para **➕ Crear Plantilla de Menú**; en cada plantilla tenemos los botones para *✏️ Editar* y para *🗑️* eliminar una plantilla, además cada plantilla detalla las **recetas atómicas** que utiliza.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_6.png)

Ahora, al hacer clic en *✏️ Editar* veremos arriba primero la clasificación de la plantilla: el *Nombre*, el *Tiempo de Comida* recomendado y la *Descripción* de esta plantilla.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_7.png)

Abajo tenemos los slots para cada alimento, que deberían servir para asignar distintos tipos de *recetas atómicas* por cada horario; la cantidad de slots cambia de acuerdo al **Tiempo de Comida** que hayamos seleccionado.

En el cuadro de texto escribimos o seleccionamos de la lista que se despliega.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_8.png)
![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_9.png)

Cuando hayamos completado la plantilla iremos al **CRONOGRAMA** de Alimentos; aquí podremos eliminar un alimento —por ejemplo, el desayuno del día uno probablemente sea de viaje por lo que lo podemos quitar— o podemos agregar las comidas que estimemos necesarias; además podemos moverlas con las flechas para cambiarlas de ubicación, cada día es independiente del otro.

Y lo más importante, el botón **✏️ Editar** nos permite agregar la plantilla a ese horario de colación.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_10.png)

¿Qué podemos **✏️ Editar**? Todo lo que puede componer ese menú; en el ejemplo, seleccionamos editar un desayuno, por lo que solo podremos usar plantillas que se hayan clasificado con *Tiempo de Comida* Desayuno. Más abajo podemos asignar un turno para la unidad que vaya a preparar la comida de ese menú.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_11.png)

¿Y qué pasa si no tenemos una plantilla de menú adecuada? Podemos configurarla aquí mismo o podemos colocar todas las *recetas atómicas* que necesitemos en los slots de más abajo, para dar la mayor flexibilidad posible a esto.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_12.png)

Finalmente abajo colocamos la descripción del menú y los comentarios y presionamos el botón Guardar.

![Cronograma de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_13.png)

</details>

#### 12.2.2. Compras de Alimentación

La pestaña **COMPRAS** es para detallar las compras: cuando configuramos las recetas, las plantillas y las asignamos a un día dentro del [cronograma](#1221-cronograma-de-alimentación), la aplicación desglosa sus ingredientes indicándote cuántos necesitas comprar. Para eso está la pestaña de Compras, donde le asignas un valor a cada unidad y la aplicación realiza el cálculo para los totales.

Dentro de la pestaña **COMPRAS** puedes indicar dónde realizaste las cotizaciones; para eso está el botón **proveedores**, ahí podemos indicar, por ejemplo, la página web de donde sacamos el valor de referencia o el lugar físico. Además, una vez adquirida cada línea podemos marcar su casilla de check para que todo el equipo sepa que ya está lista.

Finalmente, todo esto lo podemos exportar a un Excel que contenga toda la información para cuando lo podamos necesitar.

![Compras de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_14.png)
![Compras de Alimentos](./docs/manual/screenshots/0122_campamentos_alimentacion_15.png)

#### 12.2.3. Presupuesto de Alimentación

La última pestaña es la de Presupuesto; no hay mucho que decir, es un resumen del presupuesto de alimentación desglosado por ítem, y donde podemos configurar, por ejemplo, el consumo de pan por persona por día y el valor del pan por unidad. Igual de importante es el campo que indica **Margen Imprevistos (%)**: este es un porcentaje que aplica solo a la alimentación y está pensado para casos donde NNJ se pueden agregar a última hora; el valor por defecto es 5%, pero si lo estima puede dejarlo en 0 para que no sume valores adicionales como, por ejemplo, a la cantidad de panes o al valor total de la alimentación.

![Presupuesto de Alimentación](./docs/manual/screenshots/0122_campamentos_alimentacion_16.png)

### 12.3. Transporte hacia el Campamento

La pestaña de Transporte tiene dos botones: el primero es **📋 Realizar Inspección Técnica**, que sirve para abrir una lista de revisión sobre el estado de un bus visitado; el segundo es **➕ Nueva Cotización**, que permite agregar el valor de una cotización de buses.

<details>
<summary><strong>Ver Lista de Revisión de Buses</strong></summary>

La lista incluye 23 puntos de revisión, además de la confirmación de la documentación oficial de acuerdo a la ley del tránsito; también existe la opción de descargar una versión en PDF para casos donde no exista señal de internet. La revisión también permite adjuntar imágenes de evidencia del bus.

Los 23 puntos son los siguientes:
- Inspección Visual General
- Estado de los Neumáticos
- Neumáticos de Repuesto
- Fuga de Líquidos
- Luces Bajas del Bus
- Luces Altas del Bus
- Luces Marcha Atrás del Bus
- Luces de Posicionamiento del Bus
- Luces de Freno del Bus
- Luces Intermitentes del Bus
- Parabrisas
- Limpiaparabrisas y sus Plumillas
- Ventanas del Bus
- Salida de Emergencia del Bus
- Asientos Anclados Firmemente
- Todos los Cinturones de Seguridad Presentes
- Funcionamiento Operativo de los Cinturones
- Iluminación Interior del Bus
- Baño Operativo y Limpio
- Portamaletas y Cierre Adecuado
- Niveles de Líquidos Correspondientes
- Revisión de los Frenos del Bus
- Capacidad Máxima de Pasajeros del Bus

![Lista de Revisión de Buses](./docs/manual/screenshots/0123_campamentos_transporte_check.png)
![Lista de Revisión de Buses](./docs/manual/screenshots/0123_campamentos_transporte_check_.png)

</details>

---

<details>
<summary><strong>Ver Nueva Cotización</strong></summary>

![Agregar Nueva Cotización de Bus](./docs/manual/screenshots/0123_campamentos_transporte_cotiza.png)

</details>

---

De esta manera cada dirigente, guiadora o apoderado que tenga un contacto de bus puede ir dejando las cotizaciones en la aplicación para facilitar la decisión: a cada cotización se le puede inspeccionar, se puede editar o eliminar, muestra el valor del bus y el valor del bus dividido en la cantidad de asientos; la opción **✓ Seleccionada** se traspasa al presupuesto del campamento.

![Vista de la pestaña Transporte con una opción seleccionada](./docs/manual/screenshots/0123_campamentos_transporte_cotizaciones.png)

### 12.4. Lugar de Campamento

El **Lugar** de campamento funciona relativamente similar al bus: lo que permite esta pestaña es agregar cotizaciones de lugares de campamento y elegir el más adecuado a las necesidades. Esos lugares que se cotizan quedarán almacenados en la aplicación y podrán ser utilizados posteriormente para otros campamentos en caso de que puedan ser considerados.

![Vista de la pestaña lugares](./docs/manual/screenshots/0124_campamentos_lugar_1.png)
![Crear cotización de lugar](./docs/manual/screenshots/0124_campamentos_lugar_2.png)

Cuando creamos un lugar quedará en la parte de abajo para poder ser utilizado después en otros campamentos, pero también aparecerá como tarjeta para el campamento en que fue agregado, mientras que arriba, como tarjetas, estarán los lugares siendo considerados para el campamento actual.

![Vista de la pestaña lugares con lugares históricos](./docs/manual/screenshots/0124_campamentos_lugar_3.png)

### 12.5. Cronogramas de Campamento

El cronograma funciona de forma muy simple: primero, al cronograma se pueden ingresar momentos grupales y/o momentos de unidad. Los momentos grupales pueden ser Colores, horarios de colación, momentos del creador o lo que su grupo estime, y los momentos de unidad en general deberían ser las actividades que van a realizar durante el campamento; podemos colocar ceremonias si queremos que las demás personas del grupo sepan el horario y lugar donde se realizarán, etc.

Para agregar un momento grupal, vamos a la pestaña **🌟 Momentos Grupales** y presionamos el botón **+ Nuevo Momento Grupal**, o podemos hacer clic en el día en que queremos colocar el momento grupal y hacer clic en el botón **➕ Agregar Momento Grupal**. *LA REGLA* es que los momentos grupales en el cronograma están por sobre los momentos de unidad, por lo que ninguna unidad puede colocar algo en el horario y día en que hay un momento grupal.

Los momentos de unidad se agregan de la misma forma, solo que se tiene que seleccionar primero la unidad a la que se agrega el momento del cronograma.

<details>
<summary><strong>Ver capturas de referencia (Vistas generales: Unidad y Grupal)</strong></summary>

![Vista general del cronograma de unidad](./docs/manual/screenshots/0125_campamentos_cronograma_unidad_gral.png)
![Vista general del cronograma grupal](./docs/manual/screenshots/0125_campamentos_cronograma_grupo_gral.png)

</details>

---

Una vez que hayamos presionado el botón se abrirá este formulario: lo completas con los datos que solicita; si, por ejemplo, un momento se realizará todos los días a la misma hora, como Colores o la levantada, marcas todos los días e ingresas el horario y el responsable. ¿Y si el momento fuera una actividad? Entonces en la parte de más abajo del formulario puedes vincular el momento con una actividad que hayas [agregado al blog](#81-creación-de-contenidos-y-taxonomías).

<details>
<summary><strong>Ver capturas de referencia (Formularios: Momento de Unidad y Grupal)</strong></summary>

![Formulario de Momento de Unidad](./docs/manual/screenshots/0125_campamentos_cronograma_unidad_form.png)
![Formulario de Momento Grupal](./docs/manual/screenshots/0125_campamentos_cronograma_grupo_form.png)

</details>

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

## 13. Panel de Administración del Sitio (`/administracion`)

¿Dónde se personaliza la aplicación para que sea única para mi grupo? En la administración: acá solo puede ingresar el usuario que tenga el rol administrador (`rol_id = 1`); cualquier otra persona que coloque `/administracion` no verá absolutamente nada.

Arriba tenemos varias pestañas donde podremos realizar toda la personalización del sitio; acá las enumeramos y detallamos, pero lo mejor es que lo explores y personalices tú mismo.

- **🏠 INICIO**:
  - Acá puedes personalizar toda la página de inicio: cambiar las imágenes y el mensaje del *Hero*, ajustar los colores de cada bloque o desactivar los que no necesites (por ahora no es posible agregar bloques nuevos).
- **📰 HEADER**:
  - El Header es la barra superior que puedes ver en todas las páginas; acá puedes personalizar el nombre de la aplicación, el de tu grupo, los logos (SVG o PNG), el nombre y RUT de la personalidad jurídica, la zona, el distrito, el slogan, los nombres de los botones (panel y acceder) y los colores. Hay dos header y la diferencia radica en sus colores: el segundo header se ve en los [artículos](#8-banco-de-actividades-técnicas-y-recursos-blog-educativo) y en el panel de administración, y el header original es el de la página de inicio.
  ![Header](./docs/manual/screenshots/13_administracion_header.png)
- **🏁 FOOTER**:
  - El footer es la sección inferior que se ve en todas las páginas (o casi todas); acá puedes personalizar sus colores y sus textos, la *dirección* del grupo, el *mapa*, las instituciones padres y el logo que aparece abajo (te recomiendo que el logo sea más alargado y no cuadrado).
  ![Footer](./docs/manual/screenshots/13_administracion_footer.png)
- **🌐 GLOBAL**:
  - Permite configurar los colores generales, la **tipografía** institucional, los datos de la aplicación cuando se instala en dispositivos (y meta-etiquetas SEO), y en la tarjeta **Seguridad y Registro** editar en cualquier momento la **[Clave de Registro para Miembros](#141-clave-de-registro)**.
- **🔗 REDES SOCIALES**:
  - Es para personalizar las redes sociales de tu grupo (Instagram, Facebook, TikTok, YouTube) y en dónde van a ir ubicadas y visibles.
- **📋 MENÚ DE NAVEGACIÓN**:
  - Es para personalizar el menú que aparece al hacer clic en el ícono de hamburguesa (≡); se pueden agregar botones, organizar submenús y restringir elementos a usuarios que hayan ingresado o con cierto rol.
- **📄 CONTENIDO**:
  - Acá puedes crear y editar páginas estáticas para tu grupo como, por ejemplo, *¿Quiénes Somos?*, *Misión y Visión*, información sobre la institución patrocinante o la historia de tu grupo.
- **⚜️ UNIDADES**:
  - En unidades puedes personalizar las unidades que tiene tu grupo: su nombre, logo, colores, banderas, pañolines y lemas. También puedes crear nuevas unidades si, por ejemplo, hay más de una manada o más de una tropa en tu grupo.

![Panel de Administración CMS](./docs/manual/screenshots/13_panel_administracion_cms.png)
*Figura 13.1: Panel de administración para páginas fijas, menús y configuración del sitio.*

[↑ Volver a la Tabla de Contenidos](#-tabla-de-contenidos)

---

*¡Buena Caza, Buena Aventura y Buen Remar!* ⚜️
