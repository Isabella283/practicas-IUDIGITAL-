# Sistema de Gestión de Prácticas Profesionales — IU Digital de Antioquia

Plataforma web integral diseñada para la administración, supervisión académica, control documental y analítica de los procesos de prácticas profesionales de la **Institución Universitaria Digital de Antioquia (IU Digital)**.

---

## 🌟 Características Principales

### 1. Perfil del Practicante (Estudiante)
- **Expediente Digital:** Seguimiento del progreso en las tres fases del proceso de prácticas (Fase 1: Diagnóstico e Instalación, Fase 2: Ejecución Operativa, Fase 3: Evaluación y Cierre).
- **Gestión de Entregables:** Requisitos dinámicos según el tipo de práctica, con validación de grabaciones y horas de agenda semanal.
- **Historial de Retroalimentación:** Visualización cronológica de revisiones, observaciones y aprobaciones realizadas por el profesor tutor.
- **Control de Vigencia y Plazos:** Validación en tiempo real del contrato de aprendizaje / convenio y alertas automáticas por expiración o ampliación autorizada.
- **Edición de Perfil Institucional:** Actualización de biografía, fotografía, cédula de ciudadanía, empresa asignada y modalidad de trabajo (Virtual, Híbrida o Presencial).

### 2. Perfil del Profesor Tutor
- **Matriz de Supervisión:** Vista tabular y detallada de todos los practicantes a cargo con porcentaje de avance e indicadores de semáforo.
- **Filtros Combinados Avanzados:** Filtrado por cohorte/semestre académico, programa formativo (*Tecnología en Desarrollo de Software*), estado de documentos (*En Revisión, Aprobados, Requiere Ajustes, Pendientes*) y entregable específico individual.
- **Generación y Descarga de Fichas en PDF:** Exportación instantánea en formato PDF con membrete oficial institucional, metadatos del estudiante, trazabilidad de revisión y firmas.
- **Cajón de Evaluación (Review Drawer):** Aprobación y retroalimentación interactiva de entregables con posibilidad de solicitar ajustes.
- **Ampliación de Contratos:** Extensión oficial de plazos contractuales con reactivación automática de cuentas vencidas.
- **Registro Manual de Estudiantes:** Incorporación de nuevos practicantes a la matriz institucional.

### 3. Perfil del Gestor de Prácticas y Alianzas
- **Custodia de Documentación Legal:** Verificación y custodia de los 9 documentos preliminares obligatorios (Hoja de vida, Cédula, EPS, ARL, Convenios, etc.).
- **Directorio de Alianzas y Convenios:** Control del estado, cupos disponibles, fecha de vencimiento y cobertura de las empresas vinculadas.

### 4. Roles de seguimiento y enlace académico
- **Monitor de Seguimiento:** Consulta los estudiantes asignados por Gestor, su matriz y entregables; no aprueba entregas ni modifica expedientes.
- **Enlace Académico:** Rol docente de coordinación entre programa, estudiantes, tutores y escenarios de práctica. Consulta solo estudiantes asignados; no aprueba entregas ni modifica expedientes.

### 5. Reportes y Analítica Institucional
- **Métricas Demográficas y Académicas:** Distribución por sexo registrado, programa formativo, facultad y estado del proceso.
- **Panel Exclusivo de Gráficos:** Visualización del cumplimiento documental por requisito.

#### Ficha técnica de indicadores

Los indicadores se calculan sobre los registros del período académico seleccionado; la opción **Todos** consolida los períodos disponibles. Son métricas descriptivas, no metas de desempeño.

| Indicador | Definición operacional | Cálculo / unidad |
|---|---|---|
| Estudiantes registrados | Registros de estudiantes incluidos en el período, sin excluir por estado del proceso. | Conteo de registros. |
| Estado del proceso de práctica | Distribución mutuamente excluyente: finalizada si la fase actual es `COMPLETADO`; cancelada si el estado de cuenta es `CANCELADO` o `CANCELLED`; los demás registros se clasifican como en práctica. | Conteo por estado y porcentaje sobre estudiantes registrados. |
| Estudiantes por tipo de práctica | Registros agrupados por el tipo de práctica seleccionado en el expediente. | Conteo por tipo; porcentaje sobre estudiantes registrados. |
| Estudiantes por sexo registrado | Registros agrupados como femenino, masculino o sin dato registrado. | Conteo por categoría; porcentaje sobre estudiantes registrados. |
| Documentos aprobados, en revisión, con ajustes o pendientes | Instancias de requisitos documentales aplicables a los estudiantes del período, agrupadas por su estado de revisión. No equivale al número de estudiantes. | Conteo de requisitos documentales. |
| Entregas por documento | Estudiantes con archivo o enlace registrado para un requisito, entre los estudiantes a quienes aplica ese requisito. Mide recepción, no aprobación. | `entregas recibidas / estudiantes a quienes aplica × 100`. |
| Estudiantes por facultad | Registros agrupados por facultad asociada al programa. | Conteo por facultad. |
| Top 10 programas | Los diez programas con más registros en el período; se excluyen programas con cero registros. | Conteo por programa, orden descendente. |
| Distribución por carrera y sexo | Conteo de estudiantes por programa y sexo registrado; los datos faltantes se muestran aparte. | Conteo por combinación; participación visual sobre el total del período. |

El panel no debe mostrar identidades personales en gráficos agregados. Los recuentos de grupos pequeños pueden permitir inferencias, por lo que su publicación requiere control de acceso y revisión institucional. Los indicadores de colocación laboral y satisfacción requieren fuentes de datos y reglas aprobadas antes de reportarse como resultados reales.

Los indicadores del reporte de Gestor que dependen de fuentes aún no disponibles se muestran como **No disponible** (o sin resultados), en lugar de valores de ejemplo:

- **Colocación laboral (propuesta):** estudiantes vinculados laboralmente dentro de una ventana de seguimiento aprobada, dividido por estudiantes elegibles con seguimiento registrado. La institución debe definir población elegible y ventana temporal.
- **Cumplimiento oportuno de ARL (propuesta):** estudiantes con afiliación ARL aprobada antes de la fecha de inicio, dividido por estudiantes que iniciaron práctica y requieren afiliación.
- **Satisfacción de empresas y atención estudiantil:** promedio de respuestas de encuestas válidas del período, en una escala institucional definida. Se deben registrar las respuestas, escala, fecha y población encuestada.

Estas tres definiciones son propuestas para validación; no son resultados calculados por el sistema.

---

## 🛠️ Arquitectura Tecnológica

- **Frontend:**
  - [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
  - [Lucide React](https://lucide.dev/) (Iconografía institucional moderna)
  - CSS Custom Properties con la paleta de identidad corporativa de la IU Digital (Azul Marino `#002855`, Azul Claro `#00a3e0`, Dorado `#d4a017`)
- **Backend:**
  - [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/)
  - Arquitectura modular (Controladores, Servicios y Rutas RESTful)
  - Persistencia configurable en PostgreSQL; el modo memoria se reserva para desarrollo y pruebas
  - Archivos de evidencia en el directorio configurado con `UPLOAD_DIR`
  - Subida de evidencias multipart con `multer`

---

## 🚀 Puesta en Marcha en Local

### Prerrequisitos
- Node.js (versión 18 o superior recomendada)
- npm (incluido con Node.js)

### 1. Iniciar el Backend (Servidor API)
```bash
cd backend
npm install
npm run dev
```
*El servidor backend quedará disponible en:* `http://localhost:5000`

### Inicio de sesión y permisos

El acceso a la API requiere sesión firmada en una cookie `HttpOnly`, verificación de credenciales de Google Workspace y autorización por rol. Las cuentas verificadas de `est.iudigital.edu.co`, `prof.iudigital.edu.co` e `iudigital.edu.co` pueden iniciar sesión; esto no les concede automáticamente acceso a expedientes. Para habilitarlo, configura localmente (sin subir estos valores al repositorio):

- `backend/.env`: `GOOGLE_CLIENT_ID`, `AUTH_SESSION_SECRET` y las listas separadas por coma `AUTH_TUTOR_EMAILS`, `AUTH_MONITOR_EMAILS`, `AUTH_ENLACE_EMAILS` y `AUTH_GESTOR_EMAILS`, que registran los roles privilegiados.
- `frontend/.env`: `VITE_GOOGLE_CLIENT_ID` con el Client ID web de la misma aplicación OAuth.
- Ajusta `GOOGLE_ALLOWED_HOSTED_DOMAINS` al dominio principal configurado por TI en Google Workspace. Las cuentas estudiantiles nuevas pueden iniciar el autorregistro; otras cuentas institucionales sin perfil o rol reciben acceso pendiente, sin permisos a datos privados.

Las cuentas nuevas `@est.iudigital.edu.co` pueden iniciar el autorregistro con su nombre verificado por Google y completar identificación, programa y periodo; teléfono y datos del escenario son opcionales hasta que estén asignados. Para evitar perder cédulas y otros datos personales, el registro se rechaza mientras PostgreSQL no esté configurado y conectado. El perfil queda activo al persistirse, sin inventar sexo, contrato ni empresa.

### Entregables por tipo de práctica

El tipo de práctica se selecciona en el registro del estudiante y determina inmediatamente los entregables visibles. Pasantía, contrato de aprendizaje, práctica en el lugar de trabajo y Talentos IUD comparten el acta de instalación con grabación, agenda semanal, acta de seguimiento parcial con grabación, informe final, evaluación final y retroalimentación/cierre. Emprendimiento requiere acta de compromiso, evaluación final y retroalimentación/cierre.

La agenda registra horas de lunes a viernes y calcula el total semanal; se debe adjuntar el formato firmado por estudiante, tutor y monitor. El portal no genera ni certifica esas firmas. Cambiar el tipo actualiza la lista requerida, pero conserva archivos e historial previos.

Genera un secreto de sesión local con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` y guárdalo solo en `backend/.env`. No compartas secretos ni credenciales en el chat ni en Git. En producción, el backend no inicia sin `AUTH_SESSION_SECRET`.

Los archivos de entregables solo se descargan mediante una ruta autenticada que verifica el acceso al expediente asignado. Las cargas requieren sesión de estudiante; el portal no almacena contraseñas de Google.

### Persistencia PostgreSQL

El backend requiere `PERSISTENCE_MODE=postgres`; no inicia en modo memoria, para evitar que las pruebas o el uso del portal aparenten guardar datos reales cuando no hay persistencia. También requiere PostgreSQL disponible y AWS KMS. En `backend/.env` configura la conexión, `AWS_REGION` y `AWS_KMS_KEY_ID` con una clave administrada por TI:

```env
PERSISTENCE_MODE=postgres
DATABASE_URL=<cadena-de-conexion>
UPLOAD_DIR=uploads
AWS_REGION=<region-de-la-clave>
AWS_KMS_KEY_ID=<identificador-o-ARN-de-la-clave>
```

El principal IAM que ejecuta el backend debe tener únicamente `kms:GenerateDataKey` y `kms:Decrypt` sobre esa clave. Usa el proveedor de credenciales IAM de AWS o el mecanismo institucional aprobado; no guardes claves de acceso AWS en `.env`, Git ni el código. El backend falla al iniciar en modo PostgreSQL si no puede usar KMS: no escribe datos nuevos sin cifrar.

El estado de la aplicación se cifra como un sobre AES-256-GCM con claves de datos generadas por KMS. Los archivos cargados se cifran individualmente con AES-256-GCM, se guardan bajo nombres aleatorios fuera de rutas públicas y solo se descargan mediante una ruta autenticada que comprueba la asignación al expediente. Al iniciar con KMS, el backend migra el estado PostgreSQL previo y todos los archivos del directorio de cargas; conserva cada archivo original hasta confirmar el nuevo estado cifrado y no habilita la persistencia si quedan archivos sin cifrar. Haz una copia de seguridad cifrada y verifica su restauración antes de migrar datos reales. Las copias anteriores a la migración, exportaciones y registros de PostgreSQL no se cifran retroactivamente.

Los estudiantes solo acceden a su expediente. Tutor, Monitor y Enlace ven únicamente expedientes asignados por Gestor/Coordinación; Monitor y Enlace no reciben cédula, teléfono ni ciudad del escenario. Solo Tutor puede revisar entregables, ampliar contratos y registrar estudiantes. Gestor administra asignaciones y documentación legal. Las asignaciones deben registrarse desde Estudiantes en el panel Gestor antes de dar acceso al personal.

Los roles se autorizan mediante listas de correos del servidor: `AUTH_TUTOR_EMAILS`, `AUTH_MONITOR_EMAILS`, `AUTH_ENLACE_EMAILS` y `AUTH_GESTOR_EMAILS`. Un correo no debe aparecer en más de una lista. Al actualizar desde la versión que tenía un único rol Enlace, mueve los correos de ese antiguo rol a `AUTH_MONITOR_EMAILS` y reserva `AUTH_ENLACE_EMAILS` para docentes con el nuevo rol Enlace; luego reinicia el backend. Las sesiones de cuentas cuyo rol ya no figure en la lista autorizada se invalidan automáticamente. La migración del estado persistido transfiere las asignaciones antiguas `assigned_enlace_email` a Monitor, dejando el nuevo Enlace sin asignaciones hasta que Gestor las registre. No se modifican las listas de correos ni se asignan usuarios automáticamente.

No se automatiza la eliminación de registros: el plazo de conservación, las solicitudes de supresión y la retención de respaldos quedan pendientes de la política aprobada por la IU Digital. Las pruebas automatizadas deben ejecutarse de forma aislada y no contra la base de producción. Antes de desplegar con datos reales, TI debe aprobar KMS/IAM, PostgreSQL, almacenamiento y respaldos; la institución debe definir la política de tratamiento y retención.

### 2. Iniciar el Frontend (Interfaz de Usuario)
```bash
cd frontend
npm install
npm run dev
```
*La aplicación web se ejecutará en:* `http://localhost:5173`

---

## 🎓 Institución Universitaria Digital de Antioquia
Desarrollado para el fortalecimiento y la excelencia del proceso de formación práctica y profesional.
