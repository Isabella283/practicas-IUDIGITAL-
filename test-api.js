import app from './src/app.js';
import http from 'http';
import { StorageService } from './src/services/storageService.js';
import { createSessionToken } from './src/middlewares/sessionAuth.js';
import { DatabaseService } from './src/services/databaseService.js';
import {
  decryptApplicationState,
  decryptFile,
  encryptApplicationState,
  encryptFile,
  setKmsClientForTests
} from './src/services/encryptionService.js';
import { randomBytes } from 'crypto';

const testServer = http.createServer(app);
const TEST_PORT = 5098;
let uploadedFileName = null;
const studentUser = {
  id: 'test-student-01',
  role: 'STUDENT',
  email: 'student.test@example.invalid',
  full_name: 'Estudiante de prueba'
};
const tutorUser = {
  id: 'tutor:tutor.test@example.invalid',
  role: 'TUTOR',
  email: 'tutor.test@example.invalid',
  full_name: 'Tutor de prueba'
};
const monitorUser = {
  id: 'monitor:monitor.test@example.invalid',
  role: 'MONITOR',
  email: 'monitor.test@example.invalid',
  full_name: 'Monitor de prueba'
};
const enlaceUser = {
  id: 'enlace:enlace.test@example.invalid',
  role: 'ENLACE',
  email: 'enlace.test@example.invalid',
  full_name: 'Enlace académico de prueba'
};
const gestorUser = {
  id: 'gestor:gestor.test@example.invalid',
  role: 'GESTOR',
  email: 'gestor.test@example.invalid',
  full_name: 'Gestor de prueba'
};
const authenticatedRequest = (user, headers = {}) => ({
  headers: {
    Cookie: `iud_session=${createSessionToken(user)}`,
    ...headers
  }
});
const trustedOrigin = { Origin: 'http://localhost:5173' };

testServer.listen(TEST_PORT, async () => {
  process.env.NODE_ENV = 'test';
  process.env.AWS_REGION = 'us-east-1';
  process.env.AWS_KMS_KEY_ID = 'test-key';
  process.env.AUTH_TUTOR_EMAILS = tutorUser.email;
  process.env.AUTH_MONITOR_EMAILS = monitorUser.email;
  process.env.AUTH_ENLACE_EMAILS = enlaceUser.email;
  process.env.AUTH_GESTOR_EMAILS = gestorUser.email;
  DatabaseService.initializeTestData();
  const testDataKeys = new Map();
  setKmsClientForTests({
    async send(command) {
      if (command.constructor.name === 'GenerateDataKeyCommand') {
        const plaintext = randomBytes(32);
        const ciphertext = randomBytes(32);
        testDataKeys.set(ciphertext.toString('base64'), plaintext);
        return { Plaintext: plaintext, CiphertextBlob: ciphertext, KeyId: 'test-key' };
      }
      if (command.constructor.name === 'DecryptCommand') {
        const key = testDataKeys.get(Buffer.from(command.input.CiphertextBlob).toString('base64'));
        if (!key) throw new Error('Clave de prueba desconocida.');
        return { Plaintext: Buffer.from(key) };
      }
      throw new Error('Operación KMS de prueba no admitida.');
    }
  });
  console.log(`[Test] Servidor de prueba temporal iniciado en puerto ${TEST_PORT}`);
  try {
    const [authenticatedMonitor, authenticatedEnlace] = await Promise.all([
      DatabaseService.authenticateWorkspaceUser({
        email: monitorUser.email,
        fullName: monitorUser.full_name
      }),
      DatabaseService.authenticateWorkspaceUser({
        email: enlaceUser.email,
        fullName: enlaceUser.full_name
      })
    ]);
    if (authenticatedMonitor.role !== 'MONITOR' || authenticatedEnlace.role !== 'ENLACE') {
      throw new Error('Las listas de autorización deben separar Monitor del nuevo rol Enlace académico.');
    }
    console.log('✔ Roles separados: Monitor y Enlace se autentican mediante listas independientes.');
    const configuredMonitorEmails = process.env.AUTH_MONITOR_EMAILS;
    process.env.AUTH_MONITOR_EMAILS = '';
    let staleRoleSession;
    try {
      staleRoleSession = await fetch(
        `http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`,
        authenticatedRequest(monitorUser)
      );
    } finally {
      process.env.AUTH_MONITOR_EMAILS = configuredMonitorEmails;
    }
    if (staleRoleSession.status !== 401) {
      throw new Error('Una sesión anterior debe invalidarse cuando el correo deja de tener el rol configurado.');
    }
    console.log('✔ Sesiones de personal: un cambio de rol invalida inmediatamente la autorización anterior.');

    const sensitiveValue = '123456789';
    const encryptedState = await encryptApplicationState({ identification_number: sensitiveValue });
    const decryptedState = await decryptApplicationState(encryptedState);
    if (JSON.stringify(encryptedState).includes(sensitiveValue) ||
        decryptedState.state.identification_number !== sensitiveValue ||
        !decryptedState.wasEncrypted) {
      throw new Error('El estado sensible debe cifrarse y descifrarse mediante un sobre KMS.');
    }

    const sourceFile = Buffer.from('contenido privado de prueba');
    const encryptedFile = await encryptFile(sourceFile);
    const decryptedFile = await decryptFile(encryptedFile);
    if (encryptedFile.includes(sourceFile) || !decryptedFile.equals(sourceFile)) {
      throw new Error('Los archivos deben cifrarse con autenticidad y poder recuperarse.');
    }
    const tamperedFile = Buffer.from(encryptedFile);
    tamperedFile[tamperedFile.length - 1] ^= 1;
    let tamperRejected = false;
    try {
      await decryptFile(tamperedFile);
    } catch {
      tamperRejected = true;
    }
    if (!tamperRejected) throw new Error('El cifrado debe rechazar archivos alterados.');
    console.log('✔ Cifrado KMS/AES-GCM: el estado y archivos se protegen y detectan alteraciones.');

    // 1. El flujo anterior basado solo en correo y contraseña debe quedar rechazado.
    const resLegacyLogin = await fetch(`http://localhost:${TEST_PORT}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...trustedOrigin },
      body: JSON.stringify({ email: studentUser.email, password: '123' })
    });
    if (resLegacyLogin.status !== 400) {
      throw new Error('El login no debe aceptar correo y contraseña sin credencial verificada de Google.');
    }

    // 2. Login cerrado sin configuración OAuth, sin emitir una sesión.
    const resUnconfiguredLogin = await fetch(`http://localhost:${TEST_PORT}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...trustedOrigin },
      body: JSON.stringify({ credential: 'credential-placeholder' })
    });
    if (resUnconfiguredLogin.status !== 503 || resUnconfiguredLogin.headers.get('set-cookie')) {
      throw new Error('Sin OAuth configurado el login debe fallar de forma cerrada y no emitir una sesión.');
    }
    const resDemoLogin = await fetch(`http://localhost:${TEST_PORT}/api/v1/auth/demo-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authenticatedRequest(studentUser, trustedOrigin).headers
      },
      body: JSON.stringify({ role: 'GESTOR' })
    });
    if (resDemoLogin.status !== 404 || resDemoLogin.headers.get('set-cookie')) {
      throw new Error('La ruta de inicio de sesión para perfiles simulados debe estar retirada.');
    }

    const previousTutorAllowlist = process.env.AUTH_TUTOR_EMAILS;
    process.env.AUTH_TUTOR_EMAILS = tutorUser.email;
    const authorizedTutor = await DatabaseService.authenticateWorkspaceUser({
      email: tutorUser.email,
      fullName: tutorUser.full_name
    });
    if (authorizedTutor.role !== 'TUTOR') {
      throw new Error('El rol Tutor debe asignarse desde la lista autorizada del servidor.');
    }
    if (previousTutorAllowlist === undefined) delete process.env.AUTH_TUTOR_EMAILS;
    else process.env.AUTH_TUTOR_EMAILS = previousTutorAllowlist;

    const unassignedInstitutionalUser = await DatabaseService.authenticateWorkspaceUser({
      email: 'new.student@est.iudigital.edu.co',
      fullName: 'Estudiante institucional'
    });
    const unassignedMatrix = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`,
      authenticatedRequest(unassignedInstitutionalUser.user)
    );
    if (unassignedInstitutionalUser.role !== 'UNASSIGNED' || unassignedMatrix.status !== 403) {
      throw new Error('Una cuenta institucional sin rol registrado puede iniciar sesión, pero no consultar datos privados.');
    }
    const unauthenticatedRegistration = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/students/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...trustedOrigin },
        body: JSON.stringify({ identificationNumber: '1001018101', programId: 'prog-0', academicPeriod: '2026-2' })
      }
    );
    if (unauthenticatedRegistration.status !== 401) {
      throw new Error('El autorregistro debe requerir una sesión institucional verificada.');
    }

    const registrationWithoutDatabase = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/students/register`,
      {
        method: 'POST',
        ...authenticatedRequest(unassignedInstitutionalUser.user, {
          'Content-Type': 'application/json',
          ...trustedOrigin
        }),
        body: JSON.stringify({
          identificationNumber: '1001018101',
          programId: 'prog-0',
          academicPeriod: '2026-2'
        })
      }
    );
    if (registrationWithoutDatabase.status !== 503) {
      throw new Error('El autorregistro no debe informar éxito si la persistencia PostgreSQL no está disponible.');
    }

    // 3. Las rutas privadas rechazan solicitudes anónimas y roles no autorizados.
    const anonymousMatrix = await fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`);
    const studentMatrix = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`,
      authenticatedRequest(studentUser)
    );
    if (anonymousMatrix.status !== 401 || studentMatrix.status !== 403) {
      throw new Error('La matriz debe exigir sesión y un rol Tutor, Monitor o Enlace.');
    }
    console.log('✔ API privada: sesión obligatoria y autorización por rol.');

    const unassignedStaffMatrix = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`,
      authenticatedRequest(tutorUser)
    );
    const unassignedStaffData = await unassignedStaffMatrix.json();
    const unassignedAssignment = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/gestor/student-assignments`,
      authenticatedRequest(gestorUser)
    );
    const assignmentData = await unassignedAssignment.json();
    if (!unassignedStaffMatrix.ok || unassignedStaffData.count !== 0 ||
        !assignmentData.data?.students?.some(student => student.student_id === 'test-student-01')) {
      throw new Error('El personal solo debe recibir expedientes asignados y Coordinación debe poder administrar asignaciones.');
    }
    const [monitorMatrix, enlaceMatrix, monitorStats, enlaceStats] = await Promise.all([
      fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`, authenticatedRequest(monitorUser)),
      fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`, authenticatedRequest(enlaceUser)),
      fetch(`http://localhost:${TEST_PORT}/api/v1/analytics/stats`, authenticatedRequest(monitorUser)),
      fetch(`http://localhost:${TEST_PORT}/api/v1/analytics/stats`, authenticatedRequest(enlaceUser))
    ]);
    const [monitorMatrixData, enlaceMatrixData, monitorStatsData, enlaceStatsData] = await Promise.all([
      monitorMatrix.json(),
      enlaceMatrix.json(),
      monitorStats.json(),
      enlaceStats.json()
    ]);
    if (!monitorMatrix.ok || !enlaceMatrix.ok ||
        monitorMatrixData.count !== 0 || enlaceMatrixData.count !== 0 ||
        monitorStatsData.data?.totalStudents !== 0 || enlaceStatsData.data?.totalStudents !== 0) {
      throw new Error('Monitor y Enlace deben consultar solo estudiantes asignados, incluidos sus agregados.');
    }
    const [monitorReview, enlaceReview] = await Promise.all([
      fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/review`, {
        method: 'POST',
        ...authenticatedRequest(monitorUser, { 'Content-Type': 'application/json', ...trustedOrigin }),
        body: JSON.stringify({ deliverableRecordId: 'del-01', status: 'APROBADO' })
      }),
      fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/review`, {
        method: 'POST',
        ...authenticatedRequest(enlaceUser, { 'Content-Type': 'application/json', ...trustedOrigin }),
        body: JSON.stringify({ deliverableRecordId: 'del-01', status: 'APROBADO' })
      })
    ]);
    if (monitorReview.status !== 403 || enlaceReview.status !== 403) {
      throw new Error('Monitor y Enlace deben tener acceso de consulta, no permisos de revisión del Tutor.');
    }

    const volatileAssignment = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/gestor/students/test-student-01/assignments`,
      {
        method: 'PUT',
        ...authenticatedRequest(gestorUser, { 'Content-Type': 'application/json', ...trustedOrigin }),
        body: JSON.stringify({ tutorEmail: tutorUser.email, monitorEmail: monitorUser.email, enlaceEmail: enlaceUser.email })
      }
    );
    if (volatileAssignment.status !== 503) {
      throw new Error('Las asignaciones no deben aparentar persistencia cuando PostgreSQL no está habilitado.');
    }
    console.log('✔ Asignaciones explícitas: expedientes cerrados por defecto y escritura fail-closed.');

    const restoredSession = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/auth/session`,
      authenticatedRequest(studentUser)
    );
    const sessionData = await restoredSession.json();
    const otherStudentProfile = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/students/stu-other`,
      authenticatedRequest(studentUser)
    );
    if (sessionData.data?.role !== 'STUDENT' || otherStudentProfile.status !== 403) {
      throw new Error('La sesión debe restaurarse desde la cookie y limitar al estudiante a su propio expediente.');
    }

    // 4. No confirmar una actualización de perfil que no puede persistirse en PostgreSQL
    const resProfileUpdate = await fetch(`http://localhost:${TEST_PORT}/api/v1/students/test-student-01/profile`, {
      method: 'PUT',
      ...authenticatedRequest(studentUser, { 'Content-Type': 'application/json', ...trustedOrigin }),
      body: JSON.stringify({
        fullName: 'Estudiante de prueba',
        identificationNumber: '0000000000',
        biography: '',
        avatarUrl: '',
        phone: '',
        companyName: '',
        scenarioCity: '',
        modality: 'Virtual'
      })
    });
    const dataProfileUpdate = await resProfileUpdate.json();
    if (resProfileUpdate.status !== 503 || dataProfileUpdate.success !== false) {
      throw new Error('La actualización de perfil no debe informar éxito si PostgreSQL no está conectado.');
    }
    console.log('✔ Actualización de perfil sin PostgreSQL: rechazada explícitamente para evitar pérdida de datos.');

    // 5. Probar analítica demográfica por carrera y sexo
    const resCareerStats = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/analytics/career-gender-stats`,
      authenticatedRequest(tutorUser)
    );
    const dataCareerStats = await resCareerStats.json();
    const careerCountSum = dataCareerStats.data?.byCareer
      ?.reduce((sum, career) => sum + career.total, 0);
    if (careerCountSum !== dataCareerStats.data?.totals?.totalStudents) {
      throw new Error('La distribución por carrera y sexo debe incluir todos los registros del período.');
    }
    console.log(`✔ Analítica Carrera x Sexo: ${dataCareerStats.data?.byCareer?.length} carreras analizadas, Total: ${dataCareerStats.data?.totals?.totalStudents} estudiantes (${dataCareerStats.data?.totals?.totalWomen} mujeres, ${dataCareerStats.data?.totals?.totalMen} hombres)`);

    // 6. Probar ampliación de plazo de contrato
    const resExtend = await fetch(`http://localhost:${TEST_PORT}/api/v1/tutor/extend-contract`, {
      method: 'POST',
      ...authenticatedRequest(tutorUser, { 'Content-Type': 'application/json', ...trustedOrigin }),
      body: JSON.stringify({
        studentId: 'test-student-01',
        newEndDate: '2026-12-30',
        reason: 'Ampliación de práctica por excelente desempeño'
      })
    });
    if (resExtend.status !== 403) {
      throw new Error('Un tutor no debe extender contratos de estudiantes que no tiene asignados.');
    }

    // 7. El resumen legal no debe incluir entregables con enlaces de archivos
    const resLegalSummary = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/gestor/students-legal-status`,
      authenticatedRequest(gestorUser)
    );
    const dataLegalSummary = await resLegalSummary.json();
    if (!resLegalSummary.ok || dataLegalSummary.data?.some(student => 'deliverables' in student || 'documents' in student)) {
      throw new Error('El resumen legal no debe incluir documentos ni enlaces de archivos.');
    }

    // 8. Probar que NO existan estudiantes ficticios en la matriz
    const resMatrix = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/tutor/students-matrix`,
      authenticatedRequest(tutorUser)
    );
    const dataMatrix = await resMatrix.json();
    const studentNames = dataMatrix.data?.map(s => s.full_name) || [];
    const unassignedStudentInMatrix = dataMatrix.data?.find(s => s.id === studentUser.id);
    if (unassignedStudentInMatrix) {
      throw new Error('El tutor no debe ver estudiantes sin asignación explícita.');
    }
    console.log(`✔ Matriz limitada a expedientes asignados (${studentNames.length} visibles).`);
    const hasFictitious = studentNames.some(name => ['Camila Morales', 'Santiago Arboleda', 'Valentina Zapata'].some(f => name.includes(f)));
    console.log(`✔ Verificación: ¿Estudiantes ficticios eliminados?: ${!hasFictitious ? 'SÍ, TOTALMENTE LIMPIO' : 'NO'}`);

    // 9. Los entregables aplicables deben corresponder al tipo de práctica.
    const resProfile = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/students/test-student-01`,
      authenticatedRequest(studentUser)
    );
    const dataProfile = await resProfile.json();
    const deliverables = dataProfile.data?.deliverables || [];
    const expectedGeneralCodes = ['ENT-03', 'ENT-05', 'ENT-08', 'ENT-10', 'ENT-11', 'ENT-12'];
    if (dataProfile.data?.identification_number !== '0000000000' ||
      dataProfile.data?.modality !== 'Virtual' ||
      dataProfile.data?.practice_type !== 'TALENTOS_IUD' ||
      deliverables.map(item => item.code).join(',') !== expectedGeneralCodes.join(',')) {
      throw new Error('El perfil inicial de Talentos IUD debe mostrar los seis entregables generales.');
    }
    const allEmpty = deliverables.every(d => d.status === 'PENDIENTE' && !d.file_name && !d.recording_url);
    console.log(`✔ Verificación: ¿Los entregables generales inician en blanco?: ${allEmpty ? 'SÍ, PENDIENTES' : 'NO'}`);

    const activeCatalog = await DatabaseService.getDeliverablesCatalog();
    if (activeCatalog.length !== 7 || !activeCatalog.some(item => item.code === 'ENT-13')) {
      throw new Error('El catálogo activo debe contener los requisitos generales y el acta de compromiso de Emprendimiento.');
    }
    if (!activeCatalog.find(item => item.code === 'ENT-11')?.requires_recording) {
      throw new Error('La evaluación final debe solicitar el enlace de grabación de la reunión.');
    }

    const finalEvaluation = await DatabaseService.submitDeliverable({
      studentId: 'test-student-01',
      deliverableId: 'del-11',
      recordingUrl: 'https://meet.google.com/test-link'
    });
    if (finalEvaluation.recording_url !== 'https://meet.google.com/test-link') {
      throw new Error('La evaluación final debe guardar el enlace de Meet registrado.');
    }

    let hiddenDeliverableRejected = false;
    try {
      await DatabaseService.submitDeliverable({
        studentId: 'test-student-01',
        deliverableId: 'del-01',
        fileName: 'requisito-no-aplicable.pdf'
      });
    } catch (error) {
      hiddenDeliverableRejected = error.status === 400;
    }
    if (!hiddenDeliverableRejected) {
      throw new Error('El backend no debe aceptar entregables que no correspondan al tipo de práctica.');
    }

    let invalidAgendaRejected = false;
    try {
      await DatabaseService.submitDeliverable({
        studentId: 'test-student-01',
        deliverableId: 'del-05',
        fileName: 'agenda-invalida.pdf',
        weeklyHours: { monday: 25, tuesday: 0, wednesday: 0, thursday: 0, friday: 0 }
      });
    } catch (error) {
      invalidAgendaRejected = error.status === 400;
    }
    if (!invalidAgendaRejected) {
      throw new Error('La agenda semanal debe rechazar horas fuera del rango permitido.');
    }

    const emptyStatsResponse = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/analytics/stats`,
      authenticatedRequest(tutorUser)
    );
    const emptyStats = await emptyStatsResponse.json();
    const allDocumentCountsAreZero = emptyStats.data?.deliverablesStatusSummary?.documentsByDeliverable
      ?.every(document => document.submittedCount === 0 && document.percentage === 0);
    if (!allDocumentCountsAreZero) {
      throw new Error('Las gráficas documentales deben iniciar con conteos y porcentajes en cero.');
    }
    const analyticsStats = emptyStats.data;
    const practiceTypeTotal = analyticsStats?.studentsByPracticeType
      ?.reduce((sum, item) => sum + item.count, 0);
    const facultyTotal = analyticsStats?.studentsByFaculty
      ?.reduce((sum, item) => sum + item.count, 0);
    const programTotal = analyticsStats?.studentsByProgram
      ?.reduce((sum, item) => sum + item.count, 0);
    if (practiceTypeTotal !== analyticsStats.totalStudents ||
        facultyTotal !== analyticsStats.totalStudents ||
        programTotal !== analyticsStats.totalStudents ||
        analyticsStats.practiceStatusSummary?.total !== analyticsStats.totalStudents) {
      throw new Error('Los indicadores dinámicos deben distribuir el total del período sin omitir registros.');
    }
    console.log('✔ Indicadores institucionales: tipo de práctica, facultad, programa y estado coinciden con el total del período.');
    const gestorIndicators = await DatabaseService.getGestorIndicators();
    if ('arlComplianceRate' in gestorIndicators.summary ||
        'companySatisfactionScore' in gestorIndicators.summary ||
        'studentAttentionQualityScore' in gestorIndicators.summary ||
        gestorIndicators.satisfactionMetrics) {
      throw new Error('Los indicadores sin fuente de datos no deben presentar resultados de ejemplo.');
    }
    console.log('✔ Indicadores sin fuente de datos: no se presentan porcentajes o encuestas ficticias.');

    const uploadForm = new FormData();
    uploadForm.append('studentId', 'test-student-01');
    uploadForm.append('deliverableId', 'del-05');
    uploadForm.append('weeklyHours', JSON.stringify({
      monday: 8,
      tuesday: 8,
      wednesday: 8,
      thursday: 8,
      friday: 8
    }));
    uploadForm.append('file', new Blob(['documento de prueba'], { type: 'application/pdf' }), 'documento-prueba.pdf');
    const uploadResponse = await fetch(`http://localhost:${TEST_PORT}/api/v1/deliverables/upload`, {
      method: 'POST',
      headers: {
        Cookie: `iud_session=${createSessionToken(studentUser)}`,
        ...trustedOrigin
      },
      body: uploadForm
    });
    const uploadResult = await uploadResponse.json();
    uploadedFileName = uploadResult.data?.file_name;
    if (!uploadResponse.ok || !uploadedFileName || uploadResult.data?.weekly_hours?.total !== 40) {
      throw new Error(`No fue posible probar la carga documental: ${uploadResult.message}`);
    }
    if (uploadResult.data?.file_url) {
      throw new Error('Las cargas nuevas no deben publicar una URL directa del archivo.');
    }
    if (!uploadResult.data?.original_file_name || !/^[0-9a-f-]+\.pdf$/i.test(uploadedFileName)) {
      throw new Error('Los archivos deben almacenarse con nombre opaco y conservar el nombre original por separado.');
    }

    const publicUploadResponse = await fetch(`http://localhost:${TEST_PORT}/uploads/${encodeURIComponent(uploadedFileName)}`);
    const apiDownloadResponse = await fetch(`http://localhost:${TEST_PORT}/api/v1/files/${encodeURIComponent(uploadedFileName)}/download`);
    if (publicUploadResponse.status !== 404 || apiDownloadResponse.status !== 401) {
      throw new Error('Los archivos subidos no deben estar disponibles mediante rutas públicas.');
    }
    const unauthorizedDownload = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/files/${encodeURIComponent(uploadedFileName)}/download`,
      authenticatedRequest(tutorUser)
    );
    const ownerDownload = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/files/${encodeURIComponent(uploadedFileName)}/download`,
      authenticatedRequest(studentUser)
    );
    const downloadedContent = await ownerDownload.text();
    if (unauthorizedDownload.status !== 403 || !ownerDownload.ok || downloadedContent !== 'documento de prueba') {
      throw new Error('Solo el estudiante dueño del expediente debe descargar el archivo cifrado.');
    }
    console.log('✔ Archivos cifrados: descarga privada autorizada y acceso ajeno rechazado.');

    const updatedStatsResponse = await fetch(
      `http://localhost:${TEST_PORT}/api/v1/analytics/stats`,
      authenticatedRequest(tutorUser)
    );
    const updatedStats = await updatedStatsResponse.json();
    const submittedDocument = updatedStats.data?.deliverablesStatusSummary?.documentsByDeliverable
      ?.find(document => document.code === 'ENT-05');
    if (submittedDocument?.submittedCount !== 1 || submittedDocument?.percentage !== 100) {
      throw new Error('La gráfica documental no reflejó la agenda semanal recién cargada.');
    }
    console.log('✔ Agenda semanal: registra horas de lunes a viernes, calcula el total y actualiza la analítica.');

    const entrepreneurshipStudent = await DatabaseService.createStudentManually({
      fullName: 'Estudiante de Emprendimiento',
      email: 'entrepreneurship.student@est.iudigital.edu.co',
      programId: 'prog-0',
      companyName: 'Emprendimiento estudiantil',
      scenarioCity: 'Medellín',
      modality: 'Virtual',
      practiceType: 'EMPRENDIMIENTO',
      academicPeriod: '2026-2'
    });
    const entrepreneurshipProfile = await DatabaseService.getStudentById(entrepreneurshipStudent.id);
    const expectedEntrepreneurshipCodes = ['ENT-13', 'ENT-11', 'ENT-12'];
    if (entrepreneurshipProfile.deliverables.map(item => item.code).join(',') !== expectedEntrepreneurshipCodes.join(',')) {
      throw new Error('Emprendimiento debe requerir únicamente el acta de compromiso, evaluación final y cierre.');
    }
    console.log('✔ Entregables de Emprendimiento: acta de compromiso, evaluación final y cierre.');

    console.log('--- TODAS LAS REGLAS ACTUALIZADAS DEL BACKEND FUNCIONAN ---');
  } catch (err) {
    console.error('❌ Error en pruebas:', err);
    process.exitCode = 1;
  } finally {
    StorageService.deleteFile(uploadedFileName);
    testServer.close(() => {
      console.log('[Test] Servidor de prueba cerrado.');
    });
  }
});
