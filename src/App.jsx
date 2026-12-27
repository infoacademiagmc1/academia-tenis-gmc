import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Calendar,
  ShoppingBag,
  Activity,
  Clock,
  Building2,
  ClipboardList,
  CheckCircle2,
  Plus,
  Trash2,
  Search,
  Edit3,
  Download,
  MessageCircle,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Dumbbell,
  Trophy,
  RefreshCw,
  LogOut,
  X,
  Check,
  DollarSign,
  Euro,
  Cloud,
  CloudOff
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// ==========================================
// CONFIGURACIÓN DE NUBE (GOOGLE CLOUD / FIRESTORE)
// ==========================================
let cloudDb = null;
let cloudAuth = null;
let cloudAppId = 'academia-de-tenis-gmc';
let cloudReady = false;

// 👇 Pega aquí los valores exactos de tu proyecto Firebase "academia-de-tenis-gmc"
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'REEMPLAZA_CON_TU_API_KEY',
  authDomain: 'academia-de-tenis-gmc.firebaseapp.com',
  projectId: 'academia-de-tenis-gmc',
  storageBucket: 'academia-de-tenis-gmc.appspot.com',
  messagingSenderId: 'REEMPLAZA_CON_TU_MESSAGING_SENDER_ID',
  appId: 'REEMPLAZA_CON_TU_APP_ID'
};

try {
  // Opción A: desde variable de entorno en Vercel (VITE_FIREBASE_CONFIG)
  const envFirebaseConfig =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_CONFIG
      ? JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG)
      : null;

  // Opción B: objeto DEFAULT_FIREBASE_CONFIG de academia-de-tenis-gmc
  const hasRealDefaultConfig =
    DEFAULT_FIREBASE_CONFIG.apiKey &&
    !DEFAULT_FIREBASE_CONFIG.apiKey.startsWith('REEMPLAZA_CON_TU_');

  const firebaseConfig =
    envFirebaseConfig ||
    (typeof __firebase_config !== 'undefined' && __firebase_config
      ? JSON.parse(__firebase_config)
      : hasRealDefaultConfig
      ? DEFAULT_FIREBASE_CONFIG
      : null);

  if (firebaseConfig && firebaseConfig.projectId) {
    const firebaseApp = initializeApp(firebaseConfig);
    cloudAuth = getAuth(firebaseApp);
    cloudDb = getFirestore(firebaseApp);
    const rawAppId =
      (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_ID) ||
      (typeof __app_id !== 'undefined' && __app_id ? __app_id : 'academia-de-tenis-gmc');
    // Evitar barras "/" en el ID de documento de Firestore
    cloudAppId = String(rawAppId).replace(/[\/\\]+/g, '_');
    cloudReady = true;
  }
} catch (err) {
  cloudReady = false;
}

// ==========================================
// DATOS INICIALES COMPARTIDOS (GMC)
// ==========================================
const INITIAL_STUDENTS = [
  {
    id: 'stu-1',
    name: 'Carlos Mendoza',
    phone: '+58 412 555 0101',
    type: 'Tenis',
    level: 'Adultos Intermedio',
    campus: 'Sede Parque El Retiro',
    tuitionEur: 60,
    tuitionPaid: false,
    notes: 'Prefiere horario de la tarde'
  },
  {
    id: 'stu-2',
    name: 'Valeria Torres',
    phone: '+58 414 555 0202',
    type: 'Tenis',
    level: 'Juvenil Competencia',
    campus: 'Sede Parque El Retiro',
    tuitionEur: 75,
    tuitionPaid: true,
    notes: 'Atleta de alto rendimiento'
  },
  {
    id: 'stu-3',
    name: 'Mateo Silva',
    phone: '+58 424 555 0303',
    type: 'GYM GMC',
    level: 'Preparación Física',
    campus: 'Sede Parque El Retiro',
    tuitionEur: 40,
    tuitionPaid: false,
    notes: 'Salón GYM GMC'
  },
  {
    id: 'stu-4',
    name: 'Sofía Herrera',
    phone: '+58 412 555 0404',
    type: 'Tenis',
    level: 'Principiante',
    campus: 'La Casona',
    tuitionEur: 55,
    tuitionPaid: false,
    notes: 'Entrena martes y jueves'
  }
];

const INITIAL_INVENTORY = [
  { id: 'inv-1', name: 'Tubo de Pelotas Wilson (3u)', priceUsd: 10, stock: 18, campus: 'Sede Parque El Retiro' },
  { id: 'inv-2', name: 'Overgrip Yonex', priceUsd: 4, stock: 35, campus: 'Sede Parque El Retiro' },
  { id: 'inv-3', name: 'Gatorade 500ml', priceUsd: 2.5, stock: 24, campus: 'Sede Parque El Retiro' },
  { id: 'inv-4', name: 'Agua Mineral 600ml', priceUsd: 1, stock: 40, campus: 'Sede Parque El Retiro' },
  { id: 'inv-5', name: 'Antivibrador', priceUsd: 5, stock: 8, campus: 'Sede Parque El Retiro' },
  { id: 'inv-6', name: 'Tubo de Pelotas Wilson (3u)', priceUsd: 10, stock: 6, campus: 'La Casona' },
  { id: 'inv-7', name: 'Overgrip Yonex', priceUsd: 4, stock: 14, campus: 'La Casona' },
  { id: 'inv-8', name: 'Agua Mineral 600ml', priceUsd: 1, stock: 20, campus: 'La Casona' }
];

const INITIAL_STORE_SALES = [
  {
    id: 'sale-1',
    date: '2026-12-26',
    studentId: 'stu-1',
    studentName: 'Carlos Mendoza',
    items: [
      { name: 'Gatorade 500ml', qty: 1, priceUsd: 2.5 },
      { name: 'Overgrip Yonex', qty: 1, priceUsd: 4 }
    ],
    totalUsd: 6.5,
    paid: false,
    registeredBy: 'Margaret Blanco'
  },
  {
    id: 'sale-2',
    date: '2026-12-25',
    studentId: 'stu-2',
    studentName: 'Valeria Torres',
    items: [{ name: 'Tubo de Pelotas Wilson (3u)', qty: 1, priceUsd: 10 }],
    totalUsd: 10,
    paid: true,
    registeredBy: 'Margaret Blanco'
  }
];

const INITIAL_SCHEDULE = [
  {
    id: 'sch-1',
    area: 'Tenis',
    campus: 'Sede Parque El Retiro',
    court: 'Cancha 1',
    day: 'Lunes',
    time: '04:00 PM',
    duration: '1 hora',
    level: 'Adultos Intermedio',
    coach: 'Profe Gabo',
    students: 'Carlos Mendoza, Luis Gómez'
  },
  {
    id: 'sch-2',
    area: 'Tenis',
    campus: 'Sede Parque El Retiro',
    court: 'Cancha 1',
    day: 'Miércoles',
    time: '04:00 PM',
    duration: '2 horas',
    level: 'Juvenil Competencia',
    coach: 'Profe Gabo',
    students: 'Valeria Torres, Andrés Díaz'
  },
  {
    id: 'sch-3',
    area: 'Tenis',
    campus: 'La Casona',
    court: 'Cancha 1',
    day: 'Martes',
    time: '05:00 PM',
    duration: '1 hora',
    level: 'Principiante',
    coach: 'Profe Rafa',
    students: 'Sofía Herrera'
  },
  {
    id: 'sch-4',
    area: 'GYM GMC',
    campus: 'Sede Parque El Retiro',
    court: 'Salón GYM GMC',
    day: 'Lunes',
    time: '05:00 PM',
    duration: '1 hora',
    level: 'Preparación Física',
    coach: 'Profe Rafa',
    students: 'Mateo Silva, Valeria Torres'
  }
];

const INITIAL_EXPENSES = [
  {
    id: 'exp-1',
    date: '2026-12-20',
    category: 'Pago de Sede / Alquiler',
    campus: 'Sede Parque El Retiro',
    description: 'Mensualidad cancha y salón GYM GMC',
    amountUsd: 450
  },
  {
    id: 'exp-2',
    date: '2026-12-22',
    category: 'Material Deportivo',
    campus: 'La Casona',
    description: 'Cesta de pelotas y conos',
    amountUsd: 65
  }
];

const INITIAL_LEADS = [
  {
    id: 'ld-1',
    createdDate: '2026-12-26',
    name: 'Ricardo Peña',
    phone: '+58 414 555 0909',
    interest: 'Tenis',
    level: 'Intermedio',
    trainedBefore: '',
    status: 'Por contactar',
    registeredBy: 'Margaret Blanco'
  },
  {
    id: 'ld-2',
    createdDate: '2026-12-25',
    name: 'Camila Rojas',
    phone: '+58 412 555 0808',
    interest: 'GYM GMC',
    level: '',
    trainedBefore: 'Sí',
    status: 'Evaluación agendada',
    registeredBy: 'Margaret Blanco'
  }
];

const INITIAL_TASKS = [
  {
    id: 'tsk-1',
    title: 'Confirmar pelotas para torneo interno',
    priority: 'Urgente',
    dueDate: '2026-12-26',
    assignedBy: 'Gabriel Miranda',
    assignedTo: 'Margaret Blanco',
    completed: false
  },
  {
    id: 'tsk-2',
    title: 'Revisar stock de overgrips en oficina',
    priority: 'Media',
    dueDate: '2026-12-27',
    assignedBy: 'Judith Cañizalez',
    assignedTo: 'Margaret Blanco',
    completed: false
  },
  {
    id: 'tsk-3',
    title: 'Enviar recordatorios de pago del mes',
    priority: 'Normal',
    dueDate: '2026-12-26',
    assignedBy: 'Gabriel Miranda',
    assignedTo: 'Judith Cañizalez',
    completed: true
  }
];

const INITIAL_MAKEUPS = [
  {
    id: 'mk-1',
    studentName: 'Carlos Mendoza',
    reason: 'Lluvia',
    day: 'Viernes',
    time: '04:00 PM',
    duration: '1 hora',
    coach: 'Profe Gabo',
    campus: 'Sede Parque El Retiro',
    status: 'Programada'
  },
  {
    id: 'mk-2',
    studentName: 'Valeria Torres',
    reason: 'Invitación del entrenador',
    day: 'Sábado',
    time: '09:00 AM',
    duration: '2 horas',
    coach: 'Profe Gabo',
    campus: 'Sede Parque El Retiro',
    status: 'Realizada'
  }
];

const INITIAL_TOURNAMENTS = [
  {
    id: 'trn-1',
    name: 'Torneo Navideño GMC 2026',
    date: '2026-12-28',
    campus: 'Sede Parque El Retiro',
    category: 'Juvenil y Adultos',
    notes: 'Inscripciones abiertas con Margaret'
  }
];

const INITIAL_AUDIT = [
  {
    id: 'au-1',
    date: '2026-12-26 09:00 AM',
    user: 'Sistema',
    action: 'Academia de Tenis GMC inicializada con doble tasa (EUR/USD)'
  }
];

const STAFF_SESSIONS = [
  {
    id: 'owner',
    label: 'Gabriel Miranda (Dueño)',
    name: 'Gabriel Miranda',
    roleTitle: 'Dueño',
    panel: 'gabriel',
    accessLevel: 'owner',
    staffAttendanceId: null,
    coachName: null,
    username: 'gabriel.dueno',
    pin: '1001'
  },
  {
    id: 'judith',
    label: 'Judith Cañizalez (Admin.)',
    name: 'Judith Cañizalez',
    roleTitle: 'Administradora',
    panel: 'judith',
    accessLevel: 'admin',
    staffAttendanceId: null,
    coachName: null,
    username: 'judith',
    pin: '2002'
  },
  {
    id: 'margaret',
    label: 'Margaret Blanco (Coord.)',
    name: 'Margaret Blanco',
    roleTitle: 'Coordinadora',
    panel: 'margaret',
    accessLevel: 'coordinator',
    staffAttendanceId: 'stf-1',
    coachName: null,
    username: 'margaret',
    pin: '3003'
  },
  {
    id: 'director',
    label: 'Gabriel Miranda (Director)',
    name: 'Gabriel Miranda',
    roleTitle: 'Director',
    panel: 'gabriel',
    accessLevel: 'director',
    staffAttendanceId: null,
    coachName: null,
    username: 'gabriel.director',
    pin: '4004'
  },
  {
    id: 'hector',
    label: 'Hector Miranda (Entrenador)',
    name: 'Hector Miranda',
    roleTitle: 'Entrenador',
    panel: 'coach',
    accessLevel: 'coach',
    staffAttendanceId: 'stf-2',
    coachName: 'Hector Miranda',
    username: 'hector',
    pin: '5005'
  },
  {
    id: 'rafael',
    label: 'Rafael Fuenmayor (Entrenador)',
    name: 'Rafael Fuenmayor',
    roleTitle: 'Entrenador',
    panel: 'coach',
    accessLevel: 'coach',
    staffAttendanceId: 'stf-3',
    coachName: 'Rafael Fuenmayor',
    username: 'rafael',
    pin: '6006'
  }
];

const INITIAL_STAFF_ATTENDANCE = [
  {
    id: 'stf-1',
    name: 'Margaret Blanco',
    role: 'Coordinadora',
    campus: 'Sede Parque El Retiro',
    checkIn: '08:00 AM',
    checkOut: '',
    status: 'Presente'
  },
  {
    id: 'stf-2',
    name: 'Hector Miranda',
    role: 'Entrenador',
    campus: 'Sede Parque El Retiro',
    checkIn: '03:55 PM',
    checkOut: '',
    status: 'Presente'
  },
  {
    id: 'stf-3',
    name: 'Rafael Fuenmayor',
    role: 'Entrenador',
    campus: 'La Casona',
    checkIn: '',
    checkOut: '',
    status: 'Por llegar'
  },
  {
    id: 'stf-4',
    name: 'Gabriel Miranda',
    role: 'Director',
    campus: 'Sede Parque El Retiro',
    checkIn: '',
    checkOut: '',
    status: 'Por llegar'
  }
];

const INITIAL_MONTHLY_PLANS = [
  {
    id: 'pln-1',
    month: 'Diciembre 2026',
    coach: 'Hector Miranda',
    title: 'Plan Técnico y Táctico — Cierre de Año',
    focus: 'Consistencia de fondo, saque con efecto y juegos de puntos bajo presión.',
    weeks: {
      w1: 'Control de derecha y revés cruzado con profundidad',
      w2: 'Saque con efecto y resto agresivo',
      w3: 'Transición a la red y voleas',
      w4: 'Partidos de práctica y cierre bajo presión'
    },
    docUrl: '',
    sentBy: 'Gabriel Miranda',
    sentDate: '2026-12-01'
  },
  {
    id: 'pln-2',
    month: 'Diciembre 2026',
    coach: 'Rafael Fuenmayor',
    title: 'Plan Iniciación y GYM GMC',
    focus: 'Coordinación ojo-mano, desplazamientos cortos y fuerza base funcional.',
    weeks: {
      w1: 'Agarre continental y control de bola',
      w2: 'Desplazamientos laterales y equilibrio',
      w3: 'Fuerza base y circuito funcional GYM GMC',
      w4: 'Juegos de precisión y evaluación mensual'
    },
    docUrl: '',
    sentBy: 'Gabriel Miranda',
    sentDate: '2026-12-01'
  }
];

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const HOURS = ['08:00 AM', '09:00 AM', '10:00 AM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'];

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
function App() {
  const [staffAccounts, setStaffAccounts] = useState(STAFF_SESSIONS);
  const [sessionId, setSessionId] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState({
    username: '',
    currentPin: '',
    newPin: '',
    confirmPin: ''
  });
  const [accountError, setAccountError] = useState('');
  const currentSession = staffAccounts.find((s) => s.id === sessionId) || staffAccounts[0];
  const role = currentSession.panel;
  const activeCoach = currentSession.coachName || 'Hector Miranda';
  const [toast, setToast] = useState('');
  const [cloudUser, setCloudUser] = useState(null);
  const [cloudStatus, setCloudStatus] = useState(cloudReady ? 'connecting' : 'local');
  const isHydratingFromCloud = useRef(false);

  const [eurRate, setEurRate] = useState(65.5);
  const [usdRate, setUsdRate] = useState(58.2);

  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [storeSales, setStoreSales] = useState(INITIAL_STORE_SALES);
  const [schedule, setSchedule] = useState(INITIAL_SCHEDULE);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [makeups, setMakeups] = useState(INITIAL_MAKEUPS);
  const [tournaments, setTournaments] = useState(INITIAL_TOURNAMENTS);
  const [auditLog, setAuditLog] = useState(INITIAL_AUDIT);
  const [staffAttendance, setStaffAttendance] = useState(INITIAL_STAFF_ATTENDANCE);
  const [monthlyPlans, setMonthlyPlans] = useState(INITIAL_MONTHLY_PLANS);
  const [studentAttendance, setStudentAttendance] = useState({
    'stu-1': 'Presente',
    'stu-2': 'Presente',
    'stu-3': 'Por confirmar',
    'stu-4': 'Presente'
  });
  const [biweeklyAttendanceAlerts, setBiweeklyAttendanceAlerts] = useState({
    'stu-1': { lates: 1, absences: 0, reviewed: false },
    'stu-2': { lates: 0, absences: 0, reviewed: true },
    'stu-3': { lates: 0, absences: 1, reviewed: false },
    'stu-4': { lates: 0, absences: 0, reviewed: true }
  });
  const [studentAttendanceCalendar, setStudentAttendanceCalendar] = useState({
    'stu-1': {
      '2026-12-14': 'Presente',
      '2026-12-16': 'Retardo',
      '2026-12-18': 'Presente',
      '2026-12-21': 'Presente',
      '2026-12-23': 'Presente',
      '2026-12-26': 'Presente'
    },
    'stu-2': {
      '2026-12-16': 'Presente',
      '2026-12-19': 'Presente',
      '2026-12-23': 'Presente',
      '2026-12-26': 'Presente'
    },
    'stu-3': {
      '2026-12-14': 'Presente',
      '2026-12-18': 'Falta',
      '2026-12-21': 'Presente',
      '2026-12-26': 'Por confirmar'
    },
    'stu-4': {
      '2026-12-15': 'Presente',
      '2026-12-17': 'Presente',
      '2026-12-22': 'Presente',
      '2026-12-26': 'Presente'
    }
  });
  const [selectedCalendarStudentId, setSelectedCalendarStudentId] = useState('stu-1');
  const [rainGroupNotifications, setRainGroupNotifications] = useState([]);
  const [selectedCoachGroupId, setSelectedCoachGroupId] = useState('all');
  const [inventoryNotices, setInventoryNotices] = useState([]);
  const [inventoryNoticeForm, setInventoryNoticeForm] = useState({
    campus: 'La Casona',
    productName: '',
    note: ''
  });
  const [courtNotes, setCourtNotes] = useState([]);
  const [courtNoteForm, setCourtNoteForm] = useState({
    category: 'Sede',
    campus: 'Sede Parque El Retiro',
    studentName: '',
    note: ''
  });
  const [ownerNotices, setOwnerNotices] = useState([]);
  const [ownerNoticeForm, setOwnerNoticeForm] = useState({
    campus: 'La Casona',
    priority: 'Normal',
    note: ''
  });
  const [staffPayments, setStaffPayments] = useState([
    {
      id: 'pay-1',
      staffName: 'Margaret Blanco',
      date: '2026-12-15',
      amount: 120,
      currency: 'USD',
      method: 'Pago Móvil / Transferencia',
      concept: 'Quincena 1 Diciembre 2026',
      receiptImage: '',
      receiptName: '',
      registeredBy: 'Judith Cañizalez',
      seenByStaff: true
    }
  ]);
  const [newStaffPayment, setNewStaffPayment] = useState({
    staffName: 'Margaret Blanco',
    date: '2026-12-26',
    amount: '',
    currency: 'USD',
    method: 'Efectivo (Billetes)',
    concept: '',
    receiptImage: '',
    receiptName: ''
  });
  const [previewReceipt, setPreviewReceipt] = useState(null);

  // Autenticación anónima en Firebase para habilitar sincronización en tiempo real
  useEffect(() => {
    if (!cloudReady || !cloudAuth) return;
    const unsubscribeAuth = onAuthStateChanged(cloudAuth, async (user) => {
      if (user) {
        setCloudUser(user);
      } else {
        try {
          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(cloudAuth, __initial_auth_token);
          } else {
            await signInAnonymously(cloudAuth);
          }
        } catch (err) {
          setCloudStatus('error');
        }
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!cloudReady || !cloudDb || !cloudUser) return;
    const safeAppId = String(cloudAppId || 'academia-de-tenis-gmc').replace(/[\/\\]+/g, '_');
    const stateDocRef = doc(cloudDb, 'artifacts', safeAppId, 'public', 'data', 'gmc_academy', 'state');
    const unsubscribe = onSnapshot(
      stateDocRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setCloudStatus('synced');
          return;
        }
        const data = snapshot.data();
        isHydratingFromCloud.current = true;
        try {
          if (typeof data.eurRate === 'number') setEurRate(data.eurRate);
          if (typeof data.usdRate === 'number') setUsdRate(data.usdRate);
          if (Array.isArray(data.students)) setStudents(data.students);
          if (Array.isArray(data.inventory)) setInventory(data.inventory);
          if (Array.isArray(data.storeSales)) setStoreSales(data.storeSales);
          if (Array.isArray(data.schedule)) setSchedule(data.schedule);
          if (Array.isArray(data.expenses)) setExpenses(data.expenses);
          if (Array.isArray(data.leads)) setLeads(data.leads);
          if (Array.isArray(data.tasks)) setTasks(data.tasks);
          if (Array.isArray(data.makeups)) setMakeups(data.makeups);
          if (Array.isArray(data.tournaments)) setTournaments(data.tournaments);
          if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
          if (Array.isArray(data.staffAttendance)) setStaffAttendance(data.staffAttendance);
          if (Array.isArray(data.monthlyPlans)) setMonthlyPlans(data.monthlyPlans);
          if (data.studentAttendance && typeof data.studentAttendance === 'object') {
            setStudentAttendance(data.studentAttendance);
          }
          if (data.biweeklyAttendanceAlerts && typeof data.biweeklyAttendanceAlerts === 'object') {
            setBiweeklyAttendanceAlerts(data.biweeklyAttendanceAlerts);
          }
          if (data.studentAttendanceCalendar && typeof data.studentAttendanceCalendar === 'object') {
            setStudentAttendanceCalendar(data.studentAttendanceCalendar);
          }
          if (Array.isArray(data.rainGroupNotifications)) {
            setRainGroupNotifications(data.rainGroupNotifications);
          }
          if (Array.isArray(data.inventoryNotices)) {
            setInventoryNotices(data.inventoryNotices);
          }
          if (Array.isArray(data.courtNotes)) {
            setCourtNotes(data.courtNotes);
          }
          if (Array.isArray(data.ownerNotices)) {
            setOwnerNotices(data.ownerNotices);
          }
          if (Array.isArray(data.staffPayments)) {
            setStaffPayments(data.staffPayments);
          }
          if (Array.isArray(data.staffAccounts) && data.staffAccounts.length > 0) {
            setStaffAccounts(data.staffAccounts);
          }
          setCloudStatus('synced');
        } finally {
          setTimeout(() => {
            isHydratingFromCloud.current = false;
          }, 120);
        }
      },
      () => {
        setCloudStatus('error');
      }
    );
    return () => unsubscribe();
  }, [cloudUser]);

  useEffect(() => {
    if (!cloudReady || !cloudDb || !cloudUser || isHydratingFromCloud.current) return;
    const timer = setTimeout(async () => {
      try {
        setCloudStatus('saving');
        const safeAppId = String(cloudAppId || 'academia-de-tenis-gmc').replace(/[\/\\]+/g, '_');
        const stateDocRef = doc(cloudDb, 'artifacts', safeAppId, 'public', 'data', 'gmc_academy', 'state');
        await setDoc(
          stateDocRef,
          {
            eurRate,
            usdRate,
            students,
            inventory,
            storeSales,
            schedule,
            expenses,
            leads,
            tasks,
            makeups,
            tournaments,
            auditLog,
            staffAttendance,
            monthlyPlans,
            studentAttendance,
            biweeklyAttendanceAlerts,
            studentAttendanceCalendar,
            rainGroupNotifications,
            inventoryNotices,
            courtNotes,
            ownerNotices,
            staffPayments,
            staffAccounts,
            updatedAt: new Date().toISOString()
          },
          { merge: true }
        );
        setCloudStatus('synced');
      } catch (err) {
        setCloudStatus('error');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [
    cloudUser,
    eurRate,
    usdRate,
    students,
    inventory,
    storeSales,
    schedule,
    expenses,
    leads,
    tasks,
    makeups,
    tournaments,
    auditLog,
    staffAttendance,
    monthlyPlans,
    studentAttendance,
    biweeklyAttendanceAlerts,
    studentAttendanceCalendar,
    rainGroupNotifications,
    inventoryNotices,
    courtNotes,
    ownerNotices,
    staffPayments,
    staffAccounts
  ]);

  const [judithTab, setJudithTab] = useState('students');
  const [margaretTab, setMargaretTab] = useState('store');
  const [gabrielTab, setGabrielTab] = useState('dashboard');
  const [coachTab, setCoachTab] = useState('schedule');

  useEffect(() => {
    const ownerTabs = ['dashboard', 'students', 'staff', 'store_expenses', 'audit'];
    const directorTabs = [
      'dashboard',
      'students',
      'staff',
      'leads',
      'tasks',
      'store_expenses',
      'schedule',
      'plans',
      'payments',
      'audit'
    ];
    const allowedTabs = currentSession.accessLevel === 'owner' ? ownerTabs : directorTabs;
    if (currentSession.panel === 'gabriel' && !allowedTabs.includes(gabrielTab)) {
      setGabrielTab('dashboard');
    }
  }, [currentSession.id, currentSession.accessLevel, currentSession.panel, gabrielTab]);

  const [studentSearch, setStudentSearch] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    phone: '',
    type: 'Tenis',
    level: 'Principiante',
    campus: 'Sede Parque El Retiro',
    tuitionEur: 60,
    tuitionPaid: false,
    notes: ''
  });
  const [inventoryCampusFilter, setInventoryCampusFilter] = useState('Sede Parque El Retiro');
  const [leadsView, setLeadsView] = useState('list');
  const [tasksView, setTasksView] = useState('board');
  const [selectedTaskDate] = useState('2026-12-26');

  const [newProduct, setNewProduct] = useState({ name: '', priceUsd: '', stock: '' });
  const [posCart, setPosCart] = useState({ studentId: 'stu-1', productId: 'inv-1', qty: 1, paid: false });
  const [newExpense, setNewExpense] = useState({
    category: 'Pago de Sede / Alquiler',
    campus: 'Sede Parque El Retiro',
    description: '',
    amountUsd: ''
  });
  const [newLead, setNewLead] = useState({
    name: '',
    phone: '',
    interest: 'Tenis',
    level: 'Principiante',
    trainedBefore: 'No'
  });
  const [newTask, setNewTask] = useState({
    title: '',
    priority: 'Media',
    dueDate: '2026-12-26',
    assignedTo: 'Margaret Blanco'
  });
  const [newMakeup, setNewMakeup] = useState({
    studentName: 'Carlos Mendoza',
    reason: 'Lluvia',
    day: 'Viernes',
    time: '04:00 PM',
    duration: '1 hora',
    coach: 'Hector Miranda',
    campus: 'Sede Parque El Retiro'
  });
  const [newTournament, setNewTournament] = useState({
    name: '',
    date: '2026-12-30',
    campus: 'Sede Parque El Retiro',
    category: '',
    notes: ''
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const addAudit = (user, action) => {
    const nowStr = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    setAuditLog((prev) => [
      { id: `au-${Date.now()}`, date: `2026-12-26 ${nowStr}`, user, action },
      ...prev
    ]);
  };

  const getStudentStoreDebtUsd = (studentId) =>
    storeSales
      .filter((s) => s.studentId === studentId && !s.paid)
      .reduce((sum, s) => sum + s.totalUsd, 0);

  const getMakeupStats = (studentName) => {
    const list = makeups.filter((m) => m.studentName.toLowerCase() === studentName.toLowerCase());
    const pendingRecover = list.filter(
      (m) => m.status === 'Programada' && (m.reason === 'Lluvia' || m.reason === 'Falta del entrenador')
    ).length;
    const recovered = list.filter(
      (m) => m.status === 'Realizada' && (m.reason === 'Lluvia' || m.reason === 'Falta del entrenador')
    ).length;
    const invitations = list.filter((m) => m.reason === 'Invitación del entrenador').length;
    return { pendingRecover, recovered, invitations };
  };

  const handleAddProduct = () => {
    if (!newProduct.name.trim() || !newProduct.priceUsd) return;
    const item = {
      id: `inv-${Date.now()}`,
      name: newProduct.name.trim(),
      priceUsd: parseFloat(newProduct.priceUsd) || 0,
      stock: parseInt(newProduct.stock, 10) || 0,
      campus: inventoryCampusFilter
    };
    setInventory((prev) => [...prev, item]);
    addAudit('Judith Cañizalez', `Agregó producto al inventario (${item.campus}): ${item.name}`);
    setNewProduct({ name: '', priceUsd: '', stock: '' });
    notify(`Producto agregado a ${item.campus}`);
  };

  const handleAdjustStock = (id, delta) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, stock: Math.max(0, item.stock + delta) } : item
      )
    );
  };

  const handleRegisterSale = () => {
    const student = students.find((s) => s.id === posCart.studentId);
    const product = inventory.find((p) => p.id === posCart.productId);
    if (!student || !product) return;
    const qty = Math.max(1, parseInt(posCart.qty, 10) || 1);
    if (product.stock < qty) {
      notify('Stock insuficiente para esta venta');
      return;
    }
    const totalUsd = product.priceUsd * qty;
    const sale = {
      id: `sale-${Date.now()}`,
      date: '2026-12-26',
      studentId: student.id,
      studentName: student.name,
      items: [{ name: product.name, qty, priceUsd: product.priceUsd }],
      totalUsd,
      paid: posCart.paid,
      registeredBy: 'Margaret Blanco'
    };
    setStoreSales((prev) => [sale, ...prev]);
    handleAdjustStock(product.id, -qty);
    addAudit('Margaret Blanco', `Venta tienda a ${student.name}: ${qty}x ${product.name} ($${totalUsd.toFixed(2)})`);
    notify(`Venta registrada para ${student.name}`);
  };

  const handleMarkSalePaid = (saleId) => {
    setStoreSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, paid: true } : s)));
    const sale = storeSales.find((s) => s.id === saleId);
    addAudit('Judith Cañizalez', `Marcó consumo pagado de ${sale?.studentName || ''}`);
    notify('Consumo marcado como pagado');
  };

  const handleSaveStudentEdit = () => {
    if (!editingStudent) return;
    setStudents((prev) => prev.map((s) => (s.id === editingStudent.id ? editingStudent : s)));
    addAudit('Judith Cañizalez', `Actualizó ficha de ${editingStudent.name}`);
    setEditingStudent(null);
    notify('Datos actualizados correctamente');
  };

  const handleCreateStudent = (e) => {
    e.preventDefault();
    if (!newStudentForm.name.trim()) {
      notify('Escribe el nombre y apellido del tenista o atleta');
      return;
    }
    const created = {
      id: `stu-${Date.now()}`,
      name: newStudentForm.name.trim(),
      phone: newStudentForm.phone.trim(),
      type: newStudentForm.type,
      level: newStudentForm.level.trim() || 'General',
      campus: newStudentForm.campus,
      tuitionEur: parseFloat(newStudentForm.tuitionEur) || 0,
      tuitionPaid: Boolean(newStudentForm.tuitionPaid),
      notes: newStudentForm.notes.trim()
    };
    setStudents((prev) => [created, ...prev]);
    addAudit(currentSession.name, `Registró nuevo alumno (${created.type}): ${created.name}`);
    setNewStudentForm({
      name: '',
      phone: '',
      type: 'Tenis',
      level: 'Principiante',
      campus: 'Sede Parque El Retiro',
      tuitionEur: 60,
      tuitionPaid: false,
      notes: ''
    });
    setShowAddStudentModal(false);
    notify(`${created.name} agregado a la base de datos`);
  };

  const handleDeleteStudent = (student) => {
    setStudents((prev) => prev.filter((s) => s.id !== student.id));
    addAudit(currentSession.name, `Eliminó ficha de ${student.name}`);
    notify(`${student.name} eliminado`);
  };

  const handleAddExpense = () => {
    if (!newExpense.description.trim() || !newExpense.amountUsd) return;
    const exp = {
      id: `exp-${Date.now()}`,
      date: '2026-12-26',
      ...newExpense,
      amountUsd: parseFloat(newExpense.amountUsd) || 0
    };
    setExpenses((prev) => [exp, ...prev]);
    addAudit('Judith Cañizalez', `Registró gasto: ${exp.category} ($${exp.amountUsd.toFixed(2)})`);
    setNewExpense({ ...newExpense, description: '', amountUsd: '' });
    notify('Gasto registrado');
  };

  const handleAddLead = () => {
    if (!newLead.name.trim() || !newLead.phone.trim()) return;
    const ld = {
      id: `ld-${Date.now()}`,
      createdDate: '2026-12-26',
      name: newLead.name.trim(),
      phone: newLead.phone.trim(),
      interest: newLead.interest,
      level: newLead.interest === 'Tenis' ? newLead.level : '',
      trainedBefore: newLead.interest === 'GYM GMC' ? newLead.trainedBefore : '',
      status: 'Por contactar',
      registeredBy: 'Margaret Blanco'
    };
    setLeads((prev) => [ld, ...prev]);
    addAudit('Margaret Blanco', `Envió interesado (${ld.interest}): ${ld.name}`);
    setNewLead({ name: '', phone: '', interest: 'Tenis', level: 'Principiante', trainedBefore: 'No' });
    notify('Interesado enviado a Administración');
  };

  const handleUpdateLeadStatus = (leadId, newStatus) => {
    setLeads((prev) => prev.map((ld) => (ld.id === leadId ? { ...ld, status: newStatus } : ld)));
    const lead = leads.find((ld) => ld.id === leadId);
    addAudit('Judith Cañizalez', `Cambió estado de interesado ${lead?.name || ''} a "${newStatus}"`);
    notify(`Estado actualizado a: ${newStatus}`);
  };

  const handleStaffCheckIn = (staffId, actor = 'Judith Cañizalez') => {
    const nowStr = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    const staff = staffAttendance.find((s) => s.id === staffId);
    setStaffAttendance((prev) =>
      prev.map((s) => (s.id === staffId ? { ...s, checkIn: nowStr, status: 'Presente' } : s))
    );
    addAudit(actor, `Registró entrada de ${staff?.name || ''} (${nowStr})`);
    notify(`Entrada registrada para ${staff?.name || ''}`);
  };

  const handleStaffCheckOut = (staffId, actor = 'Judith Cañizalez') => {
    const nowStr = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    const staff = staffAttendance.find((s) => s.id === staffId);
    setStaffAttendance((prev) => prev.map((s) => (s.id === staffId ? { ...s, checkOut: nowStr } : s)));
    addAudit(actor, `Registró salida de ${staff?.name || ''} (${nowStr})`);
    notify(`Salida registrada para ${staff?.name || ''}`);
  };

  const handleAddTask = (actor) => {
    if (!newTask.title.trim()) return;
    const t = {
      id: `tsk-${Date.now()}`,
      ...newTask,
      title: newTask.title.trim(),
      assignedBy: actor,
      completed: false
    };
    setTasks((prev) => [t, ...prev]);
    addAudit(actor, `Creó tarea: ${t.title} (${t.priority})`);
    setNewTask({ ...newTask, title: '' });
    notify('Tarea creada');
  };

  const handleToggleTask = (id) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const handleAddMakeup = () => {
    const mk = { id: `mk-${Date.now()}`, ...newMakeup, status: 'Programada' };
    setMakeups((prev) => [mk, ...prev]);
    addAudit('Margaret Blanco', `Reprogramó (${mk.reason}) para ${mk.studentName} - ${mk.day} ${mk.time}`);
    notify('Reprogramación registrada');
  };

  const handleAddTournament = () => {
    if (!newTournament.name.trim()) return;
    const tr = { id: `trn-${Date.now()}`, ...newTournament };
    setTournaments((prev) => [tr, ...prev]);
    addAudit('Margaret Blanco', `Agregó torneo: ${tr.name}`);
    setNewTournament({ name: '', date: '2026-12-30', campus: 'Sede Parque El Retiro', category: '', notes: '' });
    notify('Torneo guardado');
  };

  const handleMarkStudentAttendance = (student, status) => {
    setStudentAttendance((prev) => ({ ...prev, [student.id]: status }));
    setStudentAttendanceCalendar((prev) => ({
      ...prev,
      [student.id]: { ...(prev[student.id] || {}), '2026-12-26': status }
    }));
    if (status === 'Retardo' || status === 'Falta') {
      setBiweeklyAttendanceAlerts((prev) => {
        const current = prev[student.id] || { lates: 0, absences: 0, reviewed: false };
        return {
          ...prev,
          [student.id]: {
            lates: current.lates + (status === 'Retardo' ? 1 : 0),
            absences: current.absences + (status === 'Falta' ? 1 : 0),
            reviewed: false
          }
        };
      });
    }
    addAudit(activeCoach, `Asistencia tenista ${student.name}: ${status}`);
    notify(`${student.name} marcado como ${status}`);
  };

  const handleMarkAllStudentsPresent = (list) => {
    const updates = {};
    list.forEach((s) => { updates[s.id] = 'Presente'; });
    setStudentAttendance((prev) => ({ ...prev, ...updates }));
    setStudentAttendanceCalendar((prev) => {
      const next = { ...prev };
      list.forEach((s) => { next[s.id] = { ...(next[s.id] || {}), '2026-12-26': 'Presente' }; });
      return next;
    });
    addAudit(activeCoach, `Marcó a todos presentes (${list.length} tenistas)`);
    notify('Todos marcados como Presente');
  };

  const handleMarkRainDay = (list, groupLabel = 'Jornada completa', campusLabel = 'Sede Parque El Retiro') => {
    const today = '2026-12-26';
    const updates = {};
    list.forEach((s) => { updates[s.id] = 'Lluvia'; });
    setStudentAttendance((prev) => ({ ...prev, ...updates }));
    setStudentAttendanceCalendar((prev) => {
      const next = { ...prev };
      list.forEach((s) => { next[s.id] = { ...(next[s.id] || {}), [today]: 'Lluvia' }; });
      return next;
    });

    const coachClasses = schedule.filter((c) => c.coach === activeCoach);
    const newMakeups = list.map((s, idx) => {
      const cls = coachClasses[idx % Math.max(1, coachClasses.length)];
      return {
        id: `mk-rain-${Date.now()}-${s.id}`,
        studentName: s.name,
        reason: 'Lluvia',
        day: 'Sábado',
        time: cls?.time || '04:00 PM',
        duration: cls?.duration || '1 hora',
        coach: activeCoach,
        campus: s.campus || campusLabel,
        status: 'Programada'
      };
    });
    setMakeups((prev) => [...newMakeups, ...prev]);

    const groupNotification = {
      id: `rain-grp-${Date.now()}`,
      date: today,
      coach: activeCoach,
      groupLabel,
      campus: campusLabel,
      students: list.map((s) => s.name),
      reviewed: false
    };
    setRainGroupNotifications((prev) => [groupNotification, ...prev]);
    addAudit(activeCoach, `Marcó Lluvia para grupo "${groupLabel}" (${list.length} tenistas)`);
    notify(`Lluvia notificada para el grupo "${groupLabel}"`);
  };

  const handleDismissRainNotification = (notifId) => {
    setRainGroupNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, reviewed: true } : n)));
    notify('Aviso de lluvia marcado como atendido');
  };

  const handleSendInventoryNotice = (customSender, customCampus) => {
    const senderName = customSender || activeCoach;
    const campusLabel = customCampus || (senderName === 'Margaret Blanco' ? 'Sede Parque El Retiro' : 'La Casona');
    const campusItems = inventory.filter((item) => (item.campus || 'Sede Parque El Retiro') === campusLabel);
    const productLabel =
      inventoryNoticeForm.productName.trim() || campusItems[0]?.name || inventory[0]?.name || 'Material de tienda';
    const notice = {
      id: `inv-ntc-${Date.now()}`,
      date: '2026-12-26',
      from: senderName,
      campus: campusLabel,
      productName: productLabel,
      note: inventoryNoticeForm.note.trim() || 'Solicita revisión / reposición de stock',
      reviewed: false
    };
    setInventoryNotices((prev) => [notice, ...prev]);
    addAudit(senderName, `Notificó a Judith sobre inventario (${notice.campus}): ${notice.productName} — ${notice.note}`);
    setInventoryNoticeForm((prev) => ({ ...prev, campus: campusLabel, productName: '', note: '' }));
    notify(`Aviso de inventario enviado a Judith (${notice.campus})`);
  };

  const handleDismissInventoryNotice = (noticeId) => {
    setInventoryNotices((prev) => prev.map((n) => (n.id === noticeId ? { ...n, reviewed: true } : n)));
    notify('Aviso de inventario marcado como atendido');
  };

  const handleSendCourtNote = (senderName) => {
    if (!courtNoteForm.note.trim()) {
      notify('Escribe la novedad antes de enviarla');
      return;
    }
    const targetLabel = courtNoteForm.category === 'Tenista' ? courtNoteForm.studentName || 'Tenista' : courtNoteForm.campus;
    const item = {
      id: `note-${Date.now()}`,
      date: '2026-12-26',
      from: senderName,
      category: courtNoteForm.category,
      campus: courtNoteForm.campus,
      studentName: courtNoteForm.category === 'Tenista' ? courtNoteForm.studentName : '',
      note: courtNoteForm.note.trim(),
      reviewed: false
    };
    setCourtNotes((prev) => [item, ...prev]);
    addAudit(senderName, `Reportó novedad de ${item.category} (${targetLabel}): ${item.note}`);
    setCourtNoteForm((prev) => ({ ...prev, note: '' }));
    notify(`Novedad enviada (${item.category})`);
  };

  const handleDismissCourtNote = (noteId) => {
    setCourtNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, reviewed: true } : n)));
    notify('Novedad marcada como atendida');
  };

  const handleSendOwnerNotice = () => {
    if (!ownerNoticeForm.note.trim()) {
      notify('Escribe el aviso importante para el Dueño');
      return;
    }
    const item = {
      id: `own-ntc-${Date.now()}`,
      date: '2026-12-26',
      from: 'Hector Miranda',
      campus: ownerNoticeForm.campus,
      priority: ownerNoticeForm.priority,
      note: ownerNoticeForm.note.trim(),
      reviewed: false
    };
    setOwnerNotices((prev) => [item, ...prev]);
    addAudit('Hector Miranda', `Envió aviso al Dueño (${item.campus} - ${item.priority}): ${item.note}`);
    setOwnerNoticeForm((prev) => ({ ...prev, note: '' }));
    notify('Aviso enviado al Dueño (Gabriel Miranda)');
  };

  const handleDismissOwnerNotice = (noticeId) => {
    setOwnerNotices((prev) => prev.map((n) => (n.id === noticeId ? { ...n, reviewed: true } : n)));
    notify('Aviso marcado como atendido');
  };

  const handlePaymentFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewStaffPayment((prev) => ({
        ...prev,
        receiptImage: typeof reader.result === 'string' ? reader.result : '',
        receiptName: file.name
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterStaffPayment = () => {
    const amountNum = parseFloat(newStaffPayment.amount);
    if (!amountNum || amountNum <= 0) {
      notify('Ingresa un monto válido para el pago');
      return;
    }
    const payment = {
      id: `pay-${Date.now()}`,
      staffName: newStaffPayment.staffName,
      date: newStaffPayment.date || '2026-12-26',
      amount: amountNum,
      currency: newStaffPayment.currency,
      method: newStaffPayment.method,
      concept: newStaffPayment.concept.trim() || 'Pago de nómina / honorarios',
      receiptImage: newStaffPayment.receiptImage,
      receiptName: newStaffPayment.receiptName,
      registeredBy: 'Judith Cañizalez',
      seenByStaff: false
    };
    setStaffPayments((prev) => [payment, ...prev]);
    addAudit(
      'Judith Cañizalez',
      `Registró pago a ${payment.staffName}: ${payment.currency === 'EUR' ? '€' : '$'}${payment.amount.toFixed(2)} (${payment.method})`
    );
    setNewStaffPayment({ ...newStaffPayment, amount: '', concept: '', receiptImage: '', receiptName: '' });
    notify(`Pago registrado y notificado a ${payment.staffName}`);
  };

  const handleMarkPaymentSeen = (paymentId) => {
    setStaffPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, seenByStaff: true } : p)));
  };

  const handleWhatsApp = (student) => {
    const cleanPhone = (student.phone || '').replace(/[^\d]/g, '');
    const text = encodeURIComponent(`Hola ${student.name}, te escribimos de Academia de Tenis GMC.`);
    if (cleanPhone) {
      window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    } else {
      notify(`Sin teléfono válido para ${student.name}`);
    }
  };

  const handleReviewBiweeklyAlert = (studentId, reviewed) => {
    setBiweeklyAttendanceAlerts((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { lates: 0, absences: 0 }), reviewed }
    }));
    notify('Quincena marcada como revisada');
  };

  const renderScheduleTables = () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
        <Calendar className="w-4 h-4" /> Horario General
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-xs border-collapse">
          <thead>
            <tr className="bg-[#0f172a] text-[#fbbf24]">
              <th className="p-2 border border-slate-700 text-left w-24">Hora</th>
              {DAYS.map((d) => (
                <th key={d} className="p-2 border border-slate-700 text-left">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour) => (
              <tr key={hour} className="border-b border-slate-200">
                <td className="p-2 font-bold text-slate-700 bg-slate-50 border border-slate-200">{hour}</td>
                {DAYS.map((day) => {
                  const items = schedule.filter((c) => c.day === day && c.time === hour);
                  return (
                    <td key={day} className="p-1.5 border border-slate-200 align-top">
                      {items.map((item) => (
                        <div key={item.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5 mb-1">
                          <div className="font-bold text-[#0f172a] text-[11px]">{item.area} • {item.duration}</div>
                          <div className="text-[10px] text-slate-700">{item.level} • {item.campus}</div>
                          <div className="text-[10px] text-slate-500">{item.coach}</div>
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderTasksModule = (actor) => {
    const visibleTasks =
      actor === 'Gabriel Miranda'
        ? tasks
        : tasks.filter((t) => t.assignedTo === actor || t.assignedBy === actor);
    const pendingTasks = visibleTasks.filter((t) => !t.completed);
    const doneTasks = visibleTasks.filter((t) => t.completed);
    const calendarDates = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'];

    const priorityStyle = (p) =>
      p === 'Urgente'
        ? 'bg-rose-100 text-rose-800 border-rose-200'
        : p === 'Media'
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-emerald-100 text-emerald-800 border-emerald-200';

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-[#0f172a]">
              {actor === 'Gabriel Miranda' ? 'Todas las Tareas del Equipo' : `Mis Tareas — ${actor}`}
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTasksView('board')}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  tasksView === 'board' ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Tablero
              </button>
              <button
                type="button"
                onClick={() => setTasksView('calendar')}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  tasksView === 'calendar' ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Calendario
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
            <input
              type="text"
              placeholder="Nueva tarea..."
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              className="p-2 rounded-xl border border-slate-300 sm:col-span-2"
            />
            <select
              value={newTask.assignedTo}
              onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
              className="p-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-700"
            >
              <option value="Margaret Blanco">Margaret Blanco</option>
              <option value="Judith Cañizalez">Judith Cañizalez</option>
              <option value="Hector Miranda">Hector Miranda</option>
              <option value="Rafael Fuenmayor">Rafael Fuenmayor</option>
              <option value="Gabriel Miranda">Gabriel Miranda</option>
            </select>
            <select
              value={newTask.priority}
              onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
              className="p-2 rounded-xl border border-slate-300 bg-white"
            >
              <option value="Urgente">Urgente</option>
              <option value="Media">Media</option>
              <option value="Normal">Normal</option>
            </select>
            <input
              type="date"
              value={newTask.dueDate}
              onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
              className="p-2 rounded-xl border border-slate-300"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAddTask(actor)}
            className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer"
          >
            Agregar Tarea
          </button>
        </div>

        {tasksView === 'board' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <h4 className="font-bold text-xs text-slate-800">Pendientes ({pendingTasks.length})</h4>
              {pendingTasks.length === 0 ? (
                <p className="text-xs text-slate-400">Sin tareas pendientes.</p>
              ) : (
                pendingTasks.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{t.title}</div>
                      <div className="text-[10px] text-slate-500">Para: {t.assignedTo} • Vence: {t.dueDate}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${priorityStyle(t.priority)}`}>{t.priority}</span>
                      <button type="button" onClick={() => handleToggleTask(t.id)} className="px-2 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[10px] cursor-pointer">
                        Listo
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <h4 className="font-bold text-xs text-slate-800">Completadas ({doneTasks.length})</h4>
              {doneTasks.length === 0 ? (
                <p className="text-xs text-slate-400">Sin tareas completadas.</p>
              ) : (
                doneTasks.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs opacity-80">
                    <div>
                      <div className="font-bold line-through text-slate-700">{t.title}</div>
                      <div className="text-[10px] text-slate-500">Para: {t.assignedTo} • {t.dueDate}</div>
                    </div>
                    <button type="button" onClick={() => handleToggleTask(t.id)} className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-600 font-bold text-[10px] cursor-pointer">
                      Reabrir
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {calendarDates.map((d) => (
              <div key={d} className={`p-3 rounded-2xl border text-xs space-y-1.5 ${selectedTaskDate === d ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'}`}>
                <div className="font-bold text-[#0f172a]">{d}</div>
                {visibleTasks.filter((t) => t.dueDate === d).map((t) => (
                  <div key={t.id} className="p-1.5 rounded-lg bg-white border border-slate-200 text-[10px] font-semibold">
                    {t.title}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderStaffPaymentsTable = (staffName) => {
    const myPayments = staffPayments.filter((p) => p.staffName === staffName);
    const unseenCount = myPayments.filter((p) => !p.seenByStaff).length;

    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
              <DollarSign className="w-4 h-4" /> Mis Pagos y Comprobantes — {staffName}
            </h3>
            <p className="text-[11px] text-slate-500">
              Historial completo de pagos registrados por Administración (Judith Cañizalez) con foto del comprobante o de los billetes.
            </p>
          </div>
          {unseenCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 font-bold text-[11px]">
              {unseenCount} pago(s) nuevo(s)
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs border-collapse">
            <thead>
              <tr className="bg-[#0f172a] text-[#fbbf24]">
                <th className="p-2 border border-slate-700 text-left">Fecha</th>
                <th className="p-2 border border-slate-700 text-left">Concepto</th>
                <th className="p-2 border border-slate-700 text-left">Método</th>
                <th className="p-2 border border-slate-700 text-right">Monto</th>
                <th className="p-2 border border-slate-700 text-center">Comprobante</th>
                <th className="p-2 border border-slate-700 text-center">Estado</th>
              </tr>
            </thead>
            <tbody>
              {myPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    Aún no hay pagos registrados para {staffName}.
                  </td>
                </tr>
              ) : (
                myPayments.map((p) => (
                  <tr key={p.id} className={`border-b border-slate-200 ${!p.seenByStaff ? 'bg-amber-50/50' : ''}`}>
                    <td className="p-2 border border-slate-200 font-semibold">{p.date}</td>
                    <td className="p-2 border border-slate-200">{p.concept}</td>
                    <td className="p-2 border border-slate-200 text-slate-600">{p.method}</td>
                    <td className="p-2 border border-slate-200 text-right font-extrabold text-[#0f172a]">
                      {p.currency === 'EUR' ? '€' : '$'}{p.amount.toFixed(2)}
                    </td>
                    <td className="p-2 border border-slate-200 text-center">
                      {p.receiptImage ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewReceipt(p);
                            handleMarkPaymentSeen(p.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[11px] cursor-pointer"
                        >
                          Ver foto
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Sin foto</span>
                      )}
                    </td>
                    <td className="p-2 border border-slate-200 text-center">
                      {p.seenByStaff ? (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-[10px]">Visto</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMarkPaymentSeen(p.id)}
                          className="px-2 py-0.5 rounded-lg bg-amber-500 text-white font-bold text-[10px] cursor-pointer"
                        >
                          Nuevo • Confirmar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const totalTuitionPendingEur = students.filter((s) => !s.tuitionPaid).reduce((sum, s) => sum + s.tuitionEur, 0);
  const totalTuitionCollectedEur = students.filter((s) => s.tuitionPaid).reduce((sum, s) => sum + s.tuitionEur, 0);
  const totalStorePendingUsd = storeSales.filter((s) => !s.paid).reduce((sum, s) => sum + s.totalUsd, 0);
  const totalStoreCollectedUsd = storeSales.filter((s) => s.paid).reduce((sum, s) => sum + s.totalUsd, 0);
  const totalExpensesUsd = expenses.reduce((sum, e) => sum + e.amountUsd, 0);

  const estimatedCollectedUsd =
    totalTuitionCollectedEur * (eurRate / Math.max(usdRate || 1, 0.01)) + totalStoreCollectedUsd;
  const netBalanceUsd = estimatedCollectedUsd - totalExpensesUsd;

  const campusBreakdown = ['Sede Parque El Retiro', 'La Casona'].map((campusName) => {
    const campusStudents = students.filter((s) => s.campus === campusName);
    const collectedEur = campusStudents.filter((s) => s.tuitionPaid).reduce((sum, s) => sum + s.tuitionEur, 0);
    const pendingEur = campusStudents.filter((s) => !s.tuitionPaid).reduce((sum, s) => sum + s.tuitionEur, 0);
    const campusExpenses = expenses.filter((e) => e.campus === campusName).reduce((sum, e) => sum + e.amountUsd, 0);
    const netUsd = collectedEur * (eurRate / Math.max(usdRate || 1, 0.01)) - campusExpenses;
    return { campusName, studentsCount: campusStudents.length, collectedEur, pendingEur, campusExpenses, netUsd };
  });

  const paidStudentsCount = students.filter((s) => s.tuitionPaid).length;
  const pendingStudentsCount = students.length - paidStudentsCount;
  const lowStockItems = inventory.filter((item) => item.stock <= 10);
  const activeRainAlertsCount = rainGroupNotifications.filter((n) => !n.reviewed).length;
  const activeBiweeklyAlertsCount = students.filter((s) => {
    const rec = biweeklyAttendanceAlerts[s.id];
    return rec && !rec.reviewed && (rec.lates > 0 || rec.absences > 0);
  }).length;

  const judithPendingTasks = tasks.filter((t) => !t.completed && t.assignedTo === 'Judith Cañizalez');
  const margaretPendingTasks = tasks.filter((t) => !t.completed && t.assignedTo === 'Margaret Blanco');
  const coachPendingTasks = tasks.filter((t) => !t.completed && t.assignedTo === activeCoach);
  const margaretBiweeklyAlertStudents = students.filter((s) => {
    const rec = biweeklyAttendanceAlerts[s.id];
    return rec && !rec.reviewed && (rec.lates > 0 || rec.absences > 0);
  });

  const handleLogin = (e) => {
    e.preventDefault();
    const userFound = staffAccounts.find(
      (s) =>
        s.username.toLowerCase() === loginUsername.trim().toLowerCase() &&
        s.pin === loginPin.trim()
    );
    if (!userFound) {
      setLoginError('Usuario o PIN incorrecto. Verifica tus credenciales.');
      return;
    }
    setLoginError('');
    setSessionId(userFound.id);
    setLoginPin('');
    addAudit(userFound.name, `Inició sesión como ${userFound.roleTitle}`);
    notify(`Bienvenido(a), ${userFound.name}`);
  };

  const handleOpenAccountModal = () => {
    setAccountForm({
      username: currentSession.username,
      currentPin: '',
      newPin: '',
      confirmPin: ''
    });
    setAccountError('');
    setShowAccountModal(true);
  };

  const handleSaveAccount = (e) => {
    e.preventDefault();
    const nextUsername = accountForm.username.trim().toLowerCase();
    const currentPin = accountForm.currentPin.trim();
    const newPin = accountForm.newPin.trim();
    const confirmPin = accountForm.confirmPin.trim();

    if (!nextUsername) {
      setAccountError('El usuario no puede estar vacío.');
      return;
    }
    if (currentPin !== currentSession.pin) {
      setAccountError('Tu PIN actual no coincide.');
      return;
    }
    const usernameTaken = staffAccounts.some(
      (acc) => acc.id !== currentSession.id && acc.username.toLowerCase() === nextUsername
    );
    if (usernameTaken) {
      setAccountError('Ese nombre de usuario ya está en uso por otra persona.');
      return;
    }
    if (newPin || confirmPin) {
      if (newPin.length < 4) {
        setAccountError('El nuevo PIN debe tener al menos 4 caracteres.');
        return;
      }
      if (newPin !== confirmPin) {
        setAccountError('La confirmación del nuevo PIN no coincide.');
        return;
      }
    }

    const updatedPin = newPin || currentSession.pin;
    setStaffAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentSession.id
          ? { ...acc, username: nextUsername, pin: updatedPin }
          : acc
      )
    );
    addAudit(currentSession.name, 'Actualizó su usuario/PIN de acceso');
    setShowAccountModal(false);
    setAccountError('');
    notify('Credenciales actualizadas correctamente');
  };

  const handleLogout = () => {
    if (sessionId) {
      addAudit(currentSession.name, `Cerró sesión (${currentSession.roleTitle})`);
    }
    setSessionId(null);
    setLoginUsername('');
    setLoginPin('');
    setLoginError('');
  };

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-[#fbbf24] p-6 space-y-5">
          <div className="text-center space-y-2">
            <img
              src="https://drive.google.com/thumbnail?id=1q1uPBXqyRYvMPDw1oqGwKdjRzDHkMrfl&sz=w400"
              alt="Logo Academia de Tenis GMC"
              className="w-20 h-20 mx-auto rounded-2xl object-contain bg-white p-1 border-2 border-[#fbbf24] shadow"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <h1 className="text-xl font-extrabold text-[#0f172a]">Academia de Tenis GMC</h1>
            <p className="text-xs text-slate-500">Acceso individual del personal • Ingresa tu usuario y PIN</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Usuario</label>
              <input
                type="text"
                placeholder="Ej. judith, margaret, hector, rafael..."
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">PIN de acceso</label>
              <input
                type="password"
                inputMode="numeric"
                placeholder="••••"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
                required
              />
            </div>
            {loginError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-xs">
                {loginError}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold text-sm cursor-pointer hover:opacity-95 transition"
            >
              Ingresar al Sistema
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      {/* Header Principal Azul Marino + Dorado */}
      <header className="bg-[#0f172a] text-white px-4 py-3 shadow-md sticky top-0 z-30 border-b-2 border-[#fbbf24]/60">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="https://drive.google.com/thumbnail?id=1q1uPBXqyRYvMPDw1oqGwKdjRzDHkMrfl&sz=w400"
              alt="Logo Academia de Tenis GMC"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-contain bg-white p-1 shadow-md border-2 border-[#fbbf24] shrink-0"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-[#fbbf24]">
                  Academia de Tenis GMC
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/90 text-amber-100 border border-[#fbbf24]/40">
                  {cloudStatus === 'synced' || cloudStatus === 'saving' ? (
                    <>
                      <Cloud className="w-3 h-3 text-[#fbbf24]" />
                      {cloudStatus === 'saving' ? 'Guardando...' : 'Nube activa'}
                    </>
                  ) : (
                    <>
                      <CloudOff className="w-3 h-3 text-amber-300" />
                      Modo local
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Sede Parque El Retiro & La Casona • Sistema de Gestión
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-extrabold text-[#fbbf24]">{currentSession.name}</div>
              <div className="text-[10px] text-slate-300">{currentSession.roleTitle}</div>
            </div>
            <button
              type="button"
              onClick={handleOpenAccountModal}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-800 text-[#fbbf24] border border-[#fbbf24]/40 hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Mi cuenta
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-800 text-white hover:bg-rose-600 flex items-center gap-1.5 cursor-pointer transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#0f172a] text-[#fbbf24] border border-[#fbbf24]/40 px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 space-y-5">
        {role === 'judith' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-sm text-[#0f172a]">Panel de Administración — Judith Cañizalez</h2>
                <p className="text-[11px] text-slate-500">Tasas protegidas contra cambio accidental con la rueda del ratón.</p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-2 bg-slate-50 border border-slate-300 px-3 py-1.5 rounded-xl">
                  <Euro className="w-4 h-4 text-[#0f172a]" />
                  <span className="font-bold text-[#0f172a]">Tasa Euro (Mens.):</span>
                  <input
                    type="number"
                    step="0.01"
                    value={eurRate}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setEurRate(parseFloat(e.target.value) || 0)}
                    className="w-20 p-1 rounded-lg border border-slate-300 bg-white font-bold text-right"
                  />
                </label>
                <label className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                  <DollarSign className="w-4 h-4 text-amber-800" />
                  <span className="font-bold text-amber-900">Tasa Dólar (Tienda):</span>
                  <input
                    type="number"
                    step="0.01"
                    value={usdRate}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setUsdRate(parseFloat(e.target.value) || 0)}
                    className="w-20 p-1 rounded-lg border border-amber-300 bg-white font-bold text-right"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: 'students', label: 'Tenistas y Atletas', icon: Users },
                { id: 'schedule', label: 'Horario General', icon: Calendar },
                { id: 'store', label: 'Tienda / Inventario', icon: ShoppingBag },
                { id: 'staff', label: 'Asistencia Staff', icon: Clock },
                { id: 'payments', label: 'Pagos Personal', icon: DollarSign },
                { id: 'expenses', label: 'Gastos y Sedes', icon: Building2 },
                { id: 'leads', label: 'Interesados', icon: ClipboardList },
                { id: 'tasks', label: 'Tareas', icon: CheckCircle2, badge: judithPendingTasks.length }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setJudithTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      judithTab === t.id
                        ? 'bg-[#0f172a] text-[#fbbf24]'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                    {t.badge > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {inventoryNotices.filter((n) => !n.reviewed).length > 0 && (
              <div className="bg-sky-50 border border-sky-200 text-sky-950 rounded-2xl p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-sky-700" />
                    Avisos de Inventario ({inventoryNotices.filter((n) => !n.reviewed).length} pendiente(s))
                  </span>
                  <button
                    type="button"
                    onClick={() => setJudithTab('store')}
                    className="px-3 py-1 rounded-xl bg-sky-700 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Ir a Inventario
                  </button>
                </div>
                {inventoryNotices.filter((n) => !n.reviewed).map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-white border border-sky-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sky-950">{n.campus} • {n.productName} ({n.from})</div>
                      <div className="text-[11px] text-slate-600">{n.note} • {n.date}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissInventoryNotice(n.id)}
                      className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 font-bold text-[11px] cursor-pointer"
                    >
                      Atendido
                    </button>
                  </div>
                ))}
              </div>
            )}

            {judithTab === 'students' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#0f172a]">Tenistas y Atletas (Doble Tasa)</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddStudentModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Nuevo Tenista / Atleta
                    </button>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        placeholder="Buscar por nombre o sede..."
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs w-64"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {students
                    .filter(
                      (s) =>
                        s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                        s.campus.toLowerCase().includes(studentSearch.toLowerCase())
                    )
                    .map((s) => {
                      const storeDebt = getStudentStoreDebtUsd(s.id);
                      return (
                        <div key={s.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{s.name}</div>
                            <div className="text-[11px] text-slate-600">{s.type} • {s.level} • {s.campus} • {s.phone}</div>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              <span className={`px-2 py-0.5 rounded-lg font-bold ${s.tuitionPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                Mens.: €{s.tuitionEur} (Bs. {(s.tuitionEur * eurRate).toFixed(2)}) — {s.tuitionPaid ? 'Pagada' : 'Pendiente'}
                              </span>
                              <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-900 font-bold">
                                Tienda: ${storeDebt.toFixed(2)} (Bs. {(storeDebt * usdRate).toFixed(2)})
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => handleToggleTuition(s.id)} className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer">
                              {s.tuitionPaid ? 'Marcar Pendiente' : 'Pagar Mensualidad'}
                            </button>
                            <button type="button" onClick={() => setEditingStudent(s)} className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-bold flex items-center gap-1 cursor-pointer">
                              <Edit3 className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button type="button" onClick={() => handleWhatsApp(s)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer">
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </button>
                            <button type="button" onClick={() => handleDeleteStudent(s)} className="px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-1 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" /> Eliminar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {judithTab === 'schedule' && renderScheduleTables()}

            {judithTab === 'store' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#0f172a]">Inventario por Sede</h3>
                    <div className="flex gap-1.5">
                      {['Sede Parque El Retiro', 'La Casona'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setInventoryCampusFilter(c)}
                          className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                            inventoryCampusFilter === c ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c === 'Sede Parque El Retiro' ? 'Parque El Retiro' : 'La Casona'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <input type="text" placeholder="Producto" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <input type="number" placeholder="Precio $" value={newProduct.priceUsd} onChange={(e) => setNewProduct({ ...newProduct, priceUsd: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <input type="number" placeholder="Stock" value={newProduct.stock} onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  </div>
                  <button type="button" onClick={handleAddProduct} className="px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                    + Agregar a {inventoryCampusFilter === 'Sede Parque El Retiro' ? 'Parque El Retiro' : 'La Casona'}
                  </button>
                  <div className="space-y-2 pt-2">
                    {inventory
                      .filter((item) => (item.campus || 'Sede Parque El Retiro') === inventoryCampusFilter)
                      .map((item) => (
                        <div key={item.id} className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-900">{item.name}</div>
                            <div className="text-slate-500">
                              ${item.priceUsd.toFixed(2)} • Stock:{' '}
                              <span className={item.stock <= 10 ? 'text-rose-700 font-bold' : ''}>{item.stock}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => handleAdjustStock(item.id, -1)} className="w-7 h-7 rounded-lg bg-slate-200 font-bold cursor-pointer">-</button>
                            <button type="button" onClick={() => handleAdjustStock(item.id, 1)} className="w-7 h-7 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold cursor-pointer">+</button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-sm text-[#0f172a]">Consumos por Tenista / Atleta</h3>
                  <div className="space-y-2">
                    {storeSales.map((sale) => (
                      <div key={sale.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{sale.studentName}</div>
                          <div className="text-[11px] text-slate-600">
                            {sale.items.map((i) => `${i.qty}x ${i.name}`).join(', ')} • {sale.date}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sky-900">${sale.totalUsd.toFixed(2)}</span>
                          {sale.paid ? (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px]">Pagado</span>
                          ) : (
                            <button type="button" onClick={() => handleMarkSalePaid(sale.id)} className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[10px] cursor-pointer">
                              Marcar Pagado
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {judithTab === 'payments' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4" /> Registrar Pago al Personal (con Foto de Comprobante o Billetes)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    <select value={newStaffPayment.staffName} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, staffName: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white font-semibold">
                      <option value="Margaret Blanco">Margaret Blanco (Coordinadora)</option>
                      <option value="Gabriel Miranda">Gabriel Miranda (Director)</option>
                      <option value="Hector Miranda">Hector Miranda (Entrenador)</option>
                      <option value="Rafael Fuenmayor">Rafael Fuenmayor (Entrenador)</option>
                    </select>
                    <input type="date" value={newStaffPayment.date} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, date: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <div className="flex gap-1.5">
                      <select value={newStaffPayment.currency} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, currency: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white font-bold">
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                      </select>
                      <input type="number" step="0.01" placeholder="Monto" value={newStaffPayment.amount} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, amount: e.target.value })} className="p-2 rounded-xl border border-slate-300 w-full" />
                    </div>
                    <select value={newStaffPayment.method} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, method: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                      <option value="Efectivo (Billetes)">Efectivo (Billetes)</option>
                      <option value="Pago Móvil / Transferencia">Pago Móvil / Transferencia</option>
                      <option value="Zelle / Divisas">Zelle / Divisas</option>
                    </select>
                    <input type="text" placeholder="Concepto (ej. Quincena 2 Diciembre)" value={newStaffPayment.concept} onChange={(e) => setNewStaffPayment({ ...newStaffPayment, concept: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <label className="p-2 rounded-xl border border-dashed border-amber-400 bg-amber-50/50 text-amber-900 font-semibold flex items-center justify-between gap-2 cursor-pointer">
                      <span className="truncate">{newStaffPayment.receiptName || 'Cargar foto del pago / billetes'}</span>
                      <input type="file" accept="image/*" onChange={handlePaymentFileChange} className="hidden" />
                    </label>
                  </div>
                  <button type="button" onClick={handleRegisterStaffPayment} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                    Registrar y Notificar Pago
                  </button>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <h4 className="font-bold text-sm text-[#0f172a]">Cuadro de Pagos por Personal ({staffPayments.length})</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0f172a] text-[#fbbf24]">
                          <th className="p-2 border border-slate-700 text-left">Personal</th>
                          <th className="p-2 border border-slate-700 text-left">Fecha</th>
                          <th className="p-2 border border-slate-700 text-left">Concepto</th>
                          <th className="p-2 border border-slate-700 text-left">Método</th>
                          <th className="p-2 border border-slate-700 text-right">Monto</th>
                          <th className="p-2 border border-slate-700 text-center">Comprobante</th>
                          <th className="p-2 border border-slate-700 text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staffPayments.map((p) => (
                          <tr key={p.id} className="border-b border-slate-200">
                            <td className="p-2 border border-slate-200 font-bold text-slate-900">{p.staffName}</td>
                            <td className="p-2 border border-slate-200">{p.date}</td>
                            <td className="p-2 border border-slate-200">{p.concept}</td>
                            <td className="p-2 border border-slate-200 text-slate-600">{p.method}</td>
                            <td className="p-2 border border-slate-200 text-right font-extrabold text-[#0f172a]">
                              {p.currency === 'EUR' ? '€' : '$'}{p.amount.toFixed(2)}
                            </td>
                            <td className="p-2 border border-slate-200 text-center">
                              {p.receiptImage ? (
                                <button type="button" onClick={() => setPreviewReceipt(p)} className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[11px] cursor-pointer">
                                  Ver foto
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">Sin foto</span>
                              )}
                            </td>
                            <td className="p-2 border border-slate-200 text-center">
                              <span className={`px-2 py-0.5 rounded-lg font-bold text-[10px] ${p.seenByStaff ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                                {p.seenByStaff ? 'Visto' : 'Por ver'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {judithTab === 'expenses' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                <h3 className="font-bold text-sm text-[#0f172a]">Gastos y Pago de Sedes</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <select value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                    <option value="Pago de Sede / Alquiler">Pago de Sede / Alquiler</option>
                    <option value="Material Deportivo">Material Deportivo</option>
                    <option value="Mantenimiento">Mantenimiento</option>
                    <option value="Otros">Otros</option>
                  </select>
                  <select value={newExpense.campus} onChange={(e) => setNewExpense({ ...newExpense, campus: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                    <option value="Sede Parque El Retiro">Sede Parque El Retiro</option>
                    <option value="La Casona">La Casona</option>
                  </select>
                  <input type="text" placeholder="Descripción" value={newExpense.description} onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  <input type="number" placeholder="Monto $" value={newExpense.amountUsd} onChange={(e) => setNewExpense({ ...newExpense, amountUsd: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                </div>
                <button type="button" onClick={handleAddExpense} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                  Registrar Gasto
                </button>
                <div className="space-y-2">
                  {expenses.map((e) => (
                    <div key={e.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{e.category} — {e.campus}</div>
                        <div className="text-slate-500">{e.description} • {e.date}</div>
                      </div>
                      <span className="font-bold text-rose-700">-${e.amountUsd.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {judithTab === 'leads' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#0f172a]">Interesados Enviados por Oficina</h3>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setLeadsView('list')} className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${leadsView === 'list' ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-slate-100 text-slate-600'}`}>Lista</button>
                    <button type="button" onClick={() => setLeadsView('agenda')} className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${leadsView === 'agenda' ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-slate-100 text-slate-600'}`}>Agenda Mensual</button>
                  </div>
                </div>
                {leadsView === 'list' ? (
                  <div className="space-y-2.5">
                    {leads.map((ld) => (
                      <div key={ld.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{ld.name}</div>
                          <div className="text-[11px] text-slate-600">{ld.phone} • <strong>{ld.interest}</strong> {ld.interest === 'Tenis' ? `(Nivel: ${ld.level})` : `(¿Ha entrenado?: ${ld.trainedBefore})`}</div>
                        </div>
                        <select value={ld.status} onChange={(e) => handleUpdateLeadStatus(ld.id, e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-xs cursor-pointer">
                          <option value="Por contactar">Por contactar</option>
                          <option value="Contactado">Contactado</option>
                          <option value="Evaluación agendada">Evaluación agendada</option>
                          <option value="Inscrito">Inscrito</option>
                          <option value="Descartado">Descartado</option>
                        </select>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-100 font-bold">Total Mes: {leads.length}</div>
                    <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 font-bold">Inscritos: {leads.filter((l) => l.status === 'Inscrito').length}</div>
                    <div className="p-3 rounded-xl bg-amber-100 text-amber-900 font-bold">Por contactar: {leads.filter((l) => l.status === 'Por contactar').length}</div>
                    <div className="p-3 rounded-xl bg-sky-100 text-sky-900 font-bold">Evaluación: {leads.filter((l) => l.status === 'Evaluación agendada').length}</div>
                  </div>
                )}
              </div>
            )}

            {judithTab === 'staff' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-bold text-sm text-[#0f172a]">Asistencia del Personal</h3>
                {staffAttendance.map((stf) => (
                  <div key={stf.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{stf.name} ({stf.role})</div>
                      <div className="text-slate-500">{stf.campus} • Entrada: {stf.checkIn || '—'} / Salida: {stf.checkOut || '—'}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => handleStaffCheckIn(stf.id)} className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold cursor-pointer">Entrada</button>
                      <button type="button" onClick={() => handleStaffCheckOut(stf.id)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-bold cursor-pointer">Salida</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {judithTab === 'tasks' && renderTasksModule('Judith Cañizalez')}
          </div>
        )}

        {role === 'margaret' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-sm text-[#0f172a]">Panel de Coordinación — Margaret Blanco</h2>
                <p className="text-[11px] text-slate-500">Tienda/POS, Horario General, Recuperativas, Interesados y Torneos.</p>
              </div>
              {(() => {
                const myRecord = staffAttendance.find((s) => s.id === 'stf-1');
                return (
                  <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 border border-slate-300 px-3 py-2 rounded-xl">
                    <Clock className="w-4 h-4 text-[#0f172a]" />
                    <span className="font-semibold">
                      Mi Asistencia: <strong>{myRecord?.checkIn || '—'}</strong> / <strong>{myRecord?.checkOut || '—'}</strong>
                    </span>
                    <button type="button" onClick={() => handleStaffCheckIn('stf-1', 'Margaret Blanco')} className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[11px] cursor-pointer">Marcar Entrada</button>
                    <button type="button" onClick={() => handleStaffCheckOut('stf-1', 'Margaret Blanco')} className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-bold text-[11px] cursor-pointer">Marcar Salida</button>
                  </div>
                );
              })()}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: 'store', label: 'Tienda / POS', icon: ShoppingBag },
                { id: 'schedule', label: 'Horario General', icon: Calendar },
                { id: 'makeups', label: 'Recuperativas y Reemplazos', icon: RefreshCw },
                { id: 'leads', label: 'Interesados', icon: ClipboardList },
                { id: 'tournaments', label: 'Torneos', icon: Trophy },
                { id: 'payments', label: 'Mis Pagos', icon: DollarSign, badge: staffPayments.filter((p) => p.staffName === 'Margaret Blanco' && !p.seenByStaff).length },
                { id: 'tasks', label: 'Tareas', icon: CheckCircle2, badge: margaretPendingTasks.length }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMargaretTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      margaretTab === t.id ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                    {t.badge > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">{t.badge}</span>}
                  </button>
                );
              })}
            </div>

            {margaretTab === 'store' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                  <h3 className="font-bold text-sm text-[#0f172a]">Registrar Venta en Tienda</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                    <select value={posCart.studentId} onChange={(e) => setPosCart({ ...posCart, studentId: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                      {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <select value={posCart.productId} onChange={(e) => setPosCart({ ...posCart, productId: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                      {inventory.map((p) => <option key={p.id} value={p.id}>{p.name} (${p.priceUsd} | Stock: {p.stock})</option>)}
                    </select>
                    <input type="number" min="1" value={posCart.qty} onChange={(e) => setPosCart({ ...posCart, qty: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <label className="flex items-center gap-2 px-2">
                      <input type="checkbox" checked={posCart.paid} onChange={(e) => setPosCart({ ...posCart, paid: e.target.checked })} />
                      Pagado en el momento
                    </label>
                  </div>
                  <button type="button" onClick={handleRegisterSale} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                    Registrar Consumo
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4" /> Notificar a Judith sobre Inventario (Parque El Retiro)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-xl border border-slate-300 bg-slate-50 font-bold text-[#0f172a] flex items-center">Sede: Parque El Retiro</div>
                    <input type="text" placeholder="Producto" value={inventoryNoticeForm.productName} onChange={(e) => setInventoryNoticeForm({ ...inventoryNoticeForm, productName: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                    <input type="text" placeholder="Detalle" value={inventoryNoticeForm.note} onChange={(e) => setInventoryNoticeForm({ ...inventoryNoticeForm, note: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {inventory.filter((item) => (item.campus || 'Sede Parque El Retiro') === 'Sede Parque El Retiro').map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setInventoryNoticeForm((prev) => ({ ...prev, productName: item.name, note: prev.note || `Revisar stock (${item.stock} u.)` }))}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                          item.stock <= 10 ? 'bg-rose-50 text-rose-800 border-rose-300' : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.name} ({item.stock})
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => handleSendInventoryNotice('Margaret Blanco', 'Sede Parque El Retiro')} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                    Notificar a Judith (Inventario)
                  </button>
                </div>
              </div>
            )}

            {margaretTab === 'schedule' && renderScheduleTables()}
            {margaretTab === 'makeups' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-bold text-sm text-[#0f172a]">Programar / Reprogramar Entrenamiento</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <select value={newMakeup.studentName} onChange={(e) => setNewMakeup({ ...newMakeup, studentName: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                    {students.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                  <select value={newMakeup.reason} onChange={(e) => setNewMakeup({ ...newMakeup, reason: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                    <option value="Lluvia">Lluvia</option>
                    <option value="Falta del entrenador">Falta del entrenador</option>
                    <option value="Invitación del entrenador">Invitación del entrenador</option>
                  </select>
                  <select value={newMakeup.duration} onChange={(e) => setNewMakeup({ ...newMakeup, duration: e.target.value })} className="p-2 rounded-xl border border-slate-300 bg-white">
                    <option value="1 hora">1 hora</option>
                    <option value="2 horas">2 horas</option>
                  </select>
                </div>
                <button type="button" onClick={handleAddMakeup} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">
                  Guardar Reprogramación
                </button>
              </div>
            )}
            {margaretTab === 'leads' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-bold text-sm text-[#0f172a]">Registrar Persona Interesada (Oficina)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input type="text" placeholder="Nombre y apellido" value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  <input type="text" placeholder="Teléfono" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                </div>
                <button type="button" onClick={handleAddLead} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">Enviar a Administración</button>
              </div>
            )}
            {margaretTab === 'tournaments' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-bold text-sm text-[#0f172a]">Torneos GMC</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <input type="text" placeholder="Nombre del torneo" value={newTournament.name} onChange={(e) => setNewTournament({ ...newTournament, name: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  <input type="date" value={newTournament.date} onChange={(e) => setNewTournament({ ...newTournament, date: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                  <input type="text" placeholder="Categoría" value={newTournament.category} onChange={(e) => setNewTournament({ ...newTournament, category: e.target.value })} className="p-2 rounded-xl border border-slate-300" />
                </div>
                <button type="button" onClick={handleAddTournament} className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-xs cursor-pointer">Guardar Torneo</button>
              </div>
            )}
            {margaretTab === 'payments' && renderStaffPaymentsTable('Margaret Blanco')}
            {margaretTab === 'tasks' && renderTasksModule('Margaret Blanco')}
          </div>
        )}

        {role === 'gabriel' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-sm text-[#0f172a]">Panel de {currentSession.roleTitle} — {currentSession.name}</h2>
                  <p className="text-[11px] text-slate-500">Supervisión general, rentabilidad, staff y auditoría.</p>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'dashboard', label: 'Resumen', icon: Activity },
                  { id: 'students', label: 'Tenistas y Atletas', icon: Users },
                  { id: 'staff', label: 'Asistencia Staff', icon: Clock },
                  { id: 'store_expenses', label: 'Tienda y Gastos', icon: ShoppingBag },
                  { id: 'payments', label: 'Mis Pagos', icon: DollarSign },
                  { id: 'audit', label: 'Auditoría Staff', icon: ShieldCheck }
                ]
                  .filter((tab) => (currentSession.accessLevel === 'owner' ? ['dashboard', 'students', 'staff', 'store_expenses', 'audit'].includes(tab.id) : true))
                  .map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setGabrielTab(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          gabrielTab === tab.id ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" /> {tab.label}
                      </button>
                    );
                  })}
              </div>
            </div>

            {gabrielTab === 'dashboard' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Mensualidades por cobrar</div>
                    <div className="text-2xl font-extrabold text-[#0f172a]">€{totalTuitionPendingEur}</div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Consumos tienda pendientes</div>
                    <div className="text-2xl font-extrabold text-amber-700">${totalStorePendingUsd.toFixed(2)}</div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">Gastos y sedes registrados</div>
                    <div className="text-2xl font-extrabold text-rose-700">${totalExpensesUsd.toFixed(2)}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-sm text-[#0f172a]">Balance Neto y Rentabilidad por Sede</h3>
                      <span className={`px-3 py-1 rounded-xl text-xs font-extrabold ${netBalanceUsd >= 0 ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
                        Neto: {netBalanceUsd >= 0 ? '+' : '-'}${Math.abs(netBalanceUsd).toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {campusBreakdown.map((cb) => (
                        <div key={cb.campusName} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
                          <div className="font-bold text-slate-900">{cb.campusName}</div>
                          <div>Cobrado: €{cb.collectedEur} • Por cobrar: €{cb.pendingEur}</div>
                          <div>Gastos: -${cb.campusExpenses.toFixed(2)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                    <h3 className="font-bold text-sm text-[#0f172a]">Semáforo de Morosidad</h3>
                    <div className="p-2 rounded-xl bg-emerald-50 font-bold text-emerald-900">Al día: {paidStudentsCount}</div>
                    <div className="p-2 rounded-xl bg-rose-50 font-bold text-rose-900">Pendientes: {pendingStudentsCount}</div>
                    <div className="p-2 rounded-xl bg-amber-50 font-bold text-amber-900">Stock bajo (≤10): {lowStockItems.length}</div>
                  </div>
                </div>
              </div>
            )}

            {gabrielTab === 'payments' && renderStaffPaymentsTable('Gabriel Miranda')}
            {gabrielTab === 'audit' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Auditoría del Staff en Tiempo Real
                </h3>
                {auditLog.map((a) => (
                  <div key={a.id} className="p-2.5 rounded-xl border border-slate-200 text-xs flex flex-wrap justify-between gap-2">
                    <span><strong>{a.user}:</strong> {a.action}</span>
                    <span className="text-slate-400 text-[11px]">{a.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {role === 'coach' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-sm text-[#0f172a]">Sesión de Entrenador — {activeCoach}</h2>
                <p className="text-[11px] text-slate-500">Horario, pase de lista, novedades y pagos.</p>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: 'schedule', label: 'Mi Horario', icon: Calendar },
                { id: 'attendance', label: 'Asistencia Tenistas', icon: UserCheck },
                { id: 'plans', label: 'Planificación Mensual', icon: ClipboardList },
                { id: 'payments', label: 'Mis Pagos', icon: DollarSign, badge: staffPayments.filter((p) => p.staffName === activeCoach && !p.seenByStaff).length },
                { id: 'tasks', label: 'Mis Tareas', icon: CheckCircle2, badge: coachPendingTasks.length }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCoachTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      coachTab === t.id ? 'bg-[#0f172a] text-[#fbbf24]' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                  </button>
                );
              })}
            </div>

            {coachTab === 'schedule' && renderScheduleTables()}
            {coachTab === 'attendance' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#0f172a]">Pase de Lista — {activeCoach}</h3>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleMarkAllStudentsPresent(students)} className="px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold text-[11px] cursor-pointer">Todos Presentes</button>
                    <button type="button" onClick={() => handleMarkRainDay(students, activeCoach)} className="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-bold text-[11px] cursor-pointer">Lluvia</button>
                  </div>
                </div>
                {students.map((s) => (
                  <div key={s.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{s.name}</span>
                    <div className="flex gap-1.5">
                      {['Presente', 'Retardo', 'Falta', 'Lluvia'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleMarkStudentAttendance(s, st)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                            (studentAttendance[s.id] || 'Por confirmar') === st
                              ? 'bg-[#0f172a] text-[#fbbf24]'
                              : 'bg-white border border-slate-300 text-slate-700'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {coachTab === 'payments' && renderStaffPaymentsTable(activeCoach)}
            {coachTab === 'tasks' && renderTasksModule(activeCoach)}
          </div>
        )}
      </main>

      {editingStudent && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f172a]">Editar Ficha de Tenista</h3>
              <button type="button" onClick={() => setEditingStudent(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <input type="text" value={editingStudent.name} onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })} className="w-full p-2 rounded-xl border border-slate-300" />
              <input type="text" value={editingStudent.phone} onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })} className="w-full p-2 rounded-xl border border-slate-300" />
              <input type="number" value={editingStudent.tuitionEur} onChange={(e) => setEditingStudent({ ...editingStudent, tuitionEur: parseFloat(e.target.value) || 0 })} className="w-full p-2 rounded-xl border border-slate-300" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingStudent(null)} className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">Cancelar</button>
              <button type="button" onClick={handleSaveStudentEdit} className="px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] text-xs font-bold cursor-pointer">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {previewReceipt && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f172a]">Comprobante — {previewReceipt.staffName}</h3>
              <button type="button" onClick={() => setPreviewReceipt(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewReceipt.receiptImage ? (
              <img src={previewReceipt.receiptImage} alt="Comprobante" className="w-full max-h-[60vh] object-contain rounded-xl border border-slate-200" />
            ) : (
              <p className="text-xs text-slate-500 text-center py-6">No hay imagen adjunta.</p>
            )}
          </div>
        </div>
      )}

      {showAddStudentModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateStudent} className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 border-2 border-[#fbbf24]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#0f172a]">Nuevo Tenista / Atleta</h3>
              <button type="button" onClick={() => setShowAddStudentModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <input
                type="text"
                placeholder="Nombre y apellido *"
                value={newStudentForm.name}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
                required
              />
              <input
                type="text"
                placeholder="Teléfono (ej. +58 412 555 0000)"
                value={newStudentForm.phone}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStudentForm.type}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, type: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Tenis">Tenis</option>
                  <option value="GYM GMC">GYM GMC</option>
                </select>
                <select
                  value={newStudentForm.campus}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, campus: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Sede Parque El Retiro">Sede Parque El Retiro</option>
                  <option value="La Casona">La Casona</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Nivel / Categoría"
                  value={newStudentForm.level}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, level: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Mensualidad (€)"
                  value={newStudentForm.tuitionEur}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, tuitionEur: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <input
                type="text"
                placeholder="Notas (horarios, observaciones)"
                value={newStudentForm.notes}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, notes: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <label className="flex items-center gap-2 pt-1 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={newStudentForm.tuitionPaid}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, tuitionPaid: e.target.checked })}
                />
                Mensualidad inicial ya pagada
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddStudentModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] text-xs font-bold cursor-pointer"
              >
                Guardar Tenista / Atleta
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
