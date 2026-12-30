import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Calendar,
  DollarSign,
  ShoppingBag,
  Receipt,
  UserPlus,
  ClipboardCheck,
  ShieldCheck,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Search,
  Settings,
  X,
  CheckCircle2,
  AlertCircle,
  Lock
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';

/**
 * ErrorBoundary: captura cualquier error inesperado de renderizado
 * y muestra una pantalla amigable en lugar de dejar la app en blanco.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Error inesperado en la interfaz.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-[#fbbf24]/40 rounded-3xl p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#fbbf24] mx-auto" />
            <h1 className="text-lg font-extrabold">Ocurrió un error al cargar</h1>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 rounded-xl bg-[#fbbf24] text-[#0f172a] font-extrabold text-xs cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ==========================================
// Configuración y datos iniciales
// ==========================================

const INITIAL_USERS = [
  { id: 'u-1', name: 'Gabriel Miranda', role: 'Dueño', username: 'gabriel.dueno', pin: '1001' },
  { id: 'u-2', name: 'Judith Cañizalez', role: 'Administradora', username: 'judith', pin: '2002' },
  { id: 'u-3', name: 'Margaret Blanco', role: 'Coordinadora', username: 'margaret', pin: '3003' },
  { id: 'u-7', name: 'Margaret Blanco', role: 'Tienda Móvil', username: 'margaret.tienda', pin: '3030' },
  { id: 'u-4', name: 'Gabriel Miranda', role: 'Director', username: 'gabriel.director', pin: '4004' },
  { id: 'u-5', name: 'Hector Miranda', role: 'Entrenador', username: 'hector', pin: '5005' },
  { id: 'u-6', name: 'Rafael Fuenmayor', role: 'Entrenador', username: 'rafael', pin: '6006' }
];

const CAMPUSES = ['Sede Parque El Retiro', 'La Casona'];
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const HOURS = [
  '7:00 AM',
  '8:00 AM',
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
  '8:00 PM'
];

const TRAINING_PLAN_RATES_EUR = {
  'Grupo de 6': { 1: 25, 2: 45, 3: 60, 4: 75, 5: 90 },
  'Grupo de 4': { 1: 30, 2: 50, 3: 70, 4: 90, 5: 110 },
  'Pareja (2 personas)': { 1: 40, 2: 75, 3: 105, 4: 135, 5: 165 },
  Individual: { 1: 55, 2: 100, 3: 145, 4: 190, 5: 230 }
};

const getPlanPriceEur = (planType, daysPerWeek, ratesMap = TRAINING_PLAN_RATES_EUR) => {
  const days = Math.min(5, Math.max(1, parseInt(daysPerWeek, 10) || 1));
  const table = ratesMap?.[planType] || Object.values(ratesMap || {})[0] || TRAINING_PLAN_RATES_EUR['Grupo de 4'];
  return table[days] ?? 60;
};

const getStudentTotalTuitionEur = (student) => {
  const main = parseFloat(student?.tuitionEur) || 0;
  const secondary = parseFloat(student?.secondaryPlan?.tuitionEur) || 0;
  return main + secondary;
};

const normalizePersonName = (value = '') =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

const INITIAL_STUDENTS = [
  {
    id: 'stu-1',
    name: 'Carlos Mendoza',
    phone: '+58 412 555 0101',
    type: 'Tenis',
    level: 'Adultos Intermedio',
    campus: 'Sede Parque El Retiro',
    planType: 'Grupo de 4',
    daysPerWeek: 3,
    tuitionEur: 70,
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
    planType: 'Individual',
    daysPerWeek: 4,
    tuitionEur: 190,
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
    planType: 'Grupo de 6',
    daysPerWeek: 3,
    tuitionEur: 60,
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
    planType: 'Pareja (2 personas)',
    daysPerWeek: 2,
    tuitionEur: 75,
    tuitionPaid: false,
    notes: 'Entrena martes y jueves'
  }
];

const INITIAL_SCHEDULES = [
  {
    id: 'sch-1',
    campus: 'Sede Parque El Retiro',
    day: 'Lunes',
    hour: '4:00 PM',
    studentIds: ['stu-1', 'stu-2']
  },
  {
    id: 'sch-2',
    campus: 'La Casona',
    day: 'Martes',
    hour: '5:00 PM',
    studentIds: ['stu-4']
  }
];

const INITIAL_PRODUCTS = [
  { id: 'prod-1', name: 'Gatorade 500ml', priceUsd: 2.5, stock: 24, campus: 'Sede Parque El Retiro' },
  { id: 'prod-2', name: 'Tubo de Pelotas Wilson', priceUsd: 12.0, stock: 10, campus: 'Sede Parque El Retiro' },
  { id: 'prod-3', name: 'Overgrip Pro', priceUsd: 3.0, stock: 18, campus: 'Sede Parque El Retiro' }
];

const INITIAL_STORE_ORDERS = [
  {
    id: 'ord-1',
    studentId: 'stu-1',
    productId: 'prod-1',
    productName: 'Gatorade 500ml',
    qty: 2,
    totalUsd: 5.0,
    paid: false,
    date: new Date().toLocaleDateString('es-VE')
  }
];

const INITIAL_EXPENSES = [
  {
    id: 'exp-1',
    description: 'Mantenimiento de red cancha 1',
    category: 'Canchas',
    amountUsd: 45,
    date: new Date().toLocaleDateString('es-VE')
  }
];

const INITIAL_LEADS = [
  {
    id: 'lead-1',
    name: 'Andrés Gómez',
    phone: '+58 412 555 0909',
    campus: 'Sede Parque El Retiro',
    interest: 'Tenis Adultos',
    preferredSchedule: 'Lunes y Miércoles 4:00 PM',
    nextFollowUpDate: '',
    notes: 'Interesado en evaluación de nivel.',
    status: 'Por contactar / Nuevo'
  }
];

const LEAD_STATUSES = [
  'Por contactar / Nuevo',
  'Evaluación agendada',
  'En lista de espera (Sin cupo)',
  'Inscrito / Convertido',
  'Descartado'
];

const getLeadStatusBadgeClass = (status) => {
  switch (status) {
    case 'Evaluación agendada':
      return 'bg-sky-100 text-sky-800';
    case 'En lista de espera (Sin cupo)':
      return 'bg-amber-100 text-amber-800';
    case 'Inscrito / Convertido':
      return 'bg-emerald-100 text-emerald-800';
    case 'Descartado':
      return 'bg-slate-200 text-slate-600';
    case 'Por contactar / Nuevo':
    case 'Nuevo':
    default:
      return 'bg-purple-100 text-purple-800';
  }
};

const SLOT_ATTENDANCE_TYPES = [
  { id: 'regular', label: 'Regular', badgeClass: 'bg-amber-100 text-[#0f172a]' },
  { id: 'lluvia', label: 'Recup. lluvia', badgeClass: 'bg-sky-100 text-sky-900 border border-sky-300' },
  { id: 'entrenador', label: 'Recup. entrenador', badgeClass: 'bg-orange-100 text-orange-900 border border-orange-300' },
  { id: 'invitacion', label: 'Invitación', badgeClass: 'bg-purple-100 text-purple-900 border border-purple-300' }
];

const getSlotAttendanceStyle = (typeId = 'regular') => {
  const found = SLOT_ATTENDANCE_TYPES.find((t) => t.id === typeId);
  return found || SLOT_ATTENDANCE_TYPES[0];
};

const INITIAL_STAFF_ATTENDANCE = [];

// Configuración de la aplicación y servicios en la nube
const appId = typeof __app_id !== 'undefined' ? __app_id : 'academia-de-tenis-gmc';

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBUAddr3yeznAtjxhaXWvYodp28i_9b1oo',
  authDomain: 'academia-de-tenis-gmc.firebaseapp.com',
  projectId: 'academia-de-tenis-gmc',
  storageBucket: 'academia-de-tenis-gmc.firebasestorage.app',
  messagingSenderId: '127426720701',
  appId: '1:127426720701:web:fbd1632f6a7c92e81ed8d4',
  measurementId: 'G-2ZWTMQ0GB0'
};

function initCloudServices() {
  try {
    const rawConfig =
      typeof __firebase_config !== 'undefined' ? __firebase_config : null;
    const config = rawConfig
      ? typeof rawConfig === 'string'
        ? JSON.parse(rawConfig)
        : rawConfig
      : DEFAULT_FIREBASE_CONFIG;
    if (!config || !config.apiKey) return null;
    const app = getApps().length ? getApps()[0] : initializeApp(config);
    return { auth: getAuth(app), db: getFirestore(app) };
  } catch (err) {
    console.error('Error al inicializar Firebase:', err);
    return null;
  }
}

function AcademiaGMCApp() {
  // Usuarios y sesión
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentSession, setCurrentSession] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', pin: '' });
  const [loginError, setLoginError] = useState('');

  // Navegación y feedback
  const [activeTab, setActiveTab] = useState('students');
  const [toast, setToast] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('local'); // 'local' | 'cloud' | 'error'
  const [cloudUser, setCloudUser] = useState(null);
  const [db, setDb] = useState(null);

  // Datos principales
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [eurRate, setEurRate] = useState(65.5);
  const [usdRate, setUsdRate] = useState(58.2);
  const [planRates, setPlanRates] = useState(TRAINING_PLAN_RATES_EUR);
  const [showNewPlanForm, setShowNewPlanForm] = useState(false);
  const [newPlanForm, setNewPlanForm] = useState({
    name: '',
    1: 30,
    2: 50,
    3: 70,
    4: 90,
    5: 110
  });
  const [editingPlanName, setEditingPlanName] = useState(null);
  const [editingPlanDraft, setEditingPlanDraft] = useState({ name: '', 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [storeOrders, setStoreOrders] = useState(INITIAL_STORE_ORDERS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [staffAttendance, setStaffAttendance] = useState(INITIAL_STAFF_ATTENDANCE);
  const [auditLogs, setAuditLogs] = useState([]);
  const [tasksForJudith, setTasksForJudith] = useState([]);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('Judith Cañizalez');
  const [newTaskPriority, setNewTaskPriority] = useState('Media');
  const [leadNotifications, setLeadNotifications] = useState([]);
  const [showOpenTabsDrawer, setShowOpenTabsDrawer] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  // Filtros y vistas
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('Todas');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('Todos'); // 'Todos' | 'Pendientes' | 'Pagados'
  const [scheduleCampusFilter, setScheduleCampusFilter] = useState('Sede Parque El Retiro');
  const [scheduleAssignType, setScheduleAssignType] = useState('regular');
  const [storeCampusFilter, setStoreCampusFilter] = useState('Sede Parque El Retiro');
  const [storeOrdersView, setStoreOrdersView] = useState('all'); // 'all' | 'today'
  const [storeOrdersOnlyCampus, setStoreOrdersOnlyCampus] = useState(false);
  const [leadStatusFilter, setLeadStatusFilter] = useState('Todos');
  const [selectedProfitMonth, setSelectedProfitMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState({ username: '', pin: '' });

  // Modales y estado de detalle de tenista
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState(null);
  const [studentDetailTab, setStudentDetailTab] = useState('ficha');
  const [includeStoreBreakdown, setIncludeStoreBreakdown] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [campusSummaryFilter, setCampusSummaryFilter] = useState({ campus: null, status: 'todos' });
  const [showSecondPlanForm, setShowSecondPlanForm] = useState(false);
  // Estado para el monto de abono parcial de mensualidad
  const [abonoAmountInput, setAbonoAmountInput] = useState('');
  const [secondPlanForm, setSecondPlanForm] = useState({
    type: 'GYM GMC',
    planType: 'Grupo de 6',
    daysPerWeek: 2,
    scheduleText: '',
    tuitionEur: getPlanPriceEur('Grupo de 6', 2, TRAINING_PLAN_RATES_EUR)
  });

  // Formularios
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    phone: '',
    type: 'Tenis',
    campus: 'Sede Parque El Retiro',
    level: 'Principiante',
    planType: 'Grupo de 4',
    daysPerWeek: 2,
    tuitionEur: 50,
    dependencyType: 'Independiente',
    tutorName: '',
    tutorPhone: '',
    notes: ''
  });
  const [newProductForm, setNewProductForm] = useState({ name: '', priceUsd: '', stock: '' });
  const [newOrderForm, setNewOrderForm] = useState({
    studentId: '',
    productId: '',
    qty: 1,
    paid: false
  });
  const [newExpenseForm, setNewExpenseForm] = useState({
    description: '',
    category: 'Canchas',
    amountUsd: ''
  });
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    phone: '',
    campus: 'Sede Parque El Retiro',
    interest: '',
    preferredSchedule: '',
    nextFollowUpDate: '',
    notes: '',
    status: 'Por contactar / Nuevo'
  });
  const [newAttendanceForm, setNewAttendanceForm] = useState({
    staffName: 'Hector Miranda',
    status: 'Presente',
    note: ''
  });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Detectar si el dispositivo permite instalar la app en la pantalla de inicio (PWA)
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') {
      showToast('App instalada en tu pantalla de inicio.');
    }
    setInstallPromptEvent(null);
  };

  // Paso 1: Inicialización y autenticación previa obligatoria
  useEffect(() => {
    let unsubscribeAuth = null;
    try {
      const services = initCloudServices();
      if (!services || !services.auth || !services.db) return;
      setDb(services.db);

      const initAuth = async () => {
        try {
          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            await signInWithCustomToken(services.auth, __initial_auth_token);
          } else {
            await signInAnonymously(services.auth);
          }
        } catch {
          setCloudStatus('error');
        }
      };
      initAuth();

      unsubscribeAuth = onAuthStateChanged(services.auth, (user) => {
        setCloudUser(user);
      });
    } catch {
      setCloudStatus('local');
    }

    return () => {
      if (typeof unsubscribeAuth === 'function') unsubscribeAuth();
    };
  }, []);

  // Paso 2: Sincronización en tiempo real una vez autenticado
  useEffect(() => {
    if (!db || !cloudUser) return;
    let unsubscribe = null;
    try {
      const stateDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'gmc_academy', 'main_state');
      unsubscribe = onSnapshot(
        stateDocRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.users)) setUsers(data.users);
            if (Array.isArray(data.students)) setStudents(data.students);
            if (Array.isArray(data.schedules)) setSchedules(data.schedules);
            if (typeof data.eurRate === 'number') setEurRate(data.eurRate);
            if (typeof data.usdRate === 'number') setUsdRate(data.usdRate);
            if (data.planRates && typeof data.planRates === 'object' && Object.keys(data.planRates).length > 0) {
              setPlanRates(data.planRates);
            }
            if (Array.isArray(data.products)) setProducts(data.products);
            if (Array.isArray(data.storeOrders)) setStoreOrders(data.storeOrders);
            if (Array.isArray(data.expenses)) setExpenses(data.expenses);
            if (Array.isArray(data.leads)) setLeads(data.leads);
            if (Array.isArray(data.staffAttendance)) setStaffAttendance(data.staffAttendance);
            if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
            if (Array.isArray(data.tasksForJudith)) setTasksForJudith(data.tasksForJudith);
            if (Array.isArray(data.leadNotifications)) setLeadNotifications(data.leadNotifications);
          }
          setCloudStatus('cloud');
        },
        () => {
          setCloudStatus('error');
        }
      );
    } catch {
      setCloudStatus('error');
    }

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [db, cloudUser]);

  const syncToCloud = async (partial) => {
    if (!db || !cloudUser) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'gmc_academy', 'main_state'),
        partial,
        { merge: true }
      );
      setCloudStatus('cloud');
    } catch {
      setCloudStatus('error');
    }
  };

  const addAudit = (actionText) => {
    const actor = currentSession ? `${currentSession.name} (${currentSession.role})` : 'Sistema';
    const entry = {
      id: `log-${Date.now()}`,
      actor,
      action: actionText,
      at: new Date().toLocaleString('es-VE')
    };
    const next = [entry, ...auditLogs].slice(0, 100);
    setAuditLogs(next);
    syncToCloud({ auditLogs: next });
  };

  // Permisos por rol
  const isStoreMobile = currentSession && currentSession.role === 'Tienda Móvil';
  const canManageSchedules =
    currentSession && ['Coordinadora', 'Director'].includes(currentSession.role);
  const canManageInventory = currentSession && currentSession.role === 'Administradora';
  const canRegisterStoreSale =
    currentSession && ['Coordinadora', 'Tienda Móvil'].includes(currentSession.role);
  const canToggleStorePaid =
    currentSession && ['Coordinadora', 'Tienda Móvil'].includes(currentSession.role);
  const isCoordinator = currentSession && currentSession.role === 'Coordinadora';
  const isDirector = currentSession && currentSession.role === 'Director';
  const isOwnerOrAdmin =
    currentSession && ['Dueño', 'Administradora'].includes(currentSession.role);
  const canManageStudents =
    currentSession &&
    ['Dueño', 'Administradora', 'Director'].includes(currentSession.role);
  const canEditRates = isOwnerOrAdmin;

  // Gestión de Programas / Tarifario (solo Judith / Administradora y Dueño)
  const handleStartEditPlan = (planName) => {
    const table = planRates[planName] || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    setEditingPlanName(planName);
    setEditingPlanDraft({
      name: planName,
      1: table[1] ?? 0,
      2: table[2] ?? 0,
      3: table[3] ?? 0,
      4: table[4] ?? 0,
      5: table[5] ?? 0
    });
  };

  const handleSaveEditPlan = () => {
    const newName = editingPlanDraft.name.trim();
    if (!newName) {
      showToast('El nombre del programa no puede estar vacío.', 'error');
      return;
    }
    const nextRates = {};
    Object.entries(planRates).forEach(([k, v]) => {
      if (k === editingPlanName) {
        nextRates[newName] = {
          1: parseFloat(editingPlanDraft[1]) || 0,
          2: parseFloat(editingPlanDraft[2]) || 0,
          3: parseFloat(editingPlanDraft[3]) || 0,
          4: parseFloat(editingPlanDraft[4]) || 0,
          5: parseFloat(editingPlanDraft[5]) || 0
        };
      } else {
        nextRates[k] = v;
      }
    });
    setPlanRates(nextRates);
    syncToCloud({ planRates: nextRates });
    addAudit(`Editó el programa de entrenamiento "${editingPlanName}" → "${newName}".`);
    setEditingPlanName(null);
    showToast('Programa actualizado.');
  };

  const handleCreatePlan = (e) => {
    e.preventDefault();
    const name = newPlanForm.name.trim();
    if (!name) {
      showToast('Escribe el nombre del programa (ej: Grupo de 3).', 'error');
      return;
    }
    if (planRates[name]) {
      showToast('Ya existe un programa con ese nombre.', 'error');
      return;
    }
    const nextRates = {
      ...planRates,
      [name]: {
        1: parseFloat(newPlanForm[1]) || 0,
        2: parseFloat(newPlanForm[2]) || 0,
        3: parseFloat(newPlanForm[3]) || 0,
        4: parseFloat(newPlanForm[4]) || 0,
        5: parseFloat(newPlanForm[5]) || 0
      }
    };
    setPlanRates(nextRates);
    syncToCloud({ planRates: nextRates });
    addAudit(`Creó el programa de entrenamiento "${name}".`);
    setNewPlanForm({ name: '', 1: 30, 2: 50, 3: 70, 4: 90, 5: 110 });
    setShowNewPlanForm(false);
    showToast('Nuevo programa agregado.');
  };

  const handleDeletePlan = (planName) => {
    if (Object.keys(planRates).length <= 1) {
      showToast('Debe quedar al menos un programa activo.', 'error');
      return;
    }
    const nextRates = { ...planRates };
    delete nextRates[planName];
    setPlanRates(nextRates);
    syncToCloud({ planRates: nextRates });
    addAudit(`Eliminó el programa de entrenamiento "${planName}".`);
    showToast('Programa eliminado.');
  };

  // Cálculos memorizados
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const matchCampus = campusFilter === 'Todas' || s.campus === campusFilter;
      const matchPayment =
        paymentStatusFilter === 'Todos' ||
        (paymentStatusFilter === 'Pagados' && s.tuitionPaid) ||
        (paymentStatusFilter === 'Pendientes' && !s.tuitionPaid);
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.planType || '').toLowerCase().includes(q) ||
        (s.level || '').toLowerCase().includes(q);
      return matchCampus && matchPayment && matchQuery;
    });
  }, [students, searchQuery, campusFilter, paymentStatusFilter]);

  const totalEurProjected = useMemo(
    () => students.reduce((acc, s) => acc + getStudentTotalTuitionEur(s), 0),
    [students]
  );

  const totalEurPaid = useMemo(
    () =>
      students
        .filter((s) => s.tuitionPaid)
        .reduce((acc, s) => acc + getStudentTotalTuitionEur(s), 0),
    [students]
  );

  const totalStorePaidUsd = useMemo(
    () =>
      storeOrders
        .filter((o) => o.paid)
        .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0),
    [storeOrders]
  );

  const totalExpensesUsd = useMemo(
    () => expenses.reduce((acc, e) => acc + (parseFloat(e.amountUsd) || 0), 0),
    [expenses]
  );

  const netBalanceBs = useMemo(
    () => totalEurPaid * eurRate + totalStorePaidUsd * usdRate - totalExpensesUsd * usdRate,
    [totalEurPaid, totalStorePaidUsd, totalExpensesUsd, eurRate, usdRate]
  );

  const getStudentStoreDebt = (studentId) =>
    storeOrders
      .filter((o) => o.studentId === studentId && !o.paid)
      .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0);

  // Autenticación
  const handleLogin = (e) => {
    e.preventDefault();
    const u = users.find(
      (usr) =>
        usr.username.toLowerCase() === loginForm.username.trim().toLowerCase() &&
        usr.pin === loginForm.pin.trim()
    );
    if (!u) {
      setLoginError('Usuario o PIN incorrecto.');
      return;
    }
    setLoginError('');
    setCurrentSession(u);
    setAccountForm({ username: u.username, pin: u.pin });
    if (u.role === 'Tienda Móvil') {
      setActiveTab('store');
    } else if (['Coordinadora', 'Director'].includes(u.role)) {
      setActiveTab('schedules');
    } else {
      setActiveTab('students');
    }
    showToast(`Bienvenido/a, ${u.name}`);
  };

  const handleLogout = () => {
    setCurrentSession(null);
    setLoginForm({ username: '', pin: '' });
    setLoginError('');
    setSelectedStudentDetail(null);
    setShowAccountModal(false);
    setShowAddStudentModal(false);
    setEditingStudent(null);
  };

  const handleSaveSecondPlan = (studentId) => {
    const nextStudents = students.map((st) => {
      if (st.id !== studentId) return st;
      return {
        ...st,
        secondaryPlan: {
          type: secondPlanForm.type,
          planType: secondPlanForm.planType,
          daysPerWeek: parseInt(secondPlanForm.daysPerWeek, 10) || 1,
          scheduleText: secondPlanForm.scheduleText.trim(),
          tuitionEur: parseFloat(secondPlanForm.tuitionEur) || 0
        }
      };
    });
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    const target = nextStudents.find((s) => s.id === studentId);
    if (target) {
      addAudit(
        `Agregó segundo plan (${secondPlanForm.type} - ${secondPlanForm.planType}) a ${target.name}.`
      );
    }
    setShowSecondPlanForm(false);
    showToast('Segundo plan agregado.');
  };

  const handleRemoveSecondPlan = (studentId) => {
    const nextStudents = students.map((st) => {
      if (st.id !== studentId) return st;
      const { secondaryPlan, ...rest } = st;
      return rest;
    });
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    const target = students.find((s) => s.id === studentId);
    if (target) addAudit(`Quitó el segundo plan de ${target.name}.`);
    showToast('Segundo plan eliminado.');
  };

  const handleSaveAccount = (e) => {
    e.preventDefault();
    if (!accountForm.username.trim() || !accountForm.pin.trim()) {
      showToast('Completa usuario y PIN.', 'error');
      return;
    }
    const nextUsers = users.map((u) =>
      u.id === currentSession.id
        ? { ...u, username: accountForm.username.trim(), pin: accountForm.pin.trim() }
        : u
    );
    setUsers(nextUsers);
    setCurrentSession({
      ...currentSession,
      username: accountForm.username.trim(),
      pin: accountForm.pin.trim()
    });
    syncToCloud({ users: nextUsers });
    addAudit('Actualizó sus credenciales de acceso.');
    setShowAccountModal(false);
    showToast('Credenciales actualizadas.');
  };

  // Gestión de Tenistas
  const handleCreateStudent = (e) => {
    e.preventDefault();
    if (!newStudentForm.name.trim()) {
      showToast('Ingresa el nombre del tenista o atleta.', 'error');
      return;
    }
    const created = {
      id: `stu-${Date.now()}`,
      ...newStudentForm,
      name: newStudentForm.name.trim(),
      tuitionEur: parseFloat(newStudentForm.tuitionEur) || 0,
      tuitionPaid: false
    };
    const nextStudents = [created, ...students];
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    addAudit(`Agregó a ${created.name} (${created.planType}, ${created.daysPerWeek} d/sem).`);
    setShowAddStudentModal(false);
    setNewStudentForm({
      name: '',
      phone: '',
      type: 'Tenis',
      campus: 'Sede Parque El Retiro',
      level: 'Principiante',
      planType: 'Grupo de 4',
      daysPerWeek: 2,
      tuitionEur: getPlanPriceEur('Grupo de 4', 2, planRates),
      dependencyType: 'Independiente',
      tutorName: '',
      tutorPhone: '',
      notes: ''
    });
    showToast('Tenista agregado correctamente.');
  };

  const handleSaveEditStudent = (e) => {
    e.preventDefault();
    if (!editingStudent?.name?.trim()) return;
    const nextStudents = students.map((s) =>
      s.id === editingStudent.id
        ? { ...editingStudent, tuitionEur: parseFloat(editingStudent.tuitionEur) || 0 }
        : s
    );
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    addAudit(`Editó la ficha de ${editingStudent.name}.`);
    setEditingStudent(null);
    showToast('Ficha actualizada.');
  };

  const handleDeleteStudent = (id) => {
    const target = students.find((s) => s.id === id);
    const nextStudents = students.filter((s) => s.id !== id);
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    if (target) addAudit(`Eliminó la ficha de ${target.name}.`);
    showToast('Tenista eliminado.');
  };

  const handleToggleTuition = (id) => {
    const nextStudents = students.map((s) =>
      s.id === id ? { ...s, tuitionPaid: !s.tuitionPaid } : s
    );
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    const target = nextStudents.find((s) => s.id === id);
    if (target) {
      addAudit(
        `Marcó mensualidad de ${target.name} como ${target.tuitionPaid ? 'Pagada' : 'Pendiente'}.`
      );
    }
  };

  // Gestión de Horarios (solo Coordinadora y Director)
  const handleAssignStudentToSlot = (campus, day, hour, studentId, typeId = 'regular') => {
    if (!canManageSchedules || !studentId) return;
    const existing = schedules.find(
      (sc) => sc.campus === campus && sc.day === day && sc.hour === hour
    );
    let nextSchedules;
    if (existing) {
      if (existing.studentIds.includes(studentId)) return;
      nextSchedules = schedules.map((sc) =>
        sc.id === existing.id
          ? {
              ...sc,
              studentIds: [...sc.studentIds, studentId],
              studentMeta: { ...(sc.studentMeta || {}), [studentId]: typeId }
            }
          : sc
      );
    } else {
      nextSchedules = [
        ...schedules,
        {
          id: `sch-${Date.now()}`,
          campus,
          day,
          hour,
          studentIds: [studentId],
          studentMeta: { [studentId]: typeId }
        }
      ];
    }
    setSchedules(nextSchedules);
    syncToCloud({ schedules: nextSchedules });
    const st = students.find((s) => s.id === studentId);
    const metaLabel = getSlotAttendanceStyle(typeId).label;
    addAudit(`Asignó a ${st?.name || 'tenista'} (${metaLabel}) en ${campus} (${day} ${hour}).`);
    showToast(`Tenista asignado (${metaLabel}).`);
  };

  const handleRemoveStudentFromSlot = (campus, day, hour, studentId) => {
    if (!canManageSchedules) return;
    const nextSchedules = schedules
      .map((sc) => {
        if (sc.campus === campus && sc.day === day && sc.hour === hour) {
          const nextMeta = { ...(sc.studentMeta || {}) };
          delete nextMeta[studentId];
          return {
            ...sc,
            studentIds: sc.studentIds.filter((id) => id !== studentId),
            studentMeta: nextMeta
          };
        }
        return sc;
      })
      .filter((sc) => sc.studentIds.length > 0);
    setSchedules(nextSchedules);
    syncToCloud({ schedules: nextSchedules });
    const st = students.find((s) => s.id === studentId);
    addAudit(`Quitó a ${st?.name || 'tenista'} de ${campus} (${day} ${hour}).`);
  };

  // Gestión de Tienda / Inventario
  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProductForm.name.trim()) return;
    const created = {
      id: `prod-${Date.now()}`,
      name: newProductForm.name.trim(),
      priceUsd: parseFloat(newProductForm.priceUsd) || 0,
      stock: parseInt(newProductForm.stock, 10) || 0,
      campus: storeCampusFilter
    };
    const nextProducts = [created, ...products];
    setProducts(nextProducts);
    syncToCloud({ products: nextProducts });
    addAudit(`Agregó producto: ${created.name} (${storeCampusFilter}).`);
    setNewProductForm({ name: '', priceUsd: '', stock: '' });
    showToast(`Producto agregado en ${storeCampusFilter}.`);
  };

  const handleAdjustStock = (id, delta) => {
    const nextProducts = products.map((p) =>
      p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p
    );
    setProducts(nextProducts);
    syncToCloud({ products: nextProducts });
  };

  const handleCreateStoreOrder = (e) => {
    e.preventDefault();
    const student = students.find((s) => s.id === newOrderForm.studentId);
    const product = products.find((p) => p.id === newOrderForm.productId);
    const qty = Math.max(1, parseInt(newOrderForm.qty, 10) || 1);
    if (!student || !product) {
      showToast('Selecciona un tenista y un producto.', 'error');
      return;
    }
    if (product.stock < qty) {
      showToast('Stock insuficiente para esa cantidad.', 'error');
      return;
    }
    const nextProducts = products.map((p) =>
      p.id === product.id ? { ...p, stock: p.stock - qty } : p
    );
    const order = {
      id: `ord-${Date.now()}`,
      studentId: student.id,
      productId: product.id,
      productName: product.name,
      campus: product.campus || storeCampusFilter,
      qty,
      totalUsd: parseFloat((product.priceUsd * qty).toFixed(2)),
      paid: Boolean(newOrderForm.paid),
      date: new Date().toLocaleDateString('es-VE')
    };
    const nextOrders = [order, ...storeOrders];
    setProducts(nextProducts);
    setStoreOrders(nextOrders);
    syncToCloud({ products: nextProducts, storeOrders: nextOrders });
    addAudit(
      `Registró consumo de ${qty}x ${product.name} (${order.campus}) para ${student.name} - ${order.paid ? 'Pagado' : 'Pendiente'}.`
    );
    setNewOrderForm({ studentId: '', productId: '', qty: 1, paid: false });
    showToast('Consumo registrado.');
  };
// Resumen automático de Solventes, En mora, Solo Mensualidad y Solo Tienda por Sede
  const campusStatusSummary = useMemo(() => {
    const normalizeCampus = (c) => (c || 'Sede Parque El Retiro').toLowerCase();
    const isLaCasona = (c) => normalizeCampus(c).includes('casona');

    const enrichStudent = (st) => {
      const pendingTuitionEur = st.tuitionPaid ? 0 : getStudentTotalTuitionEur(st);
      const pendingStoreUsd = storeOrders
        .filter((o) => o.studentId === st.id && !o.paid)
        .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0);
      const pendingBs = pendingTuitionEur * eurRate + pendingStoreUsd * usdRate;
      return { ...st, pendingTuitionEur, pendingStoreUsd, pendingBs };
    };

    const buildGroup = (list) => {
      const todos = list.map(enrichStudent);
      const solventes = todos.filter((st) => st.pendingBs <= 0);
      const enMora = todos
        .filter((st) => st.pendingBs > 0)
        .sort((a, b) => b.pendingBs - a.pendingBs);
      const soloMensualidad = todos
        .filter((st) => st.pendingTuitionEur > 0)
        .sort((a, b) => b.pendingTuitionEur - a.pendingTuitionEur);
      const soloTienda = todos
        .filter((st) => st.pendingStoreUsd > 0)
        .sort((a, b) => b.pendingStoreUsd - a.pendingStoreUsd);
      const totalMoraBs = enMora.reduce((acc, st) => acc + st.pendingBs, 0);

      return {
        todos,
        solventes,
        enMora,
        soloMensualidad,
        soloTienda,
        total: todos.length,
        totalMoraBs
      };
    };

    const retiroList = students.filter((st) => !isLaCasona(st.campus));
    const casonaList = students.filter((st) => isLaCasona(st.campus));

    return {
      retiro: buildGroup(retiroList),
      casona: buildGroup(casonaList)
    };
  }, [students, storeOrders, eurRate, usdRate]);
  const handleToggleStoreOrderPaid = (orderId) => {
    const nextOrders = storeOrders.map((o) =>
      o.id === orderId ? { ...o, paid: !o.paid } : o
    );
    setStoreOrders(nextOrders);
    syncToCloud({ storeOrders: nextOrders });
  };// Guarda o actualiza el nombre del grupo para un horario (Sede + Día + Hora)
  const handleUpdateSlotGroupName = (campus, day, hour, groupName) => {
    const idx = schedules.findIndex(
      (sc) => sc.campus === campus && sc.day === day && sc.hour === hour
    );

    let nextSchedules;
    if (idx >= 0) {
      nextSchedules = schedules.map((sc, i) =>
        i === idx ? { ...sc, groupName } : sc
      );
    } else {
      nextSchedules = [
        ...schedules,
        {
          id: `${campus}-${day}-${hour}-${Date.now()}`,
          campus,
          day,
          hour,
          studentIds: [],
          studentMeta: {},
          groupName
        }
      ];
    }

    setSchedules(nextSchedules);
    syncToCloud({ schedules: nextSchedules });
  };
  // Calcula el saldo pendiente de mensualidad restando los abonos registrados
  const getStudentPendingTuitionEur = (st) => {
    if (st.tuitionPaid) return 0;
    const total = getStudentTotalTuitionEur(st);
    const paid = parseFloat(st.tuitionPaidAmountEur) || 0;
    return Math.max(0, total - paid);
  };

  // Registra un abono parcial a la mensualidad del alumno
  const handleRegisterAbono = (student, rawAmount) => {
    const amount = parseFloat(rawAmount);
    if (!amount || amount <= 0) return;

    const totalTuition = getStudentTotalTuitionEur(student);
    const prevPaid = parseFloat(student.tuitionPaidAmountEur) || 0;
    const newPaid = Math.min(totalTuition, prevPaid + amount);
    const isNowFullyPaid = newPaid >= totalTuition;

    const nextStudents = students.map((st) =>
      st.id === student.id
        ? {
            ...st,
            tuitionPaidAmountEur: newPaid,
            tuitionPaid: isNowFullyPaid
          }
        : st
    );

    setStudents(nextStudents);
    if (selectedStudentDetail && selectedStudentDetail.id === student.id) {
      setSelectedStudentDetail({
        ...selectedStudentDetail,
        tuitionPaidAmountEur: newPaid,
        tuitionPaid: isNowFullyPaid
      });
    }
    setAbonoAmountInput('');
    syncToCloud({ students: nextStudents });
  };
  const handleRegisterFamilyAbono = (members, rawAmount) => {
    const amount = parseFloat(rawAmount);
    if (!members || members.length === 0 || isNaN(amount) || amount <= 0) return;

    let remaining = amount;
    const updatesById = {};

    members.forEach((m) => {
      if (remaining <= 0) return;
      const pending = getStudentPendingTuitionEur(m);
      if (pending <= 0) return;

      const applied = Math.min(pending, remaining);
      const prevPaid = parseFloat(m.tuitionPaidAmountEur) || 0;
      const totalTuition = getStudentTotalTuitionEur(m);
      const newPaid = Math.min(totalTuition, prevPaid + applied);
      const isNowFullyPaid = newPaid >= totalTuition;

      updatesById[m.id] = {
        tuitionPaidAmountEur: newPaid,
        tuitionPaid: isNowFullyPaid,
      };
      remaining -= applied;
    });

    if (Object.keys(updatesById).length === 0) return;

    const nextStudents = students.map((st) =>
      updatesById[st.id] ? { ...st, ...updatesById[st.id] } : st
    );

    setStudents(nextStudents);
    if (selectedStudentDetail && updatesById[selectedStudentDetail.id]) {
      setSelectedStudentDetail({
        ...selectedStudentDetail,
        ...updatesById[selectedStudentDetail.id],
      });
    }
    setAbonoAmountInput('');
    syncToCloud({ students: nextStudents });
  };
  // Construye los datos del recibo oficial GMC (Mensualidad y/o Tienda)
  const handleBuildReceiptData = (student, includeFamily = false) => {
    const targetMembers = includeFamily
      ? [
          student,
          ...students.filter(
            (st) =>
              st.dependencyType === 'Dependiente' &&
              st.tutorName &&
              normalizePersonName(st.tutorName) === normalizePersonName(student.name)
          )
        ]
      : [student];
    const memberIds = targetMembers.map((m) => m.id);
    const paidOrders = storeOrders.filter(
      (o) => memberIds.includes(o.studentId) && o.paid
    );
    const paidTuitionMembers = targetMembers.filter((m) => m.tuitionPaid);
    const pendingTuitionEur = targetMembers.reduce(
      (acc, m) => acc + (m.tuitionPaid ? 0 : getStudentTotalTuitionEur(m)),
      0
    );
    const pendingStoreUsd = storeOrders
      .filter((o) => memberIds.includes(o.studentId) && !o.paid)
      .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0);
    const paidTuitionEur = paidTuitionMembers.reduce(
      (acc, m) => acc + getStudentTotalTuitionEur(m),
      0
    );
    const paidStoreUsd = paidOrders.reduce(
      (acc, o) => acc + (parseFloat(o.totalUsd) || 0),
      0
    );
    const totalPaidBs = paidTuitionEur * eurRate + paidStoreUsd * usdRate;
    const totalPendingBs = pendingTuitionEur * eurRate + pendingStoreUsd * usdRate;
    const now = new Date();
    const code = `#GMC-${String(now.getTime()).slice(-4)}`;
    return {
      code,
      date: now.toLocaleString('es-VE'),
      studentName: student.name,
      campus: student.campus || 'Sede Parque El Retiro',
      targetPhone:
        student.dependencyType === 'Dependiente' && student.tutorPhone
          ? student.tutorPhone
          : student.phone || '',
      verifiedBy: currentSession?.name || 'Judith Cañizalez',
      paidTuitionMembers,
      paidOrders,
      paidTuitionEur,
      paidStoreUsd,
      totalPaidBs,
      pendingTuitionEur,
      pendingStoreUsd,
      totalPendingBs,
      isFamily: includeFamily
    };
  };

  const handleSendReceiptWhatsApp = (receipt) => {
    const tuitionLines = receipt.paidTuitionMembers.map(
      (m) =>
        `  • Mensualidad ${m.name} (${m.planType || 'Grupo de 4'}): €${getStudentTotalTuitionEur(m).toFixed(2)}`
    );
    const storeLines = receipt.paidOrders.map(
      (o) => `  • ${o.qty}x ${o.productName}: $${(parseFloat(o.totalUsd) || 0).toFixed(2)}`
    );
    const details = [...tuitionLines, ...storeLines];
    const msg = [
      `*COMPROBANTE DE PAGO — ACADEMIA DE TENIS GMC* 🎾`,
      `Recibo: ${receipt.code}`,
      `Alumno / Titular: ${receipt.studentName}`,
      `Sede: ${receipt.campus}`,
      `Fecha: ${receipt.date}`,
      details.length > 0 ? `\n*Conceptos pagados:*\n${details.join('\n')}` : `\n*Sin pagos registrados aún.*`,
      `\nTotal Pagado: Bs. ${receipt.totalPaidBs.toFixed(2)}`,
      `Saldo Pendiente: Bs. ${receipt.totalPendingBs.toFixed(2)} (${receipt.totalPendingBs <= 0 ? 'Al día ✅' : 'Pendiente'})`,
      `Verificado por: ${receipt.verifiedBy}`,
      ``,
      `¡Gracias por ser parte de la Academia de Tenis GMC!`
    ].join('\n');

    const digits = (receipt.targetPhone || '').replace(/\D/g, '');
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCloseStudentOpenTab = (studentId) => {
    const nextOrders = storeOrders.map((o) =>
      o.studentId === studentId && !o.paid ? { ...o, paid: true } : o
    );
    setStoreOrders(nextOrders);
    syncToCloud({ storeOrders: nextOrders });
    const st = students.find((s) => s.id === studentId);
    addAudit(`Cerró y cobró cuenta abierta de tienda de ${st?.name || 'tenista'}.`);
    showToast(`Cuenta de ${st?.name || 'tenista'} cobrada.`);
  };

  const openTabsByStudent = useMemo(() => {
    const map = {};
    storeOrders
      .filter((o) => !o.paid)
      .forEach((o) => {
        if (!map[o.studentId]) {
          const st = students.find((s) => s.id === o.studentId);
          map[o.studentId] = {
            studentId: o.studentId,
            studentName: st?.name || 'Tenista',
            totalUsd: 0,
            orders: []
          };
        }
        map[o.studentId].totalUsd += parseFloat(o.totalUsd) || 0;
        map[o.studentId].orders.push(o);
      });
    return Object.values(map);
  }, [storeOrders, students]);

  // Gastos, Interesados y Asistencia Staff
  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpenseForm.description.trim()) return;
    const created = {
      id: `exp-${Date.now()}`,
      description: newExpenseForm.description.trim(),
      category: newExpenseForm.category,
      amountUsd: parseFloat(newExpenseForm.amountUsd) || 0,
      date: new Date().toLocaleDateString('es-VE')
    };
    const nextExpenses = [created, ...expenses];
    setExpenses(nextExpenses);
    syncToCloud({ expenses: nextExpenses });
    addAudit(`Registró gasto: ${created.description} ($${created.amountUsd}).`);
    setNewExpenseForm({ description: '', category: 'Canchas', amountUsd: '' });
    showToast('Gasto registrado.');
  };

  const handleAddLead = (e) => {
    e.preventDefault();
    if (!newLeadForm.name.trim()) return;
    const created = {
      id: `lead-${Date.now()}`,
      ...newLeadForm,
      name: newLeadForm.name.trim(),
      status: newLeadForm.status || 'Por contactar / Nuevo'
    };
    const nextLeads = [created, ...leads];
    const shouldNotifyJudith = isCoordinator;
    const nextNotifications = shouldNotifyJudith
      ? [
          {
            id: `notif-${Date.now()}`,
            message: `${currentSession?.name || 'Margaret Blanco'} registró un nuevo interesado: ${created.name} (${created.campus}).`,
            createdAt: new Date().toLocaleString('es-VE'),
            read: false
          },
          ...leadNotifications
        ]
      : leadNotifications;
    setLeads(nextLeads);
    if (shouldNotifyJudith) setLeadNotifications(nextNotifications);
    syncToCloud(
      shouldNotifyJudith
        ? { leads: nextLeads, leadNotifications: nextNotifications }
        : { leads: nextLeads }
    );
    addAudit(`Registró interesado: ${created.name} (${created.status}).`);
    setNewLeadForm({
      name: '',
      phone: '',
      campus: 'Sede Parque El Retiro',
      interest: '',
      preferredSchedule: '',
      nextFollowUpDate: '',
      notes: '',
      status: 'Por contactar / Nuevo'
    });
    showToast(
      shouldNotifyJudith
        ? 'Interesado registrado y notificado a Judith.'
        : 'Interesado agregado.'
    );
  };

  const handleDismissLeadNotification = (notifId) => {
    const nextNotifications = leadNotifications.map((n) =>
      n.id === notifId ? { ...n, read: true } : n
    );
    setLeadNotifications(nextNotifications);
    syncToCloud({ leadNotifications: nextNotifications });
  };

  const handleUpdateLeadStatus = (leadId, nextStatus) => {
    const nextLeads = leads.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l));
    setLeads(nextLeads);
    syncToCloud({ leads: nextLeads });
    const target = nextLeads.find((l) => l.id === leadId);
    if (target) addAudit(`Actualizó estado de interesado ${target.name} a ${nextStatus}.`);
    showToast('Estado de seguimiento actualizado.');
  };

  const handleUpdateLeadNotes = (leadId, notes) => {
    const nextLeads = leads.map((l) => (l.id === leadId ? { ...l, notes } : l));
    setLeads(nextLeads);
    syncToCloud({ leads: nextLeads });
  };

  const handleConvertLeadToStudent = (lead) => {
    if (!canManageStudents) return;
    const exists = students.some(
      (s) => s.name.trim().toLowerCase() === (lead.name || '').trim().toLowerCase()
    );
    if (!exists) {
      const createdStudent = {
        id: `stu-${Date.now()}`,
        name: lead.name.trim(),
        phone: lead.phone || '',
        type: 'Tenis',
        campus: lead.campus || 'Sede Parque El Retiro',
        level: lead.interest || 'Principiante',
        planType: 'Grupo de 4',
        daysPerWeek: 2,
        tuitionEur: getPlanPriceEur('Grupo de 4', 2, planRates),
        tuitionPaid: false,
        dependencyType: 'Independiente',
        tutorName: '',
        tutorPhone: '',
        notes: [lead.preferredSchedule, lead.notes].filter(Boolean).join(' • ')
      };
      const nextStudents = [createdStudent, ...students];
      setStudents(nextStudents);
      syncToCloud({ students: nextStudents });
      addAudit(`Convirtió al interesado ${lead.name} en Tenista activo.`);
    }
    const nextLeads = leads.map((l) =>
      l.id === lead.id ? { ...l, status: 'Inscrito / Convertido' } : l
    );
    setLeads(nextLeads);
    syncToCloud({ leads: nextLeads });
    showToast(`${lead.name} pasó a Tenistas y Atletas.`);
  };

  const handleAddStaffAttendance = (e) => {
    e.preventDefault();
    const created = {
      id: `att-${Date.now()}`,
      ...newAttendanceForm,
      date: new Date().toLocaleDateString('es-VE')
    };
    const nextAtt = [created, ...staffAttendance];
    setStaffAttendance(nextAtt);
    syncToCloud({ staffAttendance: nextAtt });
    addAudit(`Asistencia staff: ${created.staffName} - ${created.status}.`);
    setNewAttendanceForm({ staffName: 'Hector Miranda', status: 'Presente', note: '' });
    showToast('Asistencia registrada.');
  };

  const handleAddTaskForJudith = (e) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const defaultTarget = isCoordinator ? 'Judith Cañizalez' : 'Margaret Blanco';
    const created = {
      id: `task-${Date.now()}`,
      text: newTaskText.trim(),
      createdBy: currentSession?.name || 'Sistema',
      assignedTo: newTaskAssignee || defaultTarget,
      priority: newTaskPriority || 'Media',
      createdAt: new Date().toLocaleString('es-VE'),
      done: false
    };
    const nextTasks = [created, ...tasksForJudith];
    setTasksForJudith(nextTasks);
    syncToCloud({ tasksForJudith: nextTasks });
    addAudit(
      `Envió tarea (${created.priority}) para ${created.assignedTo}: ${created.text}`
    );
    setNewTaskText('');
    setNewTaskPriority('Media');
    showToast(`Tarea enviada para ${created.assignedTo}.`);
  };

  const handleUpdateTaskPriority = (taskId, priority) => {
    const nextTasks = tasksForJudith.map((t) =>
      t.id === taskId ? { ...t, priority } : t
    );
    setTasksForJudith(nextTasks);
    syncToCloud({ tasksForJudith: nextTasks });
  };

  const handleToggleTaskForJudith = (taskId) => {
    const nextTasks = tasksForJudith.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );
    setTasksForJudith(nextTasks);
    syncToCloud({ tasksForJudith: nextTasks });
  };

  // ==========================================
  // Pantalla de Inicio de Sesión
  // ==========================================
  if (!currentSession) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-3xl p-6 shadow-2xl border border-[#fbbf24]/30 space-y-5">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0f172a] text-[#fbbf24] font-black text-xl shadow">
              GMC
            </div>
            <h1 className="text-xl font-black text-[#0f172a]">Academia de Tenis GMC</h1>
            <p className="text-xs text-slate-500">Ingresa con tu usuario y PIN personal</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Usuario</label>
              <input
                type="text"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                placeholder="ej: judith"
                className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">PIN</label>
              <input
                type="password"
                value={loginForm.pin}
                onChange={(e) => setLoginForm({ ...loginForm, pin: e.target.value })}
                placeholder="••••"
                className="w-full p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
              />
            </div>
            {loginError && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-semibold text-center">
                {loginError}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold text-sm hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Entrar al Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ==========================================
  // Vista exclusiva de teléfono: Tienda Móvil (Margaret)
  // ==========================================
  if (isStoreMobile) {
    const mobileCampusProducts = products.filter(
      (p) => (p.campus || 'Sede Parque El Retiro') === storeCampusFilter
    );
    const todayStr = new Date().toLocaleDateString('es-VE');
    const todayOrders = storeOrders.filter(
      (o) =>
        o.date === todayStr &&
        (o.campus || 'Sede Parque El Retiro') === storeCampusFilter
    );
    const selectedProduct = mobileCampusProducts.find(
      (p) => p.id === newOrderForm.productId
    );
    const previewTotalUsd = selectedProduct
      ? selectedProduct.priceUsd * (parseInt(newOrderForm.qty, 10) || 1)
      : 0;

    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 pb-10">
        {toast && (
          <div
            className={`fixed bottom-4 left-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl text-xs font-extrabold flex items-center justify-center gap-2 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-[#0f172a] text-[#fbbf24]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {toast.msg}
          </div>
        )}

        <header className="bg-[#0f172a] text-white border-b border-[#fbbf24]/30 sticky top-0 z-30">
          <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#fbbf24] text-[#0f172a] font-black flex items-center justify-center text-xs">
                GMC
              </div>
              <div>
                <h1 className="font-black text-sm leading-tight">Tienda Móvil</h1>
                <div className="text-[10px] text-slate-300 flex items-center gap-1.5">
                  <span>{currentSession.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    {cloudStatus === 'cloud'
                      ? 'Nube activa'
                      : cloudStatus === 'error'
                      ? 'Reconectando'
                      : 'Sin sync nube'}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-600 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </header>

        <main className="max-w-md mx-auto px-3 pt-4 space-y-4">
          {/* Selector grande de sede */}
          <div className="grid grid-cols-2 gap-2">
            {CAMPUSES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setStoreCampusFilter(c);
                  setNewOrderForm((prev) => ({ ...prev, productId: '' }));
                }}
                className={`py-3 px-2 rounded-2xl text-xs font-black text-center border cursor-pointer transition ${
                  storeCampusFilter === c
                    ? 'bg-[#0f172a] text-[#fbbf24] border-[#0f172a] shadow'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {c.replace('Sede ', '')}
              </button>
            ))}
          </div>

          {/* Formulario rápido táctil */}
          <form
            onSubmit={handleCreateStoreOrder}
            className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-black text-[#0f172a] block">
                1. Selecciona el Tenista / Atleta
              </label>
              <select
                value={newOrderForm.studentId}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, studentId: e.target.value })
                }
                className="w-full p-3.5 rounded-2xl border border-slate-300 bg-slate-50 text-sm font-bold text-[#0f172a]"
              >
                <option value="">Toca para elegir...</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-[#0f172a] block">
                2. Toca el Producto
              </label>
              {mobileCampusProducts.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-500 bg-slate-50 rounded-2xl">
                  No hay productos en {storeCampusFilter}.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {mobileCampusProducts.map((p) => {
                    const isSelected = newOrderForm.productId === p.id;
                    const outOfStock = p.stock <= 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={outOfStock}
                        onClick={() =>
                          setNewOrderForm({ ...newOrderForm, productId: p.id })
                        }
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                          outOfStock
                            ? 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                            : isSelected
                            ? 'bg-[#0f172a] text-white border-[#0f172a] shadow-md ring-2 ring-[#fbbf24]'
                            : 'bg-slate-50 border-slate-200 hover:border-[#fbbf24]'
                        }`}
                      >
                        <div
                          className={`font-black text-xs leading-snug ${
                            isSelected ? 'text-[#fbbf24]' : 'text-[#0f172a]'
                          }`}
                        >
                          {p.name}
                        </div>
                        <div
                          className={`text-sm font-black mt-1 ${
                            isSelected ? 'text-white' : 'text-slate-800'
                          }`}
                        >
                          ${p.priceUsd.toFixed(2)}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          Bs. {(p.priceUsd * usdRate).toFixed(2)} • Disp: {p.stock}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cantidad + Estado de pago */}
            <div className="grid grid-cols-2 gap-3 items-center">
              <div className="space-y-1">
                <span className="text-xs font-black text-[#0f172a] block">
                  3. Cantidad
                </span>
                <div className="flex items-center justify-between bg-slate-100 rounded-2xl p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNewOrderForm({
                        ...newOrderForm,
                        qty: Math.max(1, (parseInt(newOrderForm.qty, 10) || 1) - 1)
                      })
                    }
                    className="w-10 h-10 rounded-xl bg-white shadow font-black text-lg cursor-pointer"
                  >
                    −
                  </button>
                  <span className="font-black text-base text-[#0f172a]">
                    {newOrderForm.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewOrderForm({
                        ...newOrderForm,
                        qty: (parseInt(newOrderForm.qty, 10) || 1) + 1
                      })
                    }
                    className="w-10 h-10 rounded-xl bg-[#0f172a] text-[#fbbf24] shadow font-black text-lg cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-black text-[#0f172a] block">
                  4. Estado
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setNewOrderForm({ ...newOrderForm, paid: true })
                    }
                    className={`py-2.5 rounded-xl text-xs font-extrabold cursor-pointer border ${
                      newOrderForm.paid
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Pagado
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setNewOrderForm({ ...newOrderForm, paid: false })
                    }
                    className={`py-2.5 rounded-xl text-xs font-extrabold cursor-pointer border ${
                      !newOrderForm.paid
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Pendiente
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-2xl bg-[#fbbf24] hover:bg-amber-300 text-[#0f172a] font-black text-sm shadow-lg cursor-pointer"
            >
              REGISTRAR VENTA
              {previewTotalUsd > 0
                ? ` • $${previewTotalUsd.toFixed(2)} (Bs. ${(previewTotalUsd * usdRate).toFixed(2)})`
                : ''}
            </button>
          </form>

          {/* Ventas de hoy */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-sm text-[#0f172a]">
                Ventas de Hoy ({storeCampusFilter.replace('Sede ', '')})
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                {todayOrders.length}
              </span>
            </div>

            {todayOrders.length === 0 ? (
              <div className="text-center py-5 text-xs text-slate-500">
                Aún no hay ventas hoy en esta sede.
              </div>
            ) : (
              <div className="space-y-2">
                {todayOrders.map((o) => {
                  const st = students.find((s) => s.id === o.studentId);
                  return (
                    <div
                      key={o.id}
                      className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-[#0f172a] truncate">
                          {st?.name || 'Tenista'}
                        </div>
                        <div className="text-[11px] text-slate-600 truncate">
                          {o.qty}x {o.productName} • $
                          {(parseFloat(o.totalUsd) || 0).toFixed(2)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleStoreOrderPaid(o.id)}
                        className={`px-3 py-2 rounded-xl text-[11px] font-extrabold shrink-0 cursor-pointer ${
                          o.paid
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {o.paid ? 'Pagado' : 'Pendiente'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>

        {/* Botón flotante y panel de Cuentas Abiertas (Tienda Móvil) */}
        <button
          type="button"
          onClick={() => setShowOpenTabsDrawer(true)}
          className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 px-4 py-3.5 rounded-full bg-[#0f172a] text-[#fbbf24] border-2 border-[#fbbf24] shadow-2xl font-black text-xs cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          <span>Cuentas abiertas</span>
          <span className="px-2 py-0.5 rounded-full bg-[#fbbf24] text-[#0f172a] text-[10px] font-black">
            {openTabsByStudent.length}
          </span>
        </button>

        {showOpenTabsDrawer && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 max-h-[82vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-black text-base text-[#0f172a]">
                    Cuentas Abiertas (Tipo Restaurante)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Si el alumno paga al salir, toca Cobrar. Si no, ya queda en su deuda.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOpenTabsDrawer(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {openTabsByStudent.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No hay cuentas abiertas pendientes en este momento.
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {openTabsByStudent.map((tab) => (
                    <div
                      key={tab.studentId}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-black text-sm text-[#0f172a]">
                            {tab.studentName}
                          </div>
                          <div className="text-[11px] font-bold text-slate-600">
                            Total: ${tab.totalUsd.toFixed(2)} • Bs.{' '}
                            {(tab.totalUsd * usdRate).toFixed(2)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCloseStudentOpenTab(tab.studentId)}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] cursor-pointer shrink-0"
                        >
                          Cobrar / Pagado
                        </button>
                      </div>
                      <div className="space-y-1 pt-1 border-t border-slate-200">
                        {tab.orders.map((o) => (
                          <div
                            key={o.id}
                            className="flex items-center justify-between text-[11px] text-slate-600"
                          >
                            <span>
                              • {o.qty}x {o.productName}
                            </span>
                            <span className="font-semibold">
                              ${(parseFloat(o.totalUsd) || 0).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // Interfaz Principal
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-10">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-[#0f172a] text-[#fbbf24]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <header className="bg-[#0f172a] text-white border-b border-[#fbbf24]/30 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fbbf24] text-[#0f172a] font-black flex items-center justify-center text-sm">
              GMC
            </div>
            <div>
              <h1 className="font-black text-sm sm:text-base leading-tight">
                Academia de Tenis GMC
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-300">
                <span>
                  {currentSession.name} •{' '}
                  <strong className="text-[#fbbf24]">{currentSession.role}</strong>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    cloudStatus === 'cloud'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {cloudStatus === 'cloud'
                    ? 'Nube activa'
                    : cloudStatus === 'error'
                    ? 'Reconectando nube'
                    : 'Sin sync nube'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {installPromptEvent && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Instalar App</span>
              </button>
            )}
            {(isCoordinator ||
              ['Administradora', 'Dueño', 'Director', 'Entrenador'].includes(
                currentSession.role
              )) && (
              <button
                type="button"
                onClick={() => {
                  setNewTaskAssignee(
                    isCoordinator ? 'Judith Cañizalez' : 'Margaret Blanco'
                  );
                  setShowTasksModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fbbf24] text-[#0f172a] hover:bg-amber-300 text-xs font-extrabold cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Tareas</span>
                {tasksForJudith.filter((t) => !t.done).length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#0f172a] text-[#fbbf24] text-[10px] font-black">
                    {tasksForJudith.filter((t) => !t.done).length}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAccountForm({ username: currentSession.username, pin: currentSession.pin });
                setShowAccountModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#fbbf24]" />
              <span className="hidden sm:inline">Mi cuenta</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-4 space-y-4">
        {/* Notificaciones de nuevos interesados para Judith */}
        {currentSession.role === 'Administradora' &&
          leadNotifications.filter((n) => !n.read).length > 0 && (
            <div className="space-y-2">
              {leadNotifications
                .filter((n) => !n.read)
                .map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                      <div>
                        <div className="font-bold text-[#0f172a]">{n.message}</div>
                        <div className="text-[10px] text-slate-500">{n.createdAt}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('leads');
                          handleDismissLeadNotification(n.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold cursor-pointer"
                      >
                        Ver en Interesados
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissLeadNotification(n.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 font-bold cursor-pointer"
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

        {/* KPIs */}
        <div
          className={`grid grid-cols-1 gap-3 ${
            isCoordinator || isDirector ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          }`}
        >
          <div className="bg-white rounded-2xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500 font-semibold">Tenistas / Atletas</div>
            <div className="text-2xl font-black text-[#0f172a] mt-1">{students.length}</div>
          </div>
          {!isCoordinator && !isDirector && (
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <div className="text-xs text-slate-500 font-semibold">
                Mensualidades Proyectadas (€)
              </div>
              <div className="text-2xl font-black text-[#0f172a] mt-1">
                €{totalEurProjected.toFixed(0)}
              </div>
            </div>
          )}
          <div className="bg-white rounded-2xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500 font-semibold">Bloques de Horario</div>
            <div className="text-2xl font-black text-[#0f172a] mt-1">{schedules.length}</div>
          </div>
        </div>

        {/* Balance Financiero Global (Dueño y Administradora) */}
        {isOwnerOrAdmin && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#0f172a] text-white rounded-2xl p-4 border border-[#fbbf24]/30">
              <div className="text-[11px] text-[#fbbf24] font-bold">Ingresos Cobrados</div>
              <div className="text-lg font-black mt-1">
                €{totalEurPaid.toFixed(0)} + ${totalStorePaidUsd.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-300">
                Bs. {(totalEurPaid * eurRate + totalStorePaidUsd * usdRate).toFixed(2)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <div className="text-[11px] text-rose-700 font-bold">Gastos Totales</div>
              <div className="text-lg font-black text-rose-700 mt-1">
                ${totalExpensesUsd.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500">
                Bs. {(totalExpensesUsd * usdRate).toFixed(2)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200">
              <div className="text-[11px] text-emerald-700 font-bold">Balance Neto (Bs.)</div>
              <div
                className={`text-lg font-black mt-1 ${
                  netBalanceBs >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                Bs. {netBalanceBs.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500">
                Ref. USD: ${(usdRate > 0 ? netBalanceBs / usdRate : 0).toFixed(2)}
              </div>
            </div>
          </div>
        )}

        {/* Navegación por pestañas */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('students')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'students'
                ? 'bg-[#0f172a] text-[#fbbf24]'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Tenistas y Atletas
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedules')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'schedules'
                ? 'bg-[#0f172a] text-[#fbbf24]'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Horarios y Grupos
          </button>
          {!isCoordinator && !isDirector && (
            <button
              type="button"
              onClick={() => setActiveTab('rates')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'rates'
                  ? 'bg-[#0f172a] text-[#fbbf24]'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Tarifario y Tasas
            </button>
          )}
          {!isDirector && (
            <button
              type="button"
              onClick={() => setActiveTab('store')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'store'
                  ? 'bg-[#0f172a] text-[#fbbf24]'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Tienda / Inventario
            </button>
          )}
          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('profits')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'profits'
                  ? 'bg-[#0f172a] text-[#fbbf24]'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Ganancias
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('leads')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'leads'
                ? 'bg-[#0f172a] text-[#fbbf24]'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Interesados
          </button>
          {!isCoordinator && !isDirector && (
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'staff'
                  ? 'bg-[#0f172a] text-[#fbbf24]'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Asistencia Staff
            </button>
          )}
          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#0f172a] text-[#fbbf24]'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Auditoría
            </button>
          )}
        </div>

        {/* ==========================================
            PESTAÑA: TENISTAS Y ATLETAS
        ========================================== */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, plan o nivel..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-10 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <select
                  value={campusFilter}
                  onChange={(e) => setCampusFilter(e.target.value)}
                  className="px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                >
                  <option value="Todas">Todas las sedes</option>
                  {CAMPUSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              {canManageStudents && !isCoordinator && !isDirector && (
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold text-sm hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Nuevo Tenista / Atleta
                </button>
              )}
            </div>
{/* Resumen y Filtros por Sede (Parque El Retiro / La Casona) */}
        <div className="space-y-3 my-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-base text-[#0f172a]">
              Resumen y Filtros por Sede
            </h3>
            {campusSummaryFilter.campus && (
              <button
                type="button"
                onClick={() => setCampusSummaryFilter({ campus: null, status: 'todos' })}
                className="text-xs font-bold text-slate-500 hover:text-[#0f172a] underline cursor-pointer"
              >
                Limpiar filtro
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'retiro', label: 'Sede Parque El Retiro', data: campusStatusSummary.retiro },
              { key: 'casona', label: 'Sede La Casona', data: campusStatusSummary.casona }
            ].map(({ key, label, data }) => {
              const isActiveCampus = campusSummaryFilter.campus === key;
              const isSelected = (status) =>
                isActiveCampus && campusSummaryFilter.status === status;

              return (
                <div
                  key={key}
                  className={`bg-white rounded-3xl p-5 border-2 transition space-y-3 ${
                    isActiveCampus
                      ? 'border-[#0f172a] shadow-md'
                      : 'border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-black text-base text-[#0f172a]">{label}</h4>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {data.total} Alumnos
                    </span>
                  </div>

                  {/* Fila 1: Todos / Solventes / En mora */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCampusSummaryFilter({ campus: key, status: 'todos' })
                      }
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected('todos')
                          ? 'bg-[#0f172a] text-white border-[#0f172a]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-[11px] font-bold opacity-80">Todos</div>
                      <div className="text-lg font-black">{data.total}</div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCampusSummaryFilter({ campus: key, status: 'solventes' })
                      }
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected('solventes')
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <div className="text-[11px] font-bold opacity-90">Solventes ✅</div>
                      <div className="text-lg font-black">{data.solventes.length}</div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCampusSummaryFilter({ campus: key, status: 'enMora' })
                      }
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        isSelected('enMora')
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <div className="text-[11px] font-bold opacity-90">En mora ⚠️</div>
                      <div className="text-lg font-black">{data.enMora.length}</div>
                      {data.totalMoraBs > 0 && (
                        <div className="text-[9px] font-bold leading-tight mt-0.5 truncate">
                          Bs. {data.totalMoraBs.toFixed(0)}
                        </div>
                      )}
                    </button>
                  </div>

                  {/* Fila 2: Solo Mensualidad / Solo Tienda */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCampusSummaryFilter({ campus: key, status: 'soloMensualidad' })
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                        isSelected('soloMensualidad')
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                      }`}
                    >
                      <span>Solo Mensualidad</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                        {data.soloMensualidad.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCampusSummaryFilter({ campus: key, status: 'soloTienda' })
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                        isSelected('soloTienda')
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50'
                      }`}
                    >
                      <span>Solo Tienda</span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-black">
                        {data.soloTienda.length}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Resultados del filtro seleccionado (ordenados de mayor deuda a menor deuda) */}
          {campusSummaryFilter.campus && (
            <div className="bg-slate-50 rounded-3xl p-4 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-black text-[#0f172a]">
                  Mostrando:{' '}
                  <span className="text-slate-600">
                    {campusSummaryFilter.campus === 'retiro'
                      ? 'Sede Parque El Retiro'
                      : 'Sede La Casona'}{' '}
                    &gt;{' '}
                    {campusSummaryFilter.status === 'todos'
                      ? 'Todos'
                      : campusSummaryFilter.status === 'solventes'
                      ? 'Solventes'
                      : campusSummaryFilter.status === 'enMora'
                      ? 'En mora'
                      : campusSummaryFilter.status === 'soloMensualidad'
                      ? 'Solo Mensualidad'
                      : 'Solo Tienda'}{' '}
                    (
                    {
                      campusStatusSummary[campusSummaryFilter.campus][
                        campusSummaryFilter.status
                      ].length
                    }{' '}
                    resultados)
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Orden: Mayor deuda
                </span>
              </div>

              {campusStatusSummary[campusSummaryFilter.campus][
                campusSummaryFilter.status
              ].length === 0 ? (
                <div className="text-center text-xs text-slate-5500 py-4 bg-white rounded-2xl border border-slate-200">
                  No hay tenistas en esta categoría.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {campusStatusSummary[campusSummaryFilter.campus][
                    campusSummaryFilter.status
                  ].map((st) => (
                    <div
                      key={st.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-black text-sm text-[#0f172a] leading-tight">
                            {st.name}
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                            {st.campus || 'Parque El Retiro'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {st.pendingBs <= 0 ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                              Solvente ✅
                            </span>
                          ) : (
                            <>
                              {st.pendingTuitionEur > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black">
                                  Debe Mensualidad (€{st.pendingTuitionEur.toFixed(0)})
                                </span>
                              )}
                              {st.pendingStoreUsd > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                                  Debe Tienda (${st.pendingStoreUsd.toFixed(0)})
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        <div className="text-xs font-black">
                          {st.pendingBs > 0 ? (
                            <span className="text-rose-700">
                              En mora ⚠️ • Total: Bs. {st.pendingBs.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-emerald-700">Al día • Bs. 0.00</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {st.planType || 'Grupo de 4'} • {st.daysPerWeek || 2} días/sem
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                          
                             
                        
                        <button
                          type="button"
                          onClick={() => setSelectedStudentDetail(st)}
                          className="py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0f172a] font-extrabold text-[11px] cursor-pointer"
                        >
                          Ver Ficha
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
            {!campusSummaryFilter.campus && (
          <>
            {/* Filtro rápido por estado de pago */}
            <div className="flex flex-wrap items-center gap-2">
              {!isCoordinator && !isDirector &&
                ['Todos', 'Pendientes', 'Pagados'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPaymentStatusFilter(status)}
                    className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                      paymentStatusFilter === status
                        ? 'bg-[#0f172a] text-[#fbbf24] shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              <span className="ml-auto text-sm text-slate-500 font-semibold">
                {filteredStudents.length}{' '}
                {filteredStudents.length === 1 ? 'resultado' : 'resultados'}
              </span>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                No se encontraron tenistas o atletas.
              </div>
            ) : isDirector ? (
              /* Vista exclusiva para Director: nombre, contacto, WhatsApp, plan y horarios */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredStudents.map((s) => {
                  const studentSlots = schedules.filter((sc) =>
                    sc.studentIds?.includes(s.id)
                  );
                  const digits = (s.phone || '').replace(/\D/g, '');
                  const waUrl = digits
                    ? `https://wa.me/${digits}`
                    : 'https://wa.me/';
                  return (
                    <div
                      key={s.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-[#fbbf24] transition space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="font-black text-base text-[#0f172a]">
                          {s.name}
                        </div>
                        <div className="text-xs font-semibold text-slate-600">
                          {s.phone || 'Sin número registrado'}
                        </div>
                        <div>
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] text-[11px] font-bold">
                            {s.planType || 'Grupo de 4'} • {s.daysPerWeek || 2} d/sem
                            {s.secondaryPlan
                              ? ` + ${s.secondaryPlan.type} (${s.secondaryPlan.planType})`
                              : ''}
                          </span>
                        </div>
                        <div className="space-y-1 pt-1">
                          <div className="text-[11px] font-bold text-slate-500">
                            Días y horas de asistencia:
                          </div>
                          {studentSlots.length === 0 ? (
                            <div className="text-[11px] text-slate-400">
                              Sin horario asignado
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {studentSlots.map((sl) => (
                                <span
                                  key={sl.id}
                                  className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700"
                                >
                                  {sl.day} {sl.hour} ({sl.campus})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs text-center transition"
                      >
                        WhatsApp directo
                      </a>
                    </div>
                  );
                })}
              </div>
            ) : isCoordinator ? (
              /* Vista compacta y moderna exclusiva para Coordinadora (Margaret) */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredStudents.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedStudentDetail(s);
                      setStudentDetailTab('ficha');
                    }}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-[#fbbf24] hover:shadow-sm transition cursor-pointer flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm text-[#0f172a] leading-snug">
                          {s.name}
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                          {s.type}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {s.level} • {s.campus}
                      </div>
                      {s.phone && (
                        <div className="text-xs font-medium text-slate-700 pt-0.5">
                          {s.phone}
                        </div>
                      )}
                      {s.dependencyType === 'Dependiente' && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1 font-medium">
                          Tutor: {s.tutorName || 'Sin nombre'}
                          {s.tutorPhone ? ` • ${s.tutorPhone}` : ''}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedStudentDetail(s);
                        setStudentDetailTab('ficha');
                      }}
                      className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-[#0f172a] hover:text-[#fbbf24] text-[#0f172a] font-bold text-xs transition cursor-pointer"
                    >
                      Ver contacto / Horario
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              /* Vista amplia y legible aprobada para Judith (Administradora) y Dueño */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredStudents.map((s) => {
                  const storeDebt = getStudentStoreDebt(s.id);
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        setSelectedStudentDetail(s);
                        setStudentDetailTab('ficha');
                      }}
                      className="p-5 rounded-2xl border border-slate-200 bg-slate-50 hover:border-[#fbbf24] hover:shadow-md transition cursor-pointer space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-black text-base sm:text-lg text-[#0f172a]">
                            {s.name}
                          </div>
                          <div className="text-sm text-slate-600 mt-0.5">
                            {s.type} • {s.level} • {s.campus}
                          </div>
                          {s.phone && (
                            <div className="text-xs sm:text-sm text-slate-500 mt-0.5">
                              {s.phone}
                            </div>
                          )}
                          {isCoordinator && s.dependencyType === 'Dependiente' && (
                            <div className="text-xs sm:text-sm text-amber-800 font-semibold mt-1">
                              Tutor: {s.tutorName || 'Sin nombre'}
                              {s.tutorPhone ? ` • ${s.tutorPhone}` : ''}
                            </div>
                          )}
                        </div>
                        {!isCoordinator && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (canManageStudents) handleToggleTuition(s.id);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shrink-0 ${
                              canManageStudents ? 'cursor-pointer' : 'cursor-default'
                            } ${
                              s.tuitionPaid
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {s.tuitionPaid ? 'Pagada' : 'Pendiente'}
                          </button>
                        )}
                      </div>

                      {!isCoordinator && (
                        <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
                          <span className="px-3 py-1 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold">
                            {s.planType || 'Grupo de 4'} • {s.daysPerWeek || 2} d/sem
                            {s.secondaryPlan ? ' + 2do plan' : ''}
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-white border border-slate-300 font-bold text-slate-800">
                            €{getStudentTotalTuitionEur(s)} (Bs.{' '}
                            {(getStudentTotalTuitionEur(s) * eurRate).toFixed(2)})
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-sky-100 text-sky-900 font-bold">
                            Tienda: ${storeDebt.toFixed(2)} (Bs. {(storeDebt * usdRate).toFixed(2)})
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStudentDetail(s);
                            setStudentDetailTab('ficha');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 text-[#0f172a] font-extrabold text-xs sm:text-sm hover:bg-amber-200 cursor-pointer"
                        >
                          {isCoordinator ? 'Ver contacto / Horario' : 'Ver cuenta / Detalle'}
                        </button>

                        {!isCoordinator && canManageStudents && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingStudent(s);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold text-xs sm:text-sm hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                              Editar
                            </button>
                            {isOwnerOrAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteStudent(s.id);
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs sm:text-sm hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                                Eliminar
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </>
        )}
          </div>
        )}

        {/* ==========================================
            PESTAÑA: HORARIOS Y GRUPOS
        ========================================== */}
        {activeTab === 'schedules' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-sm text-[#0f172a]">Horarios y Grupos</h2>
              <div className="flex flex-wrap gap-2">
                {CAMPUSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setScheduleCampusFilter(c)}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                      scheduleCampusFilter === c
                        ? 'bg-[#0f172a] text-[#fbbf24]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Leyenda y selector de tipo de asignación */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-600 mr-1">
                  {canManageSchedules ? 'Selecciona el motivo para asignar:' : 'Leyenda:'}
                </span>
                {SLOT_ATTENDANCE_TYPES.map((t) => {
                  const isActive = scheduleAssignType === t.id;
                  if (!canManageSchedules) {
                    return (
                      <span
                        key={t.id}
                        className={`px-2.5 py-1 rounded-xl font-bold ${t.badgeClass}`}
                      >
                        {t.label}
                      </span>
                    );
                  }
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setScheduleAssignType(t.id)}
                      className={`px-3 py-1.5 rounded-xl font-extrabold transition cursor-pointer ${
                        t.badgeClass
                      } ${
                        isActive
                          ? 'ring-2 ring-[#0f172a] ring-offset-1 shadow-sm scale-[1.02]'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#0f172a] text-[#fbbf24]">
                    <th className="p-2 text-left border border-slate-700 w-24">Hora</th>
                    {DAYS.map((day) => (
                      <th key={day} className="p-2 text-center border border-slate-700">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map((hour) => (
                    <tr key={hour} className="border-b border-slate-200">
                      <td className="p-2 font-bold text-[#0f172a] bg-slate-50 border border-slate-200 whitespace-nowrap">
                        {hour}
                      </td>
                      {DAYS.map((day) => {
                        const slot = schedules.find(
                          (sc) =>
                            sc.campus === scheduleCampusFilter &&
                            sc.day === day &&
                            sc.hour === hour
                        );
                        const slotStudentIds = slot?.studentIds || [];
                        return (
                          <td
                            key={day}
                            className="p-1.5 border border-slate-200 align-top min-w-[115px] bg-white"
                          >{(slotStudentIds.length > 0 || canManageSchedules) && (
                    <div className="mb-1 flex items-center justify-between gap-1">
                      {slot?.groupName ? (
                        <span
                          onClick={(e) => {
                            if (!canManageSchedules) return;
                            e.stopPropagation();
                            const nextName = window.prompt('Nombre del grupo para este horario:', slot.groupName);
                            if (nextName !== null && typeof handleUpdateSlotGroupName === 'function') {
                              handleUpdateSlotGroupName(scheduleCampusFilter, day, hour, nextName.trim());
                            }
                          }}
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded bg-[#0f172a] text-[#fbbf24] truncate ${
                            canManageSchedules ? 'cursor-pointer hover:bg-slate-800' : ''
                          }`}
                          title={canManageSchedules ? 'Clic para editar grupo' : slot.groupName}
                        >
                          {slot.groupName}
                        </span>
                      ) : canManageSchedules ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextName = window.prompt('Nombre del grupo para este horario (ej. Grupo de 4 - Adultos):', '');
                            if (nextName !== null && typeof handleUpdateSlotGroupName === 'function') {
                              handleUpdateSlotGroupName(scheduleCampusFilter, day, hour, nextName.trim());
                            }
                          }}
                          className="text-[9px] font-bold text-slate-400 hover:text-[#0f172a] underline cursor-pointer"
                        >
                          + Grupo
                        </button>
                      ) : null}
                    </div>
                  )}
                            <div className="space-y-1">
                              {slotStudentIds.map((sid) => {
                                const st = students.find((s) => s.id === sid);
                                if (!st) return null;
                                const typeId = slot?.studentMeta?.[sid] || 'regular';
                                const style = getSlotAttendanceStyle(typeId);
                                return (
                                  <div
                                    key={sid}
                                    className={`px-2 py-1 rounded-lg font-bold flex items-center justify-between gap-1 ${style.badgeClass}`}
                                    title={style.label}
                                  >
                                    <span className="truncate">{st.name}</span>
                                    {canManageSchedules && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveStudentFromSlot(
                                            scheduleCampusFilter,
                                            day,
                                            hour,
                                            sid
                                          )
                                        }
                                        className="hover:text-rose-700 cursor-pointer shrink-0 font-black"
                                        aria-label={`Quitar a ${st.name}`}
                                      >
                                        ×
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                              {canManageSchedules && (
                                <select
                                  value=""
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleAssignStudentToSlot(
                                        scheduleCampusFilter,
                                        day,
                                        hour,
                                        e.target.value,
                                        scheduleAssignType
                                      );
                                    }
                                  }}
                                  className="w-full p-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] font-semibold text-slate-600 cursor-pointer"
                                >
                                  <option value="">+ Asignar</option>
                                  {students
                                    .filter((s) => !slotStudentIds.includes(s.id))
                                    .map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name}
                                      </option>
                                    ))}
                                </select>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA: TARIFARIO Y TASAS
        ========================================== */}
        {activeTab === 'rates' && !isDirector && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-sm text-[#0f172a]">
                Tarifario Oficial (€) y Tasas de Cambio
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                  <span className="font-bold text-slate-600">Tasa €:</span>
                  {canEditRates ? (
                    <input
                      type="number"
                      step="0.01"
                      value={eurRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setEurRate(val);
                        syncToCloud({ eurRate: val });
                      }}
                      className="w-20 p-1 rounded-lg border border-slate-300 bg-white font-black text-[#0f172a]"
                    />
                  ) : (
                    <strong className="text-[#0f172a]">Bs. {eurRate}</strong>
                  )}
                </div>
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                  <span className="font-bold text-slate-600">Tasa $:</span>
                  {canEditRates ? (
                    <input
                      type="number"
                      step="0.01"
                      value={usdRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setUsdRate(val);
                        syncToCloud({ usdRate: val });
                      }}
                      className="w-20 p-1 rounded-lg border border-slate-300 bg-white font-black text-[#0f172a]"
                    />
                  ) : (
                    <strong className="text-[#0f172a]">Bs. {usdRate}</strong>
                  )}
                </div>
                {canEditRates && (
                  <button
                    type="button"
                    onClick={() => setShowNewPlanForm((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nuevo Programa
                  </button>
                )}
              </div>
            </div>

            {canEditRates && showNewPlanForm && (
              <form
                onSubmit={handleCreatePlan}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
              >
                <div className="font-bold text-[#0f172a]">Agregar nuevo programa de entrenamiento</div>
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                  <input
                    type="text"
                    placeholder="Nombre / Grupo (ej: Grupo de 3)"
                    value={newPlanForm.name}
                    onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                    className="sm:col-span-2 p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  />
                  {[1, 2, 3, 4, 5].map((d) => (
                    <div key={d} className="flex flex-col gap-0.5">
                      <label className="text-[10px] font-bold text-slate-500">{d} {d === 1 ? 'día' : 'días'} (€)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={newPlanForm[d]}
                        onChange={(e) => setNewPlanForm({ ...newPlanForm, [d]: e.target.value })}
                        className="p-2 rounded-xl border border-slate-300 bg-white font-bold"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPlanForm(false)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                  >
                    Guardar Programa
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0f172a] text-[#fbbf24]">
                    <th className="p-2 text-left border border-slate-700">Plan / Grupo</th>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <th key={d} className="p-2 text-center border border-slate-700">
                        {d} {d === 1 ? 'día' : 'días'}
                      </th>
                    ))}
                    {canEditRates && (
                      <th className="p-2 text-center border border-slate-700 w-28">Acciones</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(planRates).map(([planName, table]) => {
                    const isEditing = editingPlanName === planName;
                    return (
                      <tr key={planName} className="border-b border-slate-200">
                        <td className="p-2 font-bold text-[#0f172a] bg-slate-50 border border-slate-200">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editingPlanDraft.name}
                              onChange={(e) =>
                                setEditingPlanDraft({ ...editingPlanDraft, name: e.target.value })
                              }
                              className="w-full p-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#0f172a]"
                            />
                          ) : (
                            planName
                          )}
                        </td>
                        {[1, 2, 3, 4, 5].map((d) => (
                          <td key={d} className="p-2 text-center border border-slate-200">
                            {isEditing ? (
                              <input
                                type="number"
                                step="0.01"
                                value={editingPlanDraft[d]}
                                onChange={(e) =>
                                  setEditingPlanDraft({
                                    ...editingPlanDraft,
                                    [d]: e.target.value
                                  })
                                }
                                className="w-16 p-1 rounded-lg border border-slate-300 bg-white font-black text-center text-[#0f172a]"
                              />
                            ) : (
                              <>
                                <div className="font-black text-[#0f172a]">€{table[d]}</div>
                                <div className="text-[10px] text-slate-500">
                                  Bs. {(table[d] * eurRate).toFixed(2)}
                                </div>
                              </>
                            )}
                          </td>
                        ))}
                        {canEditRates && (
                          <td className="p-2 text-center border border-slate-200">
                            {isEditing ? (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={handleSaveEditPlan}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPlanName(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditPlan(planName)}
                                  className="p-1.5 rounded-lg bg-amber-100 text-[#0f172a] hover:bg-amber-200 cursor-pointer"
                                  title="Editar programa"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePlan(planName)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                                  title="Eliminar programa"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA: TIENDA / INVENTARIO
        ========================================== */}
        {activeTab === 'store' && !isDirector && (() => {
          const campusProducts = products.filter(
            (p) => (p.campus || 'Sede Parque El Retiro') === storeCampusFilter
          );
          const totalUnits = campusProducts.reduce((acc, p) => acc + (p.stock || 0), 0);
          const lowStockCount = campusProducts.filter((p) => (p.stock || 0) <= 5).length;
          const todayStr = new Date().toLocaleDateString('es-VE');
          const filteredOrders = storeOrders.filter((o) => {
            const matchToday = storeOrdersView === 'all' || o.date === todayStr;
            const matchCampus =
              !storeOrdersOnlyCampus ||
              (o.campus || 'Sede Parque El Retiro') === storeCampusFilter;
            return matchToday && matchCampus;
          });
          const ordersTotalUsd = filteredOrders.reduce(
            (acc, o) => acc + (parseFloat(o.totalUsd) || 0),
            0
          );
          const ordersPaidUsd = filteredOrders
            .filter((o) => o.paid)
            .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0);
          const ordersPendingUsd = ordersTotalUsd - ordersPaidUsd;

          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-5">
              {/* Selector grande de sede */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CAMPUSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setStoreCampusFilter(c)}
                    className={`py-3 px-4 rounded-2xl text-sm font-black transition cursor-pointer border ${
                      storeCampusFilter === c
                        ? 'bg-[#0f172a] text-[#fbbf24] border-[#0f172a] shadow'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {/* Resumen del inventario de la sede */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-semibold">Artículos en {storeCampusFilter}</div>
                  <div className="text-xl font-black text-[#0f172a]">{campusProducts.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-semibold">Unidades totales</div>
                  <div className="text-xl font-black text-[#0f172a]">{totalUnits}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-amber-800 font-semibold">Stock bajo (≤ 5)</div>
                  <div className="text-xl font-black text-amber-800">{lowStockCount}</div>
                </div>
              </div>

              {/* Formulario de agregar producto (Administradora / Judith) */}
              {canManageInventory && (
                <form
                  onSubmit={handleAddProduct}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
                >
                  <input
                    type="text"
                    placeholder={`Nuevo producto (${storeCampusFilter})`}
                    value={newProductForm.name}
                    onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300 bg-white"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Precio ($)"
                    value={newProductForm.priceUsd}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, priceUsd: e.target.value })
                    }
                    className="p-2.5 rounded-xl border border-slate-300 bg-white"
                  />
                  <input
                    type="number"
                    placeholder="Stock inicial"
                    value={newProductForm.stock}
                    onChange={(e) => setNewProductForm({ ...newProductForm, stock: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                  >
                    + Agregar producto
                  </button>
                </form>
              )}

              {/* Tarjetas de inventario */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {campusProducts.length === 0 ? (
                  <div className="col-span-full text-center py-6 text-slate-500">
                    No hay productos registrados en {storeCampusFilter}.
                  </div>
                ) : (
                  campusProducts.map((p) => {
                    const statusLabel =
                      p.stock <= 0 ? 'Agotado' : p.stock <= 5 ? 'Stock bajo' : 'Disponible';
                    const statusClass =
                      p.stock <= 0
                        ? 'bg-rose-100 text-rose-800'
                        : p.stock <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800';
                    return (
                      <div
                        key={p.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-black text-sm text-[#0f172a]">{p.name}</div>
                            <div className="text-[11px] font-bold text-slate-600">
                              ${p.priceUsd.toFixed(2)} • Bs. {(p.priceUsd * usdRate).toFixed(2)}
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="text-xs font-bold text-slate-700">
                            Stock: <span className="text-base font-black text-[#0f172a]">{p.stock}</span>
                          </div>
                          {canManageInventory && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, -1)}
                                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-black text-base cursor-pointer"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(p.id, 1)}
                                className="w-8 h-8 rounded-lg bg-[#0f172a] text-[#fbbf24] hover:bg-slate-800 font-black text-base cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Registrar venta / consumo (Coordinadora / Margaret) */}
              {canRegisterStoreSale && (
                <form
                  onSubmit={handleCreateStoreOrder}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                >
                  <div className="font-black text-sm text-[#0f172a]">
                    Registrar Consumo / Venta ({storeCampusFilter})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <select
                      value={newOrderForm.studentId}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, studentId: e.target.value })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="">Selecciona tenista...</option>
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newOrderForm.productId}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, productId: e.target.value })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="">Selecciona producto...</option>
                      {campusProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (${p.priceUsd.toFixed(2)} - Disp: {p.stock})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={newOrderForm.qty}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, qty: parseInt(e.target.value, 10) || 1 })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                      placeholder="Cantidad"
                    />
                    <select
                      value={newOrderForm.paid ? 'paid' : 'pending'}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, paid: e.target.value === 'paid' })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white font-bold"
                    >
                      <option value="pending">Pendiente</option>
                      <option value="paid">Pagado</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                    >
                      Registrar Venta
                    </button>
                  </div>
                </form>
              )}

              {/* Historial de ventas / consumos */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-sm text-[#0f172a]">
                    Historial de Ventas / Consumos
                  </h3>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setStoreOrdersView('all')}
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                        storeOrdersView === 'all'
                          ? 'bg-[#0f172a] text-[#fbbf24]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Todas
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoreOrdersView('today')}
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                        storeOrdersView === 'today'
                          ? 'bg-[#0f172a] text-[#fbbf24]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Solo hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoreOrdersOnlyCampus((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                        storeOrdersOnlyCampus
                          ? 'bg-[#0f172a] text-[#fbbf24]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Solo esta sede
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-semibold">Total del listado</div>
                    <div className="font-black text-[#0f172a]">
                      ${ordersTotalUsd.toFixed(2)} (Bs. {(ordersTotalUsd * usdRate).toFixed(2)})
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700 font-semibold">Cobrado</div>
                    <div className="font-black text-emerald-800">
                      ${ordersPaidUsd.toFixed(2)} (Bs. {(ordersPaidUsd * usdRate).toFixed(2)})
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <div className="text-rose-700 font-semibold">Pendiente por cobrar</div>
                    <div className="font-black text-rose-800">
                      ${ordersPendingUsd.toFixed(2)} (Bs. {(ordersPendingUsd * usdRate).toFixed(2)})
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {filteredOrders.length === 0 ? (
                    <div className="text-center py-6 text-slate-500">
                      No hay ventas registradas para este filtro.
                    </div>
                  ) : (
                    filteredOrders.map((o) => {
                      const st = students.find((s) => s.id === o.studentId);
                      return (
                        <div
                          key={o.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[#0f172a]">
                              {st?.name || 'Tenista'} — {o.qty}x {o.productName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {o.campus || 'Sede Parque El Retiro'} • {o.date}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <div className="font-black text-[#0f172a]">
                                ${(parseFloat(o.totalUsd) || 0).toFixed(2)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Bs. {((parseFloat(o.totalUsd) || 0) * usdRate).toFixed(2)}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canToggleStorePaid}
                              onClick={() => handleToggleStoreOrderPaid(o.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                canToggleStorePaid ? 'cursor-pointer' : 'cursor-default'
                              } ${
                                o.paid
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {o.paid ? 'Pagado' : 'Pendiente'}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ==========================================
            PESTAÑA: GASTOS
        ========================================== */}
        {activeTab === 'expenses' && isOwnerOrAdmin && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <h2 className="font-extrabold text-sm text-[#0f172a]">Gastos Operativos</h2>
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                placeholder="Descripción del gasto"
                value={newExpenseForm.description}
                onChange={(e) => setNewExpenseForm({ ...newExpenseForm, description: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newExpenseForm.category}
                onChange={(e) => setNewExpenseForm({ ...newExpenseForm, category: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white"
              >
                <option value="Canchas">Canchas</option>
                <option value="Nómina">Nómina</option>
                <option value="Material Deportivo">Material Deportivo</option>
                <option value="Servicios">Servicios</option>
                <option value="Otros">Otros</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Monto ($)"
                value={newExpenseForm.amountUsd}
                onChange={(e) => setNewExpenseForm({ ...newExpenseForm, amountUsd: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Registrar gasto
              </button>
            </form>
            <div className="space-y-2 text-xs">
              {expenses.map((ex) => (
                <div
                  key={ex.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-[#0f172a]">{ex.description}</div>
                    <div className="text-[11px] text-slate-500">
                      {ex.category} • {ex.date}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-rose-700">${(parseFloat(ex.amountUsd) || 0).toFixed(2)}</div>
                    <div className="text-[10px] text-slate-500">
                      Bs. {((parseFloat(ex.amountUsd) || 0) * usdRate).toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA: GANANCIAS / CIERRE DEL MES
        ========================================== */}
        {activeTab === 'profits' && isOwnerOrAdmin && (() => {
          const tuitionPaidBs = totalEurPaid * eurRate;
          const storePaidBs = totalStorePaidUsd * usdRate;
          const totalIncomeBs = tuitionPaidBs + storePaidBs;
          const totalExpensesBs = totalExpensesUsd * usdRate;
          const netProfitBs = totalIncomeBs - totalExpensesBs;
          const netProfitUsd = usdRate > 0 ? netProfitBs / usdRate : 0;

          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-black text-base text-[#0f172a]">
                    Ganancias / Cierre del Mes
                  </h2>
                  <p className="text-xs text-slate-500">
                    Desglose detallado de ingresos cobrados, gastos operativos y ganancia neta.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label className="font-bold text-slate-600">Mes:</label>
                  <input
                    type="month"
                    value={selectedProfitMonth}
                    onChange={(e) => setSelectedProfitMonth(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-[#0f172a]"
                  />
                </div>
              </div>
{/* Resumen de Solventes y en Mora por Sede */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
          {[
            { key: 'retiro', label: 'Sede Parque El Retiro', data: campusStatusSummary.retiro },
            { key: 'casona', label: 'Sede La Casona', data: campusStatusSummary.casona }
          ].map(({ key, label, data }) => (
            <div
              key={key}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-black text-base text-[#0f172a]">{label}</h3>
                  <p className="text-xs text-slate-500">
                    Total alumnos: <strong>{data.total}</strong>
                  </p>
                </div>
                {data.totalMoraBs > 0 && (
                  <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-black">
                    Por cobrar: Bs. {data.totalMoraBs.toFixed(2)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setCampusSummaryFilter(
                      campusSummaryFilter.campus === key && campusSummaryFilter.status === 'solventes'
                        ? { campus: null, status: null }
                        : { campus: key, status: 'solventes' }
                    )
                  }
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    campusSummaryFilter.campus === key && campusSummaryFilter.status === 'solventes'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                    Solventes
                  </div>
                  <div className="text-2xl font-black mt-0.5">{data.solventes.length}</div>
                  <div className="text-[10px] underline mt-1">Ver listado</div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setCampusSummaryFilter(
                      campusSummaryFilter.campus === key && campusSummaryFilter.status === 'enMora'
                        ? { campus: null, status: null }
                        : { campus: key, status: 'enMora' }
                    )
                  }
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    campusSummaryFilter.campus === key && campusSummaryFilter.status === 'enMora'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                    En mora
                  </div>
                  <div className="text-2xl font-black mt-0.5">{data.enMora.length}</div>
                  <div className="text-[10px] underline mt-1">Ver listado</div>
                </button>
              </div>

              {/* Lista desplegable de alumnos del filtro seleccionado */}
              {campusSummaryFilter.campus === key && campusSummaryFilter.status && (
                <div className="pt-3 border-t border-slate-200 space-y-2 max-h-60 overflow-y-auto">
                  <div className="flex items-center justify-between text-xs font-black text-[#0f172a]">
                    <span>
                      {campusSummaryFilter.status === 'solventes'
                        ? 'Alumnos Solventes ✅'
                        : 'Alumnos en Mora ⚠️'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCampusSummaryFilter({ campus: null, status: null })}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Cerrar
                    </button>
                  </div>

                  {data[campusSummaryFilter.status].length === 0 ? (
                    <div className="text-xs text-slate-500 py-2 text-center">
                      No hay alumnos en esta categoría.
                    </div>
                  ) : (
                    data[campusSummaryFilter.status].map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#0f172a]">{st.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {st.planType || 'Grupo de 4'}
                          </div>
                        </div>
                        <div className="text-right">
                          {st.pendingBs > 0 ? (
                            <span className="font-black text-rose-700">
                              Bs. {st.pendingBs.toFixed(2)}
                            </span>
                          ) : (
                            <span className="font-black text-emerald-700">Al día</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="text-xs font-bold text-emerald-800">
                    1. Mensualidades Cobradas
                  </div>
                  <div className="text-2xl font-black text-emerald-900">
                    €{totalEurPaid.toFixed(2)}
                  </div>
                  <div className="text-xs font-semibold text-emerald-700">
                    Bs. {tuitionPaidBs.toFixed(2)}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-1">
                  <div className="text-xs font-bold text-sky-800">
                    2. Ventas de Tienda Cobradas
                  </div>
                  <div className="text-2xl font-black text-sky-900">
                    ${totalStorePaidUsd.toFixed(2)}
                  </div>
                  <div className="text-xs font-semibold text-sky-700">
                    Bs. {storePaidBs.toFixed(2)}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
                  <div className="text-xs font-bold text-rose-800">
                    3. Gastos Operativos
                  </div>
                  <div className="text-2xl font-black text-rose-900">
                    ${totalExpensesUsd.toFixed(2)}
                  </div>
                  <div className="text-xs font-semibold text-rose-700">
                    Bs. {totalExpensesBs.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0f172a] text-white border border-[#fbbf24]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#fbbf24] uppercase tracking-wide">
                    4. Ganancia Neta del Mes ({selectedProfitMonth})
                  </div>
                  <div className="text-xs text-slate-300">
                    Total Ingresos (Bs. {totalIncomeBs.toFixed(2)}) − Total Gastos (Bs.{' '}
                    {totalExpensesBs.toFixed(2)})
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div
                    className={`text-2xl sm:text-3xl font-black ${
                      netProfitBs >= 0 ? 'text-[#fbbf24]' : 'text-rose-400'
                    }`}
                  >
                    Bs. {netProfitBs.toFixed(2)}
                  </div>
                  <div className="text-xs font-bold text-slate-300">
                    Ref. USD: ${netProfitUsd.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ==========================================
            PESTAÑA: INTERESADOS / LISTA DE ESPERA
        ========================================== */}
        {activeTab === 'leads' && (() => {
          const filteredLeads = leads.filter((l) => {
            if (leadStatusFilter === 'Todos') return true;
            const normalized = l.status === 'Nuevo' ? 'Por contactar / Nuevo' : l.status;
            return normalized === leadStatusFilter;
          });

          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-extrabold text-sm text-[#0f172a]">
                    Interesados / Lista de Seguimiento y Espera
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isDirector
                      ? 'Vista de lectura con la información registrada por Margaret y Judith.'
                      : 'Registra evaluaciones, cupos en espera y próximo seguimiento sin perder contactos.'}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">
                  {filteredLeads.length} {filteredLeads.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              {!isDirector && (
                <form onSubmit={handleAddLead} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="Nombre completo"
                      value={newLeadForm.name}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Teléfono"
                      value={newLeadForm.phone}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <select
                      value={newLeadForm.campus}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, campus: e.target.value })}
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      {CAMPUSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newLeadForm.status}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, status: e.target.value })}
                      className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="Nivel / Edad / Disciplina"
                      value={newLeadForm.interest}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, interest: e.target.value })}
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Días y horarios que busca"
                      value={newLeadForm.preferredSchedule}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, preferredSchedule: e.target.value })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <input
                      type="date"
                      title="Fecha de próximo seguimiento"
                      value={newLeadForm.nextFollowUpDate}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, nextFollowUpDate: e.target.value })
                      }
                      className="p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                    >
                      + Agregar Interesado
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Notas rápidas de seguimiento (ej: evaluación del entrenador, disponibilidad deseada...)"
                    value={newLeadForm.notes}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                  />
                </form>
              )}

              {!isCoordinator && (
                <>
                  {/* Filtros rápidos por estado */}
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {['Todos', ...LEAD_STATUSES].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setLeadStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                          leadStatusFilter === st
                            ? 'bg-[#0f172a] text-[#fbbf24]'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {filteredLeads.length === 0 ? (
                      <div className="text-center py-6 text-slate-500">
                        No hay interesados en este estado.
                      </div>
                    ) : (
                      filteredLeads.map((l) => {
                        const displayStatus =
                          l.status === 'Nuevo' ? 'Por contactar / Nuevo' : l.status;
                        return (
                          <div
                            key={l.id}
                            className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="font-black text-sm text-[#0f172a]">{l.name}</div>
                                <div className="text-[11px] text-slate-600">
                                  {l.phone || 'Sin teléfono'} • {l.campus} •{' '}
                                  {l.interest || 'Sin disciplina'}
                                </div>
                                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-0.5">
                                  {l.preferredSchedule && (
                                    <span>
                                      <strong>Horario:</strong> {l.preferredSchedule}
                                    </span>
                                  )}
                                  {l.nextFollowUpDate && (
                                    <span>
                                      <strong>Próx. seguimiento:</strong> {l.nextFollowUpDate}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${getLeadStatusBadgeClass(
                                    displayStatus
                                  )}`}
                                >
                                  {displayStatus}
                                </span>
                                {!isDirector && (
                                  <>
                                    <select
                                      value={displayStatus}
                                      onChange={(e) =>
                                        handleUpdateLeadStatus(l.id, e.target.value)
                                      }
                                      className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold"
                                    >
                                      {LEAD_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                          {st}
                                        </option>
                                      ))}
                                    </select>
                                    {canManageStudents &&
                                      displayStatus !== 'Inscrito / Convertido' && (
                                        <button
                                          type="button"
                                          onClick={() => handleConvertLeadToStudent(l)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                        >
                                          Pasar a Tenistas
                                        </button>
                                      )}
                                  </>
                                )}
                              </div>
                            </div>

                            {isDirector ? (
                              l.notes && (
                                <div className="p-2 rounded-xl border border-slate-200 bg-white text-[11px] text-slate-600">
                                  {l.notes}
                                </div>
                              )
                            ) : (
                              <input
                                type="text"
                                value={l.notes || ''}
                                onChange={(e) => handleUpdateLeadNotes(l.id, e.target.value)}
                                placeholder="Notas rápidas de seguimiento..."
                                className="w-full p-2 rounded-xl border border-slate-200 bg-white text-[11px]"
                              />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
              {isCoordinator && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                  Al guardar un interesado, se agregará automáticamente a la lista de Judith y le llegará una notificación.
                </div>
              )}
            </div>
          );
        })()}

        {/* ==========================================
            PESTAÑA: ASISTENCIA STAFF
        ========================================== */}
        {activeTab === 'staff' && !isDirector && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <h2 className="font-extrabold text-sm text-[#0f172a]">Asistencia del Staff</h2>
            <form onSubmit={handleAddStaffAttendance} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={newAttendanceForm.staffName}
                onChange={(e) =>
                  setNewAttendanceForm({ ...newAttendanceForm, staffName: e.target.value })
                }
                className="p-2.5 rounded-xl border border-slate-300 bg-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
              <select
                value={newAttendanceForm.status}
                onChange={(e) =>
                  setNewAttendanceForm({ ...newAttendanceForm, status: e.target.value })
                }
                className="p-2.5 rounded-xl border border-slate-300 bg-white"
              >
                <option value="Presente">Presente</option>
                <option value="Ausente">Ausente</option>
                <option value="Retardo">Retardo</option>
              </select>
              <input
                type="text"
                placeholder="Observación"
                value={newAttendanceForm.note}
                onChange={(e) =>
                  setNewAttendanceForm({ ...newAttendanceForm, note: e.target.value })
                }
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                Registrar
              </button>
            </form>
            <div className="space-y-2 text-xs">
              {staffAttendance.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-[#0f172a]">{a.staffName}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.date} {a.note ? `• ${a.note}` : ''}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${
                      a.status === 'Presente'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==========================================
            PESTAÑA: AUDITORÍA
        ========================================== */}
        {activeTab === 'audit' && isOwnerOrAdmin && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="font-extrabold text-sm text-[#0f172a]">Registro de Auditoría</h2>
            {auditLogs.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">Aún no hay movimientos registrados.</div>
            ) : (
              <div className="space-y-2 text-xs max-h-96 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="font-bold text-[#0f172a]">{log.action}</div>
                    <div className="text-[10px] text-slate-500">
                      {log.actor} • {log.at}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ==========================================
          MODAL: NUEVO TENISTA / ATLETA
      ========================================== */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#0f172a]">Nuevo Tenista / Atleta</h3>
              <button
                type="button"
                onClick={() => setShowAddStudentModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Nombre completo"
                value={newStudentForm.name}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="Teléfono (ej: +58 412 555 0101)"
                value={newStudentForm.phone}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStudentForm.type}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, type: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Tenis">Tenis</option>
                  <option value="GYM GMC">GYM GMC</option>
                </select>
                <select
                  value={newStudentForm.campus}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, campus: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Nivel / Categoría"
                value={newStudentForm.level}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, level: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStudentForm.planType}
                  onChange={(e) => {
                    const nextPlan = e.target.value;
                    setNewStudentForm({
                      ...newStudentForm,
                      planType: nextPlan,
                      tuitionEur: getPlanPriceEur(nextPlan, newStudentForm.daysPerWeek, planRates)
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {Object.keys(planRates).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={newStudentForm.daysPerWeek}
                  onChange={(e) => {
                    const nextDays = parseInt(e.target.value, 10) || 1;
                    setNewStudentForm({
                      ...newStudentForm,
                      daysPerWeek: nextDays,
                      tuitionEur: getPlanPriceEur(newStudentForm.planType, nextDays, planRates)
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} {d === 1 ? 'día / semana' : 'días / semana'}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                step="0.01"
                placeholder="Mensualidad (€)"
                value={newStudentForm.tuitionEur}
                onChange={(e) =>
                  setNewStudentForm({ ...newStudentForm, tuitionEur: parseFloat(e.target.value) || 0 })
                }
                className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
              />
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-bold text-slate-700">Condición</label>
                <select
                  value={newStudentForm.dependencyType || 'Independiente'}
                  onChange={(e) =>
                    setNewStudentForm({ ...newStudentForm, dependencyType: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Independiente">Independiente</option>
                  <option value="Dependiente">Dependiente (con Tutor / Representante)</option>
                </select>
                {newStudentForm.dependencyType === 'Dependiente' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div className="space-y-1">
                      <input
                        type="text"
                        list="tutor-suggestions-new"
                        placeholder="Nombre del Tutor / Representante"
                        value={newStudentForm.tutorName || ''}
                        onChange={(e) =>
                          setNewStudentForm({ ...newStudentForm, tutorName: e.target.value })
                        }
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                      />
                      <datalist id="tutor-suggestions-new">
                        {students.map((st) => (
                          <option key={st.id} value={st.name} />
                        ))}
                      </datalist>
                    </div>
                    <input
                      type="text"
                      placeholder="Teléfono del Tutor"
                      value={newStudentForm.tutorPhone || ''}
                      onChange={(e) =>
                        setNewStudentForm({ ...newStudentForm, tutorPhone: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                )}
              </div>
              <textarea
                placeholder="Notas u observaciones"
                value={newStudentForm.notes}
                onChange={(e) => setNewStudentForm({ ...newStudentForm, notes: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
                rows={2}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                >
                  Guardar Tenista
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: EDITAR FICHA
      ========================================== */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#0f172a]">Editar Ficha</h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditStudent} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Nombre completo"
                value={editingStudent.name}
                onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="Teléfono"
                value={editingStudent.phone || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingStudent.type}
                  onChange={(e) => setEditingStudent({ ...editingStudent, type: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Tenis">Tenis</option>
                  <option value="GYM GMC">GYM GMC</option>
                </select>
                <select
                  value={editingStudent.campus}
                  onChange={(e) => setEditingStudent({ ...editingStudent, campus: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  {CAMPUSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Nivel / Categoría"
                value={editingStudent.level || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, level: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingStudent.planType || 'Grupo de 4'}
                  onChange={(e) => {
                    const nextPlan = e.target.value;
                    const days = editingStudent.daysPerWeek || 2;
                    setEditingStudent({
                      ...editingStudent,
                      planType: nextPlan,
                      tuitionEur: getPlanPriceEur(nextPlan, days, planRates)
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {Object.keys(planRates).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={editingStudent.daysPerWeek || 2}
                  onChange={(e) => {
                    const nextDays = parseInt(e.target.value, 10) || 1;
                    const plan = editingStudent.planType || 'Grupo de 4';
                    setEditingStudent({
                      ...editingStudent,
                      daysPerWeek: nextDays,
                      tuitionEur: getPlanPriceEur(plan, nextDays, planRates)
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} {d === 1 ? 'día / semana' : 'días / semana'}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                step="0.01"
                placeholder="Mensualidad (€)"
                value={editingStudent.tuitionEur}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    tuitionEur: parseFloat(e.target.value) || 0
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
              />
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-bold text-slate-700">Condición</label>
                <select
                  value={editingStudent.dependencyType || 'Independiente'}
                  onChange={(e) =>
                    setEditingStudent({ ...editingStudent, dependencyType: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Independiente">Independiente</option>
                  <option value="Dependiente">Dependiente (con Tutor / Representante)</option>
                </select>
                {editingStudent.dependencyType === 'Dependiente' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div className="space-y-1">
                      <input
                        type="text"
                        list="tutor-suggestions-edit"
                        placeholder="Nombre del Tutor / Representante"
                        value={editingStudent.tutorName || ''}
                        onChange={(e) =>
                          setEditingStudent({ ...editingStudent, tutorName: e.target.value })
                        }
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                      />
                      <datalist id="tutor-suggestions-edit">
                        {students
                          .filter((st) => st.id !== editingStudent.id)
                          .map((st) => (
                            <option key={st.id} value={st.name} />
                          ))}
                      </datalist>
                    </div>
                    <input
                      type="text"
                      placeholder="Teléfono del Tutor"
                      value={editingStudent.tutorPhone || ''}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, tutorPhone: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                )}
              </div>
              <textarea
                placeholder="Notas u observaciones"
                value={editingStudent.notes || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, notes: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
                rows={2}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: STATUS COMPLETO DEL TENISTA
      ========================================== */}
      {selectedStudentDetail && (() => {
        const current =
          students.find((s) => s.id === selectedStudentDetail.id) || selectedStudentDetail;
        const studentOrders = storeOrders.filter((o) => o.studentId === current.id);
        const pendingStoreUsd = studentOrders
          .filter((o) => !o.paid)
          .reduce((acc, o) => acc + (parseFloat(o.totalUsd) || 0), 0);
        const totalTuitionEur = getStudentTotalTuitionEur(current);
        const pendingTuitionEur = current.tuitionPaid ? 0 : totalTuitionEur;
        const totalIndividualBs = pendingTuitionEur * eurRate + pendingStoreUsd * usdRate;
        const dependents = students.filter(
          (st) =>
            st.dependencyType === 'Dependiente' &&
            st.tutorName &&
            normalizePersonName(st.tutorName) === normalizePersonName(current.name)
        );
        const studentSlots = schedules.filter((sc) => sc.studentIds?.includes(current.id));

        const sendWhatsApp = (message, targetPhone) => {
          const digits = (targetPhone || '').replace(/\D/g, '');
          const url = digits
            ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
            : `https://wa.me/?text=${encodeURIComponent(message)}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-black text-lg text-[#0f172a]">{current.name}</h3>
                  <p className="text-xs text-slate-500">
                    {current.type} • {current.level} • {current.campus}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudentDetail(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2 text-xs font-bold">
                {(isCoordinator
                  ? [
                      { id: 'ficha', label: 'Ficha Técnica' },
                      { id: 'programa', label: 'Programa de Entrenamiento' }
                    ]
                  : [
                      { id: 'ficha', label: 'Ficha Técnica' },
                      { id: 'consumos', label: 'Consumos' },
                      { id: 'mensualidad', label: 'Mensualidad' },
                      { id: 'programa', label: 'Programa de Entrenamiento' }
                    ]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStudentDetailTab(tab.id)}
                    className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                      studentDetailTab === tab.id
                        ? 'bg-[#0f172a] text-[#fbbf24]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {studentDetailTab === 'ficha' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-slate-500 font-semibold">Teléfono</div>
                      <div className="font-bold text-[#0f172a]">{current.phone || 'Sin registrar'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-slate-500 font-semibold">Condición</div>
                      <div className="font-bold text-[#0f172a]">
                        {current.dependencyType || 'Independiente'}
                      </div>
                    </div>
                    {current.dependencyType === 'Dependiente' && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 sm:col-span-2">
                        <div className="text-amber-800 font-semibold">Tutor / Representante</div>
                        <div className="font-bold text-[#0f172a]">
                          {current.tutorName || 'Sin nombre'}{' '}
                          {current.tutorPhone ? `• ${current.tutorPhone}` : ''}
                        </div>
                      </div>
                    )}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2">
                      <div className="text-slate-500 font-semibold">Plan Inicial / Principal</div>
                      <div className="font-bold text-[#0f172a]">
                        {current.planType || 'Grupo de 4'} • {current.daysPerWeek || 2} días/sem • €
                        {current.tuitionEur}
                      </div>
                    </div>
                  </div>
                  {canManageStudents && !isCoordinator && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStudent(current);
                        setSelectedStudentDetail(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar Ficha
                    </button>
                  )}
                </div>
              )}

              {studentDetailTab === 'consumos' && (() => {
                const familyMemberIds = [current.id, ...dependents.map((d) => d.id)];
                const familyOrders = storeOrders.filter((o) =>
                  familyMemberIds.includes(o.studentId)
                );
                return (
                  <div className="space-y-2 text-xs">
                    {familyOrders.length === 0 ? (
                      <div className="text-center py-6 text-slate-500">
                        Sin consumos de tienda.
                      </div>
                    ) : (
                      familyOrders.map((o) => {
                        const orderedBy = students.find((s) => s.id === o.studentId);
                        const isDependentOrder = o.studentId !== current.id;
                        return (
                          <div
                            key={o.id}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                              isDependentOrder
                                ? 'border-amber-200 bg-amber-50/70'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div>
                              <div className="font-bold text-[#0f172a]">
                                {o.qty}x {o.productName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {o.date} {o.campus ? `• ${o.campus}` : ''}
                              </div>
                              {isDependentOrder && (
                                <div className="text-[10px] font-bold text-amber-800 mt-0.5">
                                  Pedido por: {orderedBy?.name || 'Dependiente'}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-black">${o.totalUsd.toFixed(2)}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  o.paid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {o.paid ? 'Pagado' : 'Pendiente'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })()}

              {studentDetailTab === 'mensualidad' && (
                <div className="space-y-3 text-xs">
                  {!(dependents && dependents.length > 0) && (
                  <div className="p-4 rounded-2xl bg-[#0f172a] text-white space-y-2">
                    <div className="text-[11px] font-bold text-[#fbbf24] uppercase">
                      Total General a Pagar (Individual)
                    </div>
                    <div className="flex justify-between">
                      <span>Mensualidad pendiente:</span>
                      <strong>
                        €{pendingTuitionEur.toFixed(2)} (Bs. {(pendingTuitionEur * eurRate).toFixed(2)})
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Tienda pendiente:</span>
                      <strong>
                        ${pendingStoreUsd.toFixed(2)} (Bs. {(pendingStoreUsd * usdRate).toFixed(2)})
                      </strong>
                    </div>
                    <div className="border-t border-slate-700 pt-2 flex justify-between text-sm font-black text-[#fbbf24]">
                      <span>Total en Bs.:</span>
                      <span>Bs. {totalIndividualBs.toFixed(2)}</span>
                    </div>
                    <label className="flex items-center gap-2 pt-1 text-[11px] text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeStoreBreakdown}
                        onChange={(e) => setIncludeStoreBreakdown(e.target.checked)}
                        className="rounded border-slate-400"
                      />
                      <span>Incluir desglose de tienda en el mensaje</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const phone =
                          current.dependencyType === 'Dependiente' && current.tutorPhone
                            ? current.tutorPhone
                            : current.phone;
                        const pendingIndividualOrders = studentOrders.filter((o) => !o.paid);
                        const tuitionDetailLines = [];
                        if (!current.tuitionPaid) {
                          tuitionDetailLines.push(
                            `  • ${current.planType || 'Grupo de 4'} (${current.daysPerWeek || 2} d/sem): €${(parseFloat(current.tuitionEur) || 0).toFixed(2)}`
                          );
                          if (current.secondaryPlan) {
                            tuitionDetailLines.push(
                              `  • 2do Plan (${current.secondaryPlan.type} - ${current.secondaryPlan.planType}, ${current.secondaryPlan.daysPerWeek} d/sem): €${(parseFloat(current.secondaryPlan.tuitionEur) || 0).toFixed(2)}`
                            );
                          }
                        }
                        const tuitionDetailText =
                          includeStoreBreakdown && tuitionDetailLines.length > 0
                            ? `\n\nDetalle de mensualidad pendiente:\n${tuitionDetailLines.join('\n')}`
                            : '';
                        const storeDetailText =
                          includeStoreBreakdown && pendingIndividualOrders.length > 0
                            ? `\n\nDetalle de tienda pendiente:\n${pendingIndividualOrders
                                .map(
                                  (o) =>
                                    `  • ${o.qty}x ${o.productName} ($${(parseFloat(o.totalUsd) || 0).toFixed(2)})`
                                )
                                .join('\n')}`
                            : '';
                        const msg = `Hola, estado de cuenta de ${current.name}:\n- Mensualidad pendiente: €${pendingTuitionEur.toFixed(2)} (Bs. ${(pendingTuitionEur * eurRate).toFixed(2)})\n- Tienda pendiente: $${pendingStoreUsd.toFixed(2)} (Bs. ${(pendingStoreUsd * usdRate).toFixed(2)})${tuitionDetailText}${storeDetailText}\n*Total a pagar: Bs. ${totalIndividualBs.toFixed(2)}*`;
                        sendWhatsApp(msg, phone);
                      }}
                      className="w-full mt-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold cursor-pointer"
                    >
                      Enviar estado de cuenta
                    </button>
                    )}
                    {/* Comprobante Oficial GMC para Cuenta Familiar */}
{((typeof familyMembers !== 'undefined' && familyMembers && familyMembers.length > 1) || (typeof dependents !== 'undefined' && dependents && dependents.length > 0)) && (
  <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
    <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
      <span>Abono / Pago familiar</span>
      <span>
        Resta familia: €
        {familyMembers
          .reduce((acc, m) => acc + getStudentPendingTuitionEur(m), 0)
          .toFixed(2)}
      </span>
    </div>
    <div className="flex gap-1.5">
      <input
        type="number"
        min="0"
        step="0.01"
        value={abonoAmountInput}
        onChange={(e) => setAbonoAmountInput(e.target.value)}
        placeholder="Monto € familiar"
        className="flex-1 px-2 py-1.5 rounded-lg border border-amber-300 text-xs focus:outline-none"
      />
      <button
        type="button"
        onClick={() => handleRegisterFamilyAbono(familyMembers, abonoAmountInput)}
        className="px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 text-white font-extrabold text-xs"
      >
        Abonar
      </button>
    </div>
    <button
      type="button"
      onClick={() => {
        const totalPending = familyMembers.reduce(
          (acc, m) => acc + getStudentPendingTuitionEur(m),
          0
        );
        if (totalPending > 0) {
          handleRegisterFamilyAbono(familyMembers, totalPending);
        }
      }}
      className="w-full py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs"
    >
      Pago completo familiar
    </button>
    <button
      type="button"
      onClick={() => {
        const data = handleBuildReceiptData(current, true);
        setReceiptData(data);
      }}
      className="w-full py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#0f172a] border border-amber-300 font-extrabold text-xs"
    >
      Enviar recibo de pago (Cuenta familiar)
    </button>
  </div>
)}
                    {!current.tuitionPaid && (typeof familyMembers === 'undefined' || !familyMembers || familyMembers.length <= 1) && (

                      <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span>Abonado: €{(parseFloat(current.tuitionPaidAmountEur) || 0).toFixed(2)}</span>
                          <span className="text-amber-700">
                            Resta: €{getStudentPendingTuitionEur(current).toFixed(2)}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={abonoAmountInput}
                            onChange={(e) => setAbonoAmountInput(e.target.value)}
                            placeholder="Monto € a abonar"
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRegisterAbono(current, abonoAmountInput)}
                            className="px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 text-white font-extrabold text-xs cursor-pointer"
                          >
                            Abonar
                          </button>
                        </div>
                      </div>
                    )}
                    {/* Comprobante Oficial GMC (Opción 2: WhatsApp + Modal PDF/Imprimible) */}
                    {!(dependents && dependents.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      
                      <button
                        type="button"
                        onClick={() => {
                          const data = handleBuildReceiptData(current, false);
                          setReceiptData(data);
                        }}
                        className="py-2 rounded-xl bg-[#fbbf24] hover:bg-amber-300 text-[#0f172a] font-extrabold text-[11px] cursor-pointer"
                      >
                        Enviar Recibo de pago
                      </button>
                    </div>
  )}
                  </div>

                  {dependents.length > 0 && (() => {
                    const familyMembers = [current, ...dependents];
                    const familyMemberIds = familyMembers.map((m) => m.id);
                    const pendingFamilyOrders = storeOrders.filter(
                      (o) => familyMemberIds.includes(o.studentId) && !o.paid
                    );
                    const famEur = familyMembers.reduce(
                      (acc, m) => acc + (m.tuitionPaid ? 0 : getStudentTotalTuitionEur(m)),
                      0
                    );
                    const famUsd = familyMembers.reduce(
                      (acc, m) => acc + getStudentStoreDebt(m.id),
                      0
                    );
                    const famBs = famEur * eurRate + famUsd * usdRate;
                    const pendingFamilyTuition = familyMembers.filter((m) => !m.tuitionPaid);
                    return (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2">
                        <div className="font-black text-[#0f172a]">
                          Total Familiar Consolidado ({familyMembers.length} integrantes)
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Incluye a: {familyMembers.map((m) => m.name).join(', ')}
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>Mensualidades pendientes:</span>
                          <span>€{famEur.toFixed(2)}</span>
                        </div>
                        {pendingFamilyTuition.length > 0 && (
                          <div className="pl-2 space-y-0.5 text-[11px] text-slate-700 border-l-2 border-amber-300">
                            {pendingFamilyTuition.map((m) => {
                              const totalM = getStudentTotalTuitionEur(m);
                              return (
                                <div key={m.id} className="flex justify-between gap-2">
                                  <span>
                                    • {m.name} ({m.planType || 'Grupo de 4'}
                                    {m.secondaryPlan ? ' + 2do plan' : ''})
                                  </span>
                                  <span className="font-semibold">€{totalM.toFixed(2)}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="flex justify-between font-bold">
                          <span>Tienda pendiente:</span>
                          <span>${famUsd.toFixed(2)}</span>
                        </div>
                        {pendingFamilyOrders.length > 0 && (
                          <div className="pl-2 space-y-0.5 text-[11px] text-slate-700 border-l-2 border-amber-300">
                            {pendingFamilyOrders.map((o) => {
                              const orderedBy = familyMembers.find((m) => m.id === o.studentId);
                              return (
                                <div key={o.id} className="flex justify-between gap-2">
                                  <span>
                                    • {o.qty}x {o.productName} —{' '}
                                    <strong>{orderedBy?.name || 'Tenista'}</strong>
                                  </span>
                                  <span className="font-semibold">
                                    ${(parseFloat(o.totalUsd) || 0).toFixed(2)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="border-t border-amber-300 pt-2 flex justify-between font-black text-sm text-[#0f172a]">
                          <span>Total Familiar Bs.:</span>
                          <span>Bs. {famBs.toFixed(2)}</span>
                        </div>
                        <label className="flex items-center gap-2 pt-1 text-[11px] text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={includeStoreBreakdown}
                            onChange={(e) => setIncludeStoreBreakdown(e.target.checked)}
                            className="rounded border-amber-400"
                          />
                          <span>Incluir desglose de tienda en el mensaje</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const famTuitionDetailText =
                              pendingFamilyTuition.length > 0
                                ? `\n\nDetalle de mensualidades pendientes:\n${pendingFamilyTuition
                                    .map((m) => {
                                      const totalM = getStudentTotalTuitionEur(m);
                                      return `  • ${m.name} (${m.planType || 'Grupo de 4'}${m.secondaryPlan ? ' + 2do plan' : ''}): €${totalM.toFixed(2)}`;
                                    })
                                    .join('\n')}`
                                : '';
                            const famStoreDetailText =
                              includeStoreBreakdown && pendingFamilyOrders.length > 0
                                ? `\n\nDetalle de tienda pendiente:\n${pendingFamilyOrders
                                    .map((o) => {
                                      const orderedBy = familyMembers.find(
                                        (m) => m.id === o.studentId
                                      );
                                      return `  • ${o.qty}x ${o.productName} ($${(parseFloat(o.totalUsd) || 0).toFixed(2)}) — ${orderedBy?.name || 'Tenista'}`;
                                    })
                                    .join('\n')}`
                                : '';
                            const msg = `Hola ${current.name}, estado de cuenta familiar (${familyMembers.map((m) => m.name).join(', ')}):\n- Mensualidades pendientes: €${famEur.toFixed(2)}\n- Tienda pendiente: $${famUsd.toFixed(2)}${famTuitionDetailText}${famStoreDetailText}\n*Total Familiar: Bs. ${famBs.toFixed(2)}*`;
                            sendWhatsApp(msg, current.phone);
                          }}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer"
                        >
                          Enviar Estado de cuenta Familiar 
                        </button>
                      </div>
                    );
                  })()}
                </div>
              )}

              {studentDetailTab === 'programa' && (
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#0f172a]">
                        Plan Principal: {current.planType || 'Grupo de 4'} ({current.daysPerWeek || 2} d/sem)
                      </div>
                      <div className="text-[11px] text-slate-500">€{current.tuitionEur}</div>
                    </div>
                    {canManageStudents && !isCoordinator && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStudent(current);
                          setSelectedStudentDetail(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold cursor-pointer"
                      >
                        Editar Plan Principal
                      </button>
                    )}
                  </div>

                  {current.secondaryPlan ? (
                    <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0f172a]">
                          2do Plan: {current.secondaryPlan.type} — {current.secondaryPlan.planType} (
                          {current.secondaryPlan.daysPerWeek} d/sem)
                        </div>
                        <div className="text-[11px] text-slate-600">
                          €{current.secondaryPlan.tuitionEur}{' '}
                          {current.secondaryPlan.scheduleText ? `• ${current.secondaryPlan.scheduleText}` : ''}
                        </div>
                      </div>
                      {canManageStudents && !isCoordinator && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSecondPlan(current.id)}
                          className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-800 font-bold cursor-pointer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  ) : (
                    canManageStudents && !isCoordinator && (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowSecondPlanForm((prev) => !prev)}
                          className="px-3 py-2 rounded-xl border border-dashed border-slate-400 font-bold text-[#0f172a] cursor-pointer"
                        >
                          + Agregar segundo programa
                        </button>
                        {showSecondPlanForm && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={secondPlanForm.type}
                                onChange={(e) =>
                                  setSecondPlanForm({ ...secondPlanForm, type: e.target.value })
                                }
                                className="p-2 rounded-lg border border-slate-300 bg-white"
                              >
                                <option value="GYM GMC">GYM GMC</option>
                                <option value="Tenis">Tenis</option>
                              </select>
                              <select
                                value={secondPlanForm.planType}
                                onChange={(e) => {
                                  const np = e.target.value;
                                  setSecondPlanForm({
                                    ...secondPlanForm,
                                    planType: np,
                                    tuitionEur: getPlanPriceEur(np, secondPlanForm.daysPerWeek, planRates)
                                  });
                                }}
                                className="p-2 rounded-lg border border-slate-300 bg-white"
                              >
                                {Object.keys(planRates).map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={secondPlanForm.daysPerWeek}
                                onChange={(e) => {
                                  const nd = parseInt(e.target.value, 10) || 1;
                                  setSecondPlanForm({
                                    ...secondPlanForm,
                                    daysPerWeek: nd,
                                    tuitionEur: getPlanPriceEur(secondPlanForm.planType, nd, planRates)
                                  });
                                }}
                                className="p-2 rounded-lg border border-slate-300 bg-white"
                              >
                                {[1, 2, 3, 4, 5].map((d) => (
                                  <option key={d} value={d}>
                                    {d} d/sem
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                value={secondPlanForm.tuitionEur}
                                onChange={(e) =>
                                  setSecondPlanForm({
                                    ...secondPlanForm,
                                    tuitionEur: parseFloat(e.target.value) || 0
                                  })
                                }
                                className="p-2 rounded-lg border border-slate-300"
                                placeholder="€"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSaveSecondPlan(current.id)}
                              className="px-4 py-2 rounded-xl bg-[#0f172a] text-[#fbbf24] font-bold cursor-pointer"
                            >
                              Guardar 2do Plan
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  )}

                  <div className="space-y-1">
                    <div className="font-bold text-slate-700">Horarios asignados en cuadrícula</div>
                    {studentSlots.length === 0 ? (
                      <div className="text-slate-500">Sin horarios asignados aún.</div>
                    ) : (
                      studentSlots.map((sl) => (
                        <div key={sl.id} className="p-2 rounded-lg bg-slate-100 font-semibold">
                          {sl.campus} • {sl.day} • {sl.hour}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ==========================================
          MODAL: MI CUENTA
      ========================================== */}
      {showTasksModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#0f172a]">
                Tareas del Equipo
              </h3>
              <button
                type="button"
                onClick={() => setShowTasksModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTaskForJudith} className="space-y-2 text-xs">
              <textarea
                rows={2}
                placeholder="Escribe la tarea o recordatorio..."
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#fbbf24]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newTaskAssignee}
                  onChange={(e) => setNewTaskAssignee(e.target.value)}
                  className="p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Judith Cañizalez">Para: Judith Cañizalez</option>
                  <option value="Margaret Blanco">Para: Margaret Blanco</option>
                </select>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value)}
                  className="p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Alta">Prioridad: Alta</option>
                  <option value="Media">Prioridad: Media</option>
                  <option value="Baja">Prioridad: Baja</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Asignar tarea
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {tasksForJudith.length === 0 ? (
                <div className="text-center py-6 text-slate-500">
                  No hay tareas registradas.
                </div>
              ) : (
                tasksForJudith.map((t) => {
                  const priorityClass =
                    t.priority === 'Alta'
                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                      : t.priority === 'Baja'
                      ? 'bg-sky-100 text-sky-800 border-sky-200'
                      : 'bg-amber-100 text-amber-800 border-amber-200';
                  return (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl border flex flex-col gap-2 ${
                        t.done
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div
                            className={`font-bold ${
                              t.done ? 'line-through text-slate-500' : 'text-[#0f172a]'
                            }`}
                          >
                            {t.text}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            De: <strong>{t.createdBy}</strong> • Para:{' '}
                            <strong>{t.assignedTo || 'Judith Cañizalez'}</strong> • {t.createdAt}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleTaskForJudith(t.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                            t.done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-100 text-[#0f172a]'
                          }`}
                        >
                          {t.done ? 'Lista' : 'Pendiente'}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${priorityClass}`}
                        >
                          Prioridad: {t.priority || 'Media'}
                        </span>
                        <select
                          value={t.priority || 'Media'}
                          onChange={(e) => handleUpdateTaskPriority(t.id, e.target.value)}
                          className="px-2 py-0.5 rounded-lg border border-slate-300 bg-white text-[10px] font-semibold"
                        >
                          <option value="Alta">Alta</option>
                          <option value="Media">Media</option>
                          <option value="Baja">Baja</option>
                        </select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {showAccountModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-[#0f172a]">Mi Cuenta</h3>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAccount} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Usuario"
                value={accountForm.username}
                onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="PIN"
                value={accountForm.pin}
                onChange={(e) => setAccountForm({ ...accountForm, pin: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                Guardar Credenciales
              </button>
            </form>
          </div>
        </div>
      )}
{/* ==========================================
          MODAL: RECIBO DIGITAL / PDF IMPRIMIBLE GMC
      ========================================== */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4 print:bg-white print:p-0">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto print:shadow-none print:border-none print:rounded-none">
            {/* Encabezado oficial GMC */}
            <div className="bg-[#0f172a] text-white p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#fbbf24] text-[#0f172a] font-black flex items-center justify-center text-sm shadow">
                  GMC
                </div>
                <div>
                  <h3 className="font-black text-base leading-tight text-white">
                    Academia de Tenis GMC
                  </h3>
                  <p className="text-[11px] text-[#fbbf24] font-bold tracking-wide uppercase">
                    Comprobante Oficial de Pago
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptData(null)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer print:hidden"
                aria-label="Cerrar recibo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Número de recibo y estado */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-dashed border-slate-300">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    N.º de Recibo
                  </div>
                  <div className="font-black text-sm text-[#0f172a]">
                    {receiptData.code}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                    receiptData.totalPendingBs <= 0
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {receiptData.totalPendingBs <= 0 ? '✅ Al día' : 'Abono / Parcial'}
                </span>
              </div>

              {/* Datos del alumno */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="col-span-2">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    Alumno / Titular
                  </div>
                  <div className="font-black text-sm text-[#0f172a]">
                    {receiptData.studentName}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Sede</div>
                  <div className="font-bold text-slate-700">{receiptData.campus}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Fecha</div>
                  <div className="font-bold text-slate-700">{receiptData.date}</div>
                </div>
              </div>

              {/* Desglose */}
              <div className="space-y-2 text-xs">
                <div className="text-[11px] font-black text-[#0f172a] uppercase tracking-wide">
                  Conceptos Pagados
                </div>
                <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                  {receiptData.paidTuitionMembers.length === 0 &&
                  receiptData.paidOrders.length === 0 ? (
                    <div className="p-4 text-center text-slate-500">
                      Aún no hay pagos confirmados registrados.
                    </div>
                  ) : (
                    <>
                      {receiptData.paidTuitionMembers.map((m) => (
                        <div
                          key={`t-${m.id}`}
                          className="p-3 flex items-center justify-between gap-2 bg-white"
                        >
                          <div>
                            <div className="font-bold text-[#0f172a]">
                              Mensualidad — {m.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {m.planType || 'Grupo de 4'} • {m.daysPerWeek || 2} días/sem
                            </div>
                          </div>
                          <div className="font-black text-[#0f172a] shrink-0">
                            €{getStudentTotalTuitionEur(m).toFixed(2)}
                          </div>
                        </div>
                      ))}
                      {receiptData.paidOrders.map((o) => (
                        <div
                          key={`o-${o.id}`}
                          className="p-3 flex items-center justify-between gap-2 bg-white"
                        >
                          <div>
                            <div className="font-bold text-[#0f172a]">
                              {o.qty}x {o.productName}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Tienda • {o.date}
                            </div>
                          </div>
                          <div className="font-black text-[#0f172a] shrink-0">
                            ${(parseFloat(o.totalUsd) || 0).toFixed(2)}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              {/* Totales */}
              <div className="p-4 rounded-2xl bg-[#0f172a] text-white space-y-1.5 text-xs">
                <div className="flex justify-between items-center font-black text-sm text-[#fbbf24]">
                  <span>Total Pagado (Bs.):</span>
                  <span>Bs. {receiptData.totalPaidBs.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-300 text-[11px]">
                  <span>Saldo Pendiente (Bs.):</span>
                  <span>
                    Bs. {receiptData.totalPendingBs.toFixed(2)}{' '}
                    {receiptData.totalPendingBs <= 0 ? '✅' : ''}
                  </span>
                </div>
              </div>

              {/* Firma / Verificación */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <div>
                  Verificado por:{' '}
                  <strong className="text-[#0f172a]">{receiptData.verifiedBy}</strong>
                </div>
                <div className="font-semibold text-[#0f172a]">¡Gracias!</div>
              </div>

              {/* Botones (ocultos al imprimir/PDF) */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={() => handleSendReceiptWhatsApp(receiptData)}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs cursor-pointer"
                >
                  Enviar por WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-3 rounded-xl bg-[#fbbf24] hover:bg-amber-300 text-[#0f172a] font-extrabold text-xs cursor-pointer"
                >
                  Guardar PDF / Imprimir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Botón flotante y panel de Cuentas Abiertas (Perfil Coordinadora / Margaret) */}
      {isCoordinator && (
        <>
          <button
            type="button"
            onClick={() => setShowOpenTabsDrawer(true)}
            className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#0f172a] text-[#fbbf24] border-2 border-[#fbbf24] shadow-2xl font-black text-xs cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            <span>Cuentas abiertas</span>
            <span className="px-2 py-0.5 rounded-full bg-[#fbbf24] text-[#0f172a] text-[10px] font-black">
              {openTabsByStudent.length}
            </span>
          </button>

          {showOpenTabsDrawer && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 max-h-[82vh] overflow-y-auto space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-base text-[#0f172a]">
                      Cuentas Abiertas (Tipo Restaurante)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Si el alumno paga al salir, toca Cobrar. Si no, ya queda en su deuda.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOpenTabsDrawer(false)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {openTabsByStudent.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-500">
                    No hay cuentas abiertas pendientes en este momento.
                  </div>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {openTabsByStudent.map((tab) => (
                      <div
                        key={tab.studentId}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-black text-sm text-[#0f172a]">
                              {tab.studentName}
                            </div>
                            <div className="text-[11px] font-bold text-slate-600">
                              Total: ${tab.totalUsd.toFixed(2)} • Bs.{' '}
                              {(tab.totalUsd * usdRate).toFixed(2)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCloseStudentOpenTab(tab.studentId)}
                            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] cursor-pointer shrink-0"
                          >
                            Cobrar / Pagado
                          </button>
                        </div>
                        <div className="space-y-1 pt-1 border-t border-slate-200">
                          {tab.orders.map((o) => (
                            <div
                              key={o.id}
                              className="flex items-center justify-between text-[11px] text-slate-600"
                            >
                              <span>
                                • {o.qty}x {o.productName}
                              </span>
                              <span className="font-semibold">
                                ${(parseFloat(o.totalUsd) || 0).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
function UserTaskButton({ user, tasks = [], onOpen }) {
  const pendingCount = tasks.filter(
    (t) => t.assignedTo === user.id && t.status !== 'done'
  ).length;

  return (
    <button
      type="button"
      onClick={() => onOpen(user.id)}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
    >
      <span>Tareas</span>
      <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black">
        {pendingCount}
      </span>
    </button>
  );
}

function TeamTasksModal({
  isOpen,
  onClose,
  activeUserId,
  currentUser,
  teamUsers = [],
  tasks = [],
  onCreateTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [title, setTitle] = useState('');
  const [assignedTo, setAssignedTo] = useState(activeUserId || currentUser?.id || '');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    if (activeUserId) setAssignedTo(activeUserId);
  }, [activeUserId]);

  if (!isOpen) return null;

  const targetUser = teamUsers.find((u) => u.id === activeUserId);
  const userNameMap = Object.fromEntries(teamUsers.map((u) => [u.id, u.name]));
  const visibleTasks = tasks
    .filter((t) => t.assignedTo === activeUserId)
    .filter((t) =>
      filter === 'pending' ? t.status !== 'done' : filter === 'done' ? t.status === 'done' : true
    );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !assignedTo) return;
    onCreateTask({
      id: `task_${Date.now()}`,
      title: title.trim(),
      assignedTo,
      createdBy: currentUser?.id || 'equipo',
      dueDate: dueDate || null,
      status: 'pending',
      createdAt: Date.now(),
    });
    setTitle('');
    setDueDate('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0f172a] text-white">
          <h3 className="font-bold text-base">Tareas de {targetUser?.name || 'Usuario'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-slate-800 text-xs cursor-pointer"
          >
            Cerrar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-b border-slate-200 space-y-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Escribe la tarea..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {teamUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer"
          >
            Agregar tarea
          </button>
        </form>

        <div className="px-4 pt-3 flex gap-2 text-xs">
          {['pending', 'done', 'all'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                filter === tab ? 'bg-[#0f172a] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tab === 'pending' ? 'Pendientes' : tab === 'done' ? 'Hechas' : 'Todas'}
            </button>
          ))}
        </div>

        <div className="p-4 max-h-72 overflow-y-auto space-y-2">
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200"
            >
              <label className="flex items-start gap-2 cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={task.status === 'done'}
                  onChange={() => onToggleTask(task.id)}
                  className="mt-1"
                />
                <div>
                  <p className={`text-sm ${task.status === 'done' ? 'line-through text-slate-400' : ''}`}>
                    {task.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    De: {userNameMap[task.createdBy] || task.createdBy}
                    {task.dueDate ? ` · Vence: ${task.dueDate}` : ''}
                  </p>
                </div>
              </label>
              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                className="text-xs text-rose-600 cursor-pointer"
              >
                Borrar
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default function App() {
  const [teamTasks, setTeamTasks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gmc_team_tasks_v1') || '[]'); }
    catch { return []; }
  });
  const [taskModalUserId, setTaskModalUserId] = useState(null);
  const saveTasks = (next) => {
    setTeamTasks(next);
    localStorage.setItem('gmc_team_tasks_v1', JSON.stringify(next));
  };
  const handleCreateTask = (task) => saveTasks([task, ...teamTasks]);
  const handleToggleTask = (id) =>
    saveTasks(teamTasks.map((t) => (t.id === id ? { ...t, status: t.status === 'done' ? 'pending' : 'done' } : t)));
  const handleDeleteTask = (id) => saveTasks(teamTasks.filter((t) => t.id !== id));
  return (
    <ErrorBoundary>
      <AcademiaGMCApp />
      <TeamTasksModal
        isOpen={Boolean(taskModalUserId)}
        onClose={() => setTaskModalUserId(null)}
        activeUserId={taskModalUserId}
        currentUser={{ id: 'judith', name: 'Judith' }}
        teamUsers={[
          { id: 'judith', name: 'Judith' },
          { id: 'admin', name: 'Administración' },
          { id: 'coach', name: 'Coach / Entrenador' },
        ]}
        tasks={teamTasks}
        onCreateTask={handleCreateTask}
        onToggleTask={handleToggleTask}
        onDeleteTask={handleDeleteTask}
      />
      </ErrorBoundary> Imagen
    ); Imagen
  } Imagen
    
  );
}
