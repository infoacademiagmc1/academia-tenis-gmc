import React, { useEffect, useMemo, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import {
  Users,
  Calendar,
  CreditCard,
  ShieldCheck,
  LogOut,
  UserCog,
  Plus,
  Trash2,
  Edit3,
  X,
  Cloud,
  HardDrive,
  Search,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Receipt,
  UserPlus,
  ClipboardCheck,
  DollarSign
} from 'lucide-react';

// Configuración de Firebase: soporta variable de entorno VITE_FIREBASE_CONFIG o reemplazo directo
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};

function resolveFirebaseConfig() {
  try {
    const envVal = typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_CONFIG;
    if (envVal) {
      const parsed = typeof envVal === 'string' ? JSON.parse(envVal) : envVal;
      if (parsed && parsed.projectId) return parsed;
    }
  } catch (err) {
    console.warn('No se pudo leer VITE_FIREBASE_CONFIG:', err);
  }
  if (DEFAULT_FIREBASE_CONFIG.projectId) {
    return DEFAULT_FIREBASE_CONFIG;
  }
  return null;
}

const INITIAL_STAFF_ACCOUNTS = [
  { id: 'u-dueno', username: 'gabriel.dueno', pin: '1001', name: 'Gabriel Miranda', role: 'Dueño' },
  { id: 'u-admin', username: 'judith', pin: '2002', name: 'Judith Cañizalez', role: 'Administradora' },
  { id: 'u-coord', username: 'margaret', pin: '3003', name: 'Margaret Blanco', role: 'Coordinadora' },
  { id: 'u-dir', username: 'gabriel.director', pin: '4004', name: 'Gabriel Miranda', role: 'Director' },
  { id: 'u-hector', username: 'hector', pin: '5005', name: 'Hector Miranda', role: 'Entrenador' },
  { id: 'u-rafael', username: 'rafael', pin: '6006', name: 'Rafael Fuenmayor', role: 'Entrenador' }
];

const TRAINING_PLAN_RATES_EUR = {
  'Grupo de 6': { 1: 25, 2: 45, 3: 60, 4: 75, 5: 90 },
  'Grupo de 4': { 1: 30, 2: 50, 3: 70, 4: 90, 5: 110 },
  'Pareja (2 personas)': { 1: 40, 2: 75, 3: 105, 4: 135, 5: 165 },
  Individual: { 1: 55, 2: 100, 3: 145, 4: 190, 5: 230 }
};

const getPlanPriceEur = (planType, daysPerWeek, customRates = TRAINING_PLAN_RATES_EUR) => {
  const days = Math.min(5, Math.max(1, parseInt(daysPerWeek, 10) || 1));
  const planTable = customRates[planType] || TRAINING_PLAN_RATES_EUR['Grupo de 4'];
  return planTable[days] ?? 60;
};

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
  { id: 'sch-1', day: 'Lunes', time: '04:00 PM', campus: 'Sede Parque El Retiro', planType: 'Grupo de 4', coach: 'Hector Miranda', studentIds: ['stu-1'] },
  { id: 'sch-2', day: 'Martes', time: '08:00 AM', campus: 'La Casona', planType: 'Pareja (2 personas)', coach: 'Rafael Fuenmayor', studentIds: ['stu-4'] },
  { id: 'sch-3', day: 'Miércoles', time: '05:00 PM', campus: 'Sede Parque El Retiro', planType: 'Grupo de 6', coach: 'Hector Miranda', studentIds: ['stu-3'] },
  { id: 'sch-4', day: 'Jueves', time: '03:00 PM', campus: 'Sede Parque El Retiro', planType: 'Individual', coach: 'Rafael Fuenmayor', studentIds: ['stu-2'] }
];

const INITIAL_INVENTORY = [
  { id: 'inv-1', name: 'Agua mineral', category: 'Bebidas', priceUsd: 1.5, stock: 24 },
  { id: 'inv-2', name: 'Gatorade', category: 'Bebidas', priceUsd: 2.5, stock: 18 },
  { id: 'inv-3', name: 'Tubo de pelotas', category: 'Accesorios', priceUsd: 9.0, stock: 10 },
  { id: 'inv-4', name: 'Overgrip', category: 'Accesorios', priceUsd: 3.0, stock: 15 }
];

const INITIAL_EXPENSES = [
  { id: 'exp-1', concept: 'Mantenimiento de cancha', campus: 'Sede Parque El Retiro', amountUsd: 45, date: '2026-12-20' },
  { id: 'exp-2', concept: 'Compra de hidratación', campus: 'La Casona', amountUsd: 30, date: '2026-12-22' }
];

const INITIAL_LEADS = [
  { id: 'lead-1', name: 'Luis Ramírez', phone: '+58 412 888 1122', interest: 'Tenis Adultos', status: 'Por contactar' },
  { id: 'lead-2', name: 'Camila Pérez', phone: '+58 414 999 3344', interest: 'GYM GMC', status: 'En prueba' }
];

const INITIAL_STAFF_ATTENDANCE = [
  { id: 'att-1', staffName: 'Hector Miranda', date: '2026-12-26', status: 'Presente', note: '' },
  { id: 'att-2', staffName: 'Rafael Fuenmayor', date: '2026-12-26', status: 'Presente', note: '' }
];

const DAYS_OF_WEEK = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Error inesperado' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-[#fbbf24]/40 rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#fbbf24]">Error de interfaz</h2>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl bg-[#fbbf24] text-[#0f172a] font-bold text-sm cursor-pointer"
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

function AcademiaGMCApp() {
  const [staffAccounts, setStaffAccounts] = useState(INITIAL_STAFF_ACCOUNTS);
  const [currentSession, setCurrentSession] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState('students');
  const [searchQuery, setSearchQuery] = useState('');
  const [campusFilter, setCampusFilter] = useState('Todas');

  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [schedules, setSchedules] = useState(INITIAL_SCHEDULES);
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [staffAttendance, setStaffAttendance] = useState(INITIAL_STAFF_ATTENDANCE);
  const [planRatesEur] = useState(TRAINING_PLAN_RATES_EUR);
  const [eurRate, setEurRate] = useState(65.5);
  const [usdRate, setUsdRate] = useState(58.2);
  const [auditLogs, setAuditLogs] = useState([]);

  const [newProduct, setNewProduct] = useState({ name: '', category: 'Bebidas', priceUsd: '', stock: '' });
  const [newExpense, setNewExpense] = useState({ concept: '', campus: 'Sede Parque El Retiro', amountUsd: '' });
  const [newLead, setNewLead] = useState({ name: '', phone: '', interest: 'Tenis', status: 'Por contactar' });
  const [newAttendance, setNewAttendance] = useState({
    staffName: 'Hector Miranda',
    date: new Date().toISOString().slice(0, 10),
    status: 'Presente',
    note: ''
  });

  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    phone: '',
    type: 'Tenis',
    level: 'Principiante',
    campus: 'Sede Parque El Retiro',
    planType: 'Grupo de 4',
    daysPerWeek: 2,
    tuitionEur: getPlanPriceEur('Grupo de 4', 2),
    customRateOverride: false,
    tuitionPaid: false,
    notes: ''
  });

  const [editingStudent, setEditingStudent] = useState(null);
  const [newSchedule, setNewSchedule] = useState({
    day: 'Lunes',
    time: '04:00 PM',
    campus: 'Sede Parque El Retiro',
    planType: 'Grupo de 4',
    coach: 'Hector Miranda'
  });

  const [toast, setToast] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('Modo local');
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState({
    currentPin: '',
    newUsername: '',
    newPin: ''
  });

  const notify = (text, isError = false) => {
    setToast({ text, isError });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Conexión opcional en tiempo real a Firestore
  const firestoreDocRef = useMemo(() => {
    const config = resolveFirebaseConfig();
    if (!config) return null;
    try {
      const app = getApps().length ? getApps()[0] : initializeApp(config);
      const db = getFirestore(app);
      const rawId = typeof __app_id !== 'undefined' ? String(__app_id) : 'academia-tenis-gmc';
      const safeAppId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'academia-tenis-gmc';
      return doc(db, 'artifacts', safeAppId, 'public', 'data', 'gmc_academy_state');
    } catch (err) {
      console.warn('Firestore no disponible:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!firestoreDocRef) {
      setCloudStatus('Modo local');
      return;
    }
    let active = true;
    setCloudStatus('Sincronizando...');

    getDoc(firestoreDocRef)
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.students)) setStudents(data.students);
          if (Array.isArray(data.schedules)) setSchedules(data.schedules);
          if (Array.isArray(data.inventory)) setInventory(data.inventory);
          if (Array.isArray(data.expenses)) setExpenses(data.expenses);
          if (Array.isArray(data.leads)) setLeads(data.leads);
          if (Array.isArray(data.staffAttendance)) setStaffAttendance(data.staffAttendance);
          if (Array.isArray(data.staffAccounts)) setStaffAccounts(data.staffAccounts);
          if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
          if (typeof data.eurRate === 'number') setEurRate(data.eurRate);
          if (typeof data.usdRate === 'number') setUsdRate(data.usdRate);
        }
        setCloudStatus('Nube activa');
      })
      .catch(() => {
        if (active) setCloudStatus('Modo local');
      });

    const unsub = onSnapshot(
      firestoreDocRef,
      (snap) => {
        if (!active || !snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data.students)) setStudents(data.students);
        if (Array.isArray(data.schedules)) setSchedules(data.schedules);
        if (Array.isArray(data.inventory)) setInventory(data.inventory);
        if (Array.isArray(data.expenses)) setExpenses(data.expenses);
        if (Array.isArray(data.leads)) setLeads(data.leads);
        if (Array.isArray(data.staffAttendance)) setStaffAttendance(data.staffAttendance);
        if (Array.isArray(data.staffAccounts)) setStaffAccounts(data.staffAccounts);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        setCloudStatus('Nube activa');
      },
      () => {
        if (active) setCloudStatus('Modo local');
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [firestoreDocRef]);

  const syncToCloud = async (nextPayload) => {
    if (!firestoreDocRef) return;
    try {
      setCloudStatus('Guardando...');
      await setDoc(
        firestoreDocRef,
        {
          students: nextPayload.students ?? students,
          schedules: nextPayload.schedules ?? schedules,
          inventory: nextPayload.inventory ?? inventory,
          expenses: nextPayload.expenses ?? expenses,
          leads: nextPayload.leads ?? leads,
          staffAttendance: nextPayload.staffAttendance ?? staffAttendance,
          staffAccounts: nextPayload.staffAccounts ?? staffAccounts,
          auditLogs: nextPayload.auditLogs ?? auditLogs,
          eurRate: nextPayload.eurRate ?? eurRate,
          usdRate: nextPayload.usdRate ?? usdRate,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
      setCloudStatus('Nube activa');
    } catch {
      setCloudStatus('Modo local');
    }
  };

  const addAudit = (actor, action) => {
    const entry = {
      id: `aud-${Date.now()}`,
      actor,
      action,
      at: new Date().toLocaleString('es-VE')
    };
    setAuditLogs((prev) => {
      const next = [entry, ...prev].slice(0, 80);
      syncToCloud({ auditLogs: next });
      return next;
    });
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const userClean = loginUsername.trim().toLowerCase();
    const pinClean = loginPin.trim();
    const found = staffAccounts.find(
      (u) => u.username.toLowerCase() === userClean && u.pin === pinClean
    );
    if (!found) {
      setLoginError('Usuario o PIN incorrecto.');
      return;
    }
    setCurrentSession(found);
    setLoginError('');
    setLoginPin('');
    notify(`Bienvenido/a, ${found.name} (${found.role})`);
  };

  const openAccountModal = () => {
    if (!currentSession) return;
    setAccountForm({
      currentPin: '',
      newUsername: currentSession.username,
      newPin: ''
    });
    setShowAccountModal(true);
  };

  const handleSaveAccount = (e) => {
    e.preventDefault();
    if (!currentSession) return;
    if (accountForm.currentPin.trim() !== currentSession.pin) {
      notify('El PIN actual no coincide', true);
      return;
    }
    const nextUsername = accountForm.newUsername.trim().toLowerCase();
    const nextPin = accountForm.newPin.trim() || currentSession.pin;
    if (!nextUsername) {
      notify('El usuario no puede estar vacío', true);
      return;
    }
    const duplicate = staffAccounts.some(
      (u) => u.id !== currentSession.id && u.username.toLowerCase() === nextUsername
    );
    if (duplicate) {
      notify('Ese nombre de usuario ya está en uso', true);
      return;
    }
    const updatedAccounts = staffAccounts.map((u) =>
      u.id === currentSession.id ? { ...u, username: nextUsername, pin: nextPin } : u
    );
    const updatedSession = { ...currentSession, username: nextUsername, pin: nextPin };
    setStaffAccounts(updatedAccounts);
    setCurrentSession(updatedSession);
    syncToCloud({ staffAccounts: updatedAccounts });
    addAudit(updatedSession.name, 'Actualizó su usuario/PIN de acceso');
    setShowAccountModal(false);
    notify('Credenciales actualizadas');
  };

  // Guardar nuevo tenista con plan, días y monto individual en €
  const handleCreateStudent = (e) => {
    e.preventDefault();
    if (!newStudentForm.name.trim()) {
      notify('Escribe el nombre y apellido del tenista o atleta', true);
      return;
    }
    const created = {
      id: `stu-${Date.now()}`,
      name: newStudentForm.name.trim(),
      phone: newStudentForm.phone.trim(),
      type: newStudentForm.type,
      level: newStudentForm.level.trim() || 'General',
      campus: newStudentForm.campus,
      planType: newStudentForm.planType || 'Grupo de 4',
      daysPerWeek: parseInt(newStudentForm.daysPerWeek, 10) || 1,
      tuitionEur: Math.max(0, parseFloat(newStudentForm.tuitionEur) || 0),
      tuitionPaid: Boolean(newStudentForm.tuitionPaid),
      notes: newStudentForm.notes.trim()
    };
    const nextStudents = [created, ...students];
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    addAudit(
      currentSession.name,
      `Registró alumno (${created.planType}, ${created.daysPerWeek}d/sem, €${created.tuitionEur}): ${created.name}`
    );
    setNewStudentForm({
      name: '',
      phone: '',
      type: 'Tenis',
      level: 'Principiante',
      campus: 'Sede Parque El Retiro',
      planType: 'Grupo de 4',
      daysPerWeek: 2,
      tuitionEur: getPlanPriceEur('Grupo de 4', 2, planRatesEur),
      customRateOverride: false,
      tuitionPaid: false,
      notes: ''
    });
    setShowAddStudentModal(false);
    notify(`${created.name} agregado con mensualidad de €${created.tuitionEur}`);
  };

  const handleSaveEditedStudent = (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    const nextStudents = students.map((s) =>
      s.id === editingStudent.id
        ? {
            ...editingStudent,
            daysPerWeek: parseInt(editingStudent.daysPerWeek, 10) || 1,
            tuitionEur: Math.max(0, parseFloat(editingStudent.tuitionEur) || 0)
          }
        : s
    );
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    addAudit(
      currentSession.name,
      `Editó ficha de ${editingStudent.name} (${editingStudent.planType}, €${editingStudent.tuitionEur})`
    );
    setEditingStudent(null);
    notify('Ficha actualizada');
  };

  const handleDeleteStudent = (studentId) => {
    const target = students.find((s) => s.id === studentId);
    const nextStudents = students.filter((s) => s.id !== studentId);
    const nextSchedules = schedules.map((sch) => ({
      ...sch,
      studentIds: sch.studentIds.filter((id) => id !== studentId)
    }));
    setStudents(nextStudents);
    setSchedules(nextSchedules);
    syncToCloud({ students: nextStudents, schedules: nextSchedules });
    if (target) addAudit(currentSession.name, `Eliminó alumno: ${target.name}`);
    notify('Alumno eliminado');
  };

  const handleToggleTuition = (studentId) => {
    const nextStudents = students.map((s) =>
      s.id === studentId ? { ...s, tuitionPaid: !s.tuitionPaid } : s
    );
    setStudents(nextStudents);
    syncToCloud({ students: nextStudents });
    notify('Estado de mensualidad actualizado');
  };

  const handleAddSchedule = (e) => {
    e.preventDefault();
    const created = {
      id: `sch-${Date.now()}`,
      ...newSchedule,
      studentIds: []
    };
    const nextSchedules = [...schedules, created];
    setSchedules(nextSchedules);
    syncToCloud({ schedules: nextSchedules });
    addAudit(currentSession.name, `Creó bloque de horario ${created.day} ${created.time}`);
    notify('Bloque de horario creado');
  };

  const handleToggleStudentInSchedule = (scheduleId, studentId) => {
    const nextSchedules = schedules.map((sch) => {
      if (sch.id !== scheduleId) return sch;
      const exists = sch.studentIds.includes(studentId);
      return {
        ...sch,
        studentIds: exists
          ? sch.studentIds.filter((id) => id !== studentId)
          : [...sch.studentIds, studentId]
      };
    });
    setSchedules(nextSchedules);
    syncToCloud({ schedules: nextSchedules });
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProduct.name.trim()) return;
    const item = {
      id: `inv-${Date.now()}`,
      name: newProduct.name.trim(),
      category: newProduct.category,
      priceUsd: Math.max(0, parseFloat(newProduct.priceUsd) || 0),
      stock: Math.max(0, parseInt(newProduct.stock, 10) || 0)
    };
    const next = [item, ...inventory];
    setInventory(next);
    syncToCloud({ inventory: next });
    addAudit(currentSession.name, `Agregó producto a tienda: ${item.name}`);
    setNewProduct({ name: '', category: 'Bebidas', priceUsd: '', stock: '' });
    notify('Producto agregado al inventario');
  };

  const handleAdjustStock = (id, delta) => {
    const next = inventory.map((item) =>
      item.id === id ? { ...item, stock: Math.max(0, item.stock + delta) } : item
    );
    setInventory(next);
    syncToCloud({ inventory: next });
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.concept.trim()) return;
    const item = {
      id: `exp-${Date.now()}`,
      concept: newExpense.concept.trim(),
      campus: newExpense.campus,
      amountUsd: Math.max(0, parseFloat(newExpense.amountUsd) || 0),
      date: new Date().toISOString().slice(0, 10)
    };
    const next = [item, ...expenses];
    setExpenses(next);
    syncToCloud({ expenses: next });
    addAudit(currentSession.name, `Registró gasto: ${item.concept} ($${item.amountUsd})`);
    setNewExpense({ concept: '', campus: 'Sede Parque El Retiro', amountUsd: '' });
    notify('Gasto registrado');
  };

  const handleAddLead = (e) => {
    e.preventDefault();
    if (!newLead.name.trim()) return;
    const item = {
      id: `lead-${Date.now()}`,
      name: newLead.name.trim(),
      phone: newLead.phone.trim(),
      interest: newLead.interest,
      status: newLead.status
    };
    const next = [item, ...leads];
    setLeads(next);
    syncToCloud({ leads: next });
    addAudit(currentSession.name, `Agregó interesado: ${item.name}`);
    setNewLead({ name: '', phone: '', interest: 'Tenis', status: 'Por contactar' });
    notify('Interesado registrado');
  };

  const handleAddStaffAttendance = (e) => {
    e.preventDefault();
    const item = { id: `att-${Date.now()}`, ...newAttendance };
    const next = [item, ...staffAttendance];
    setStaffAttendance(next);
    syncToCloud({ staffAttendance: next });
    addAudit(currentSession.name, `Asistencia staff: ${item.staffName} (${item.status})`);
    setNewAttendance({ ...newAttendance, note: '' });
    notify('Asistencia del staff registrada');
  };

  const handleSaveRates = () => {
    const eRate = Math.max(0.01, parseFloat(eurRate) || 65.5);
    const uRate = Math.max(0.01, parseFloat(usdRate) || 58.2);
    setEurRate(eRate);
    setUsdRate(uRate);
    syncToCloud({ eurRate: eRate, usdRate: uRate });
    addAudit(currentSession.name, `Actualizó tasas: EUR ${eRate} / USD ${uRate}`);
    notify('Tasas actualizadas');
  };
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const matchCampus = campusFilter === 'Todas' || s.campus === campusFilter;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.planType || '').toLowerCase().includes(q) ||
        (s.level || '').toLowerCase().includes(q);
      return matchCampus && matchQuery;
    });
  }, [students, searchQuery, campusFilter]);

  const totalEurProjected = useMemo(
    () => students.reduce((acc, s) => acc + (parseFloat(s.tuitionEur) || 0), 0),
    [students]
  );

  if (!currentSession) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-[#fbbf24]/40">
          <div className="bg-[#0f172a] px-6 py-6 text-center border-b border-[#fbbf24]/30">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#fbbf24] text-[#0f172a] mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">
              Academia de Tenis GMC
            </h1>
            <p className="text-xs text-[#fbbf24] font-semibold mt-1">
              Acceso Individual del Equipo
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Usuario</label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Ej. judith"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PIN / Contraseña</label>
              <input
                type="password"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                placeholder="••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
              />
            </div>

            {loginError && (
              <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold text-sm hover:bg-slate-800 transition cursor-pointer"
            >
              Iniciar Sesión
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Encabezado */}
      <header className="bg-[#0f172a] text-white sticky top-0 z-30 border-b border-[#fbbf24]/30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fbbf24] text-[#0f172a] font-black flex items-center justify-center">
              GMC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base leading-tight">Academia de Tenis GMC</h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-[#fbbf24] border border-[#fbbf24]/30">
                  {cloudStatus === 'Nube activa' ? (
                    <Cloud className="w-3 h-3" />
                  ) : (
                    <HardDrive className="w-3 h-3" />
                  )}
                  {cloudStatus}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                {currentSession.name} • <span className="text-[#fbbf24]">{currentSession.role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openAccountModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
            >
              <UserCog className="w-4 h-4 text-[#fbbf24]" />
              Mi cuenta
            </button>
            <button
              type="button"
              onClick={() => setCurrentSession(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fbbf24] hover:bg-amber-300 text-xs font-extrabold text-[#0f172a] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold ${
            toast.isError ? 'bg-rose-700 text-white' : 'bg-[#0f172a] text-[#fbbf24] border border-[#fbbf24]/40'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast.text}</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500 font-semibold">Tenistas / Atletas</div>
            <div className="text-2xl font-black text-[#0f172a] mt-1">{students.length}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500 font-semibold">Mensualidades Proyectadas (€)</div>
            <div className="text-2xl font-black text-[#0f172a] mt-1">
              €{totalEurProjected.toFixed(0)}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200">
            <div className="text-xs text-slate-500 font-semibold">Bloques de Horario</div>
            <div className="text-2xl font-black text-[#0f172a] mt-1">{schedules.length}</div>
          </div>
        </div>

        {/* Pestañas */}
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
          <button
            type="button"
            onClick={() => setActiveTab('rates')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'rates'
                ? 'bg-[#0f172a] text-[#fbbf24]'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Tarifario y Tasas
          </button>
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
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'expenses'
                ? 'bg-[#0f172a] text-[#fbbf24]'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Gastos
          </button>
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
        </div>

        {/* Pestaña Tenistas y Atletas */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-1 flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre, plan o nivel..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f172a]"
                  />
                </div>
                <select
                  value={campusFilter}
                  onChange={(e) => setCampusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  <option value="Todas">Todas las sedes</option>
                  <option value="Sede Parque El Retiro">Sede Parque El Retiro</option>
                  <option value="La Casona">La Casona</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStudentModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold text-xs hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Nuevo Tenista / Atleta
              </button>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No hay tenistas o atletas que coincidan con la búsqueda.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredStudents.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-sm text-[#0f172a]">{s.name}</div>
                          <div className="text-[11px] text-slate-600">
                            {s.type} • {s.level} • {s.campus}
                          </div>
                          {s.phone && (
                            <div className="text-[11px] text-slate-500">{s.phone}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleTuition(s.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 ${
                            s.tuitionPaid
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {s.tuitionPaid ? 'Pagada' : 'Pendiente'}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                        <span className="px-2 py-0.5 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold">
                          {s.planType || 'Grupo de 4'} • {s.daysPerWeek || 2} día(s)/sem
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold">
                          €{s.tuitionEur} (Bs. {((parseFloat(s.tuitionEur) || 0) * eurRate).toFixed(2)})
                        </span>
                      </div>

                      {s.notes && (
                        <div className="text-[11px] text-slate-500 italic pt-0.5">{s.notes}</div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setEditingStudent(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold text-[11px] hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(s.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[11px] hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pestaña Horarios y Grupos */}
        {activeTab === 'schedules' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <form onSubmit={handleAddSchedule} className="grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs">
              <select
                value={newSchedule.day}
                onChange={(e) => setNewSchedule({ ...newSchedule, day: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Hora (ej. 04:00 PM)"
                value={newSchedule.time}
                onChange={(e) => setNewSchedule({ ...newSchedule, time: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newSchedule.campus}
                onChange={(e) => setNewSchedule({ ...newSchedule, campus: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Sede Parque El Retiro">Sede Parque El Retiro</option>
                <option value="La Casona">La Casona</option>
              </select>
              <select
                value={newSchedule.planType}
                onChange={(e) => setNewSchedule({ ...newSchedule, planType: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Grupo de 6">Grupo de 6</option>
                <option value="Grupo de 4">Grupo de 4</option>
                <option value="Pareja (2 personas)">Pareja (2 personas)</option>
                <option value="Individual">Individual</option>
              </select>
              <select
                value={newSchedule.coach}
                onChange={(e) => setNewSchedule({ ...newSchedule, coach: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Hector Miranda">Hector Miranda</option>
                <option value="Rafael Fuenmayor">Rafael Fuenmayor</option>
                <option value="Gabriel Miranda">Gabriel Miranda</option>
              </select>
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Bloque
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {schedules.map((sch) => (
                <div key={sch.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-[#0f172a]">
                        {sch.day} • {sch.time}
                      </div>
                      <div className="text-slate-600">
                        {sch.campus} • {sch.planType} • Coach: {sch.coach}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold">
                      {sch.studentIds.length} alumno(s)
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-slate-600 text-[11px]">
                      Asignar tenistas a este horario:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {students.map((st) => {
                        const isIn = sch.studentIds.includes(st.id);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => handleToggleStudentInSchedule(sch.id, st.id)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition ${
                              isIn
                                ? 'bg-[#0f172a] text-[#fbbf24]'
                                : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {isIn ? '✓ ' : '+ '}
                            {st.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pestaña Tarifario y Tasas */}
        {activeTab === 'rates' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#0f172a]" />
                <h2 className="font-bold text-sm text-[#0f172a]">Doble Tasa Oficial (EUR / USD)</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Tasa EUR (Bs.)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={eurRate}
                    onChange={(e) => setEurRate(parseFloat(e.target.value) || 0)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Tasa USD (Bs.)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={usdRate}
                    onChange={(e) => setUsdRate(parseFloat(e.target.value) || 0)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleSaveRates}
                    className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
                  >
                    Guardar Tasas
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 overflow-x-auto">
              <h2 className="font-bold text-sm text-[#0f172a] mb-3">
                Tarifario de Referencia (€ / mes según días por semana)
              </h2>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#0f172a] text-[#fbbf24]">
                    <th className="p-2.5 rounded-tl-xl">Plan</th>
                    <th className="p-2.5">1 día</th>
                    <th className="p-2.5">2 días</th>
                    <th className="p-2.5">3 días</th>
                    <th className="p-2.5">4 días</th>
                    <th className="p-2.5 rounded-tr-xl">5 días</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(planRatesEur).map(([planName, daysMap]) => (
                    <tr key={planName} className="border-b border-slate-100">
                      <td className="p-2.5 font-bold text-slate-900">{planName}</td>
                      {[1, 2, 3, 4, 5].map((d) => (
                        <td key={d} className="p-2.5 font-semibold text-slate-700">
                          €{daysMap[d]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pestaña Tienda / Inventario */}
        {activeTab === 'store' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <form onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input
                type="text"
                placeholder="Producto"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newProduct.category}
                onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Bebidas">Bebidas</option>
                <option value="Accesorios">Accesorios</option>
                <option value="Snacks">Snacks</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Precio ($)"
                value={newProduct.priceUsd}
                onChange={(e) => setNewProduct({ ...newProduct, priceUsd: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="number"
                placeholder="Stock"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Producto
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {inventory.map((item) => (
                <div key={item.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="text-slate-500">
                    {item.category} • ${item.priceUsd.toFixed(2)} (Bs. {(item.priceUsd * usdRate).toFixed(2)})
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold text-[#0f172a]">Stock: {item.stock}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(item.id, -1)}
                        className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold cursor-pointer"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(item.id, 1)}
                        className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold cursor-pointer"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pestaña Gastos */}
        {activeTab === 'expenses' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                placeholder="Concepto del gasto"
                value={newExpense.concept}
                onChange={(e) => setNewExpense({ ...newExpense, concept: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newExpense.campus}
                onChange={(e) => setNewExpense({ ...newExpense, campus: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Sede Parque El Retiro">Sede Parque El Retiro</option>
                <option value="La Casona">La Casona</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Monto ($)"
                value={newExpense.amountUsd}
                onChange={(e) => setNewExpense({ ...newExpense, amountUsd: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Registrar Gasto
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {expenses.map((exp) => (
                <div key={exp.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{exp.concept}</div>
                    <div className="text-slate-500">{exp.campus} • {exp.date}</div>
                  </div>
                  <div className="font-black text-rose-700">
                    ${exp.amountUsd.toFixed(2)} (Bs. {(exp.amountUsd * usdRate).toFixed(2)})
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pestaña Interesados */}
        {activeTab === 'leads' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <form onSubmit={handleAddLead} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                placeholder="Nombre"
                value={newLead.name}
                onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="Teléfono"
                value={newLead.phone}
                onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newLead.interest}
                onChange={(e) => setNewLead({ ...newLead, interest: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Tenis">Tenis</option>
                <option value="GYM GMC">GYM GMC</option>
                <option value="Ambos">Ambos</option>
              </select>
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Interesado
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {leads.map((l) => (
                <div key={l.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{l.name}</div>
                    <div className="text-slate-500">{l.phone} • {l.interest}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#fbbf24]/20 text-[#0f172a] font-bold">
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pestaña Asistencia Staff */}
        {activeTab === 'staff' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <form onSubmit={handleAddStaffAttendance} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={newAttendance.staffName}
                onChange={(e) => setNewAttendance({ ...newAttendance, staffName: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                {INITIAL_STAFF_ACCOUNTS.map((st) => (
                  <option key={st.id} value={st.name}>
                    {st.name} ({st.role})
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={newAttendance.date}
                onChange={(e) => setNewAttendance({ ...newAttendance, date: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300"
              />
              <select
                value={newAttendance.status}
                onChange={(e) => setNewAttendance({ ...newAttendance, status: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Presente">Presente</option>
                <option value="Retardo">Retardo</option>
                <option value="Falta">Falta</option>
              </select>
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
              >
                + Registrar
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {staffAttendance.map((att) => (
                <div key={att.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{att.staffName}</div>
                    <div className="text-slate-500">{att.date} {att.note ? `• ${att.note}` : ''}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      att.status === 'Presente'
                        ? 'bg-emerald-100 text-emerald-800'
                        : att.status === 'Retardo'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {att.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modal Nuevo Tenista */}
      {showAddStudentModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateStudent}
            className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#0f172a]">Nuevo Tenista / Atleta</h3>
              <button type="button" onClick={() => setShowAddStudentModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Nombre y apellido"
              value={newStudentForm.name}
              onChange={(e) => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <input
              type="text"
              placeholder="Teléfono"
              value={newStudentForm.phone}
              onChange={(e) => setNewStudentForm({ ...newStudentForm, phone: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newStudentForm.planType}
                onChange={(e) => {
                  const nextPlan = e.target.value;
                  setNewStudentForm((prev) => ({
                    ...prev,
                    planType: nextPlan,
                    tuitionEur: prev.customRateOverride
                      ? prev.tuitionEur
                      : getPlanPriceEur(nextPlan, prev.daysPerWeek, planRatesEur)
                  }));
                }}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Grupo de 6">Grupo de 6 personas</option>
                <option value="Grupo de 4">Grupo de 4 personas</option>
                <option value="Pareja (2 personas)">Pareja (2 personas)</option>
                <option value="Individual">Plan Individual</option>
              </select>
              <select
                value={newStudentForm.daysPerWeek}
                onChange={(e) => {
                  const nextDays = parseInt(e.target.value, 10) || 1;
                  setNewStudentForm((prev) => ({
                    ...prev,
                    daysPerWeek: nextDays,
                    tuitionEur: prev.customRateOverride
                      ? prev.tuitionEur
                      : getPlanPriceEur(prev.planType, nextDays, planRatesEur)
                  }));
                }}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value={1}>1 día / semana</option>
                <option value={2}>2 días / semana</option>
                <option value={3}>3 días / semana</option>
                <option value={4}>4 días / semana</option>
                <option value={5}>5 días / semana</option>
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
                onChange={(e) =>
                  setNewStudentForm({
                    ...newStudentForm,
                    customRateOverride: true,
                    tuitionEur: e.target.value
                  })
                }
                className="p-2.5 rounded-xl border border-slate-300 font-semibold"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>
                Sugerido: €{getPlanPriceEur(newStudentForm.planType, newStudentForm.daysPerWeek, planRatesEur)}
              </span>
              {newStudentForm.customRateOverride && (
                <button
                  type="button"
                  onClick={() =>
                    setNewStudentForm((prev) => ({
                      ...prev,
                      customRateOverride: false,
                      tuitionEur: getPlanPriceEur(prev.planType, prev.daysPerWeek, planRatesEur)
                    }))
                  }
                  className="text-[#0f172a] underline font-semibold cursor-pointer"
                >
                  Usar sugerido
                </button>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
            >
              Guardar Tenista
            </button>
          </form>
        </div>
      )}

      {/* Modal Editar Tenista */}
      {editingStudent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedStudent}
            className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#0f172a]">Editar Ficha</h3>
              <button type="button" onClick={() => setEditingStudent(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingStudent.name}
              onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={editingStudent.planType || 'Grupo de 4'}
                onChange={(e) => setEditingStudent({ ...editingStudent, planType: e.target.value })}
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value="Grupo de 6">Grupo de 6 personas</option>
                <option value="Grupo de 4">Grupo de 4 personas</option>
                <option value="Pareja (2 personas)">Pareja (2 personas)</option>
                <option value="Individual">Plan Individual</option>
              </select>
              <select
                value={editingStudent.daysPerWeek || 2}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    daysPerWeek: parseInt(e.target.value, 10) || 1
                  })
                }
                className="p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
              >
                <option value={1}>1 día / semana</option>
                <option value={2}>2 días / semana</option>
                <option value={3}>3 días / semana</option>
                <option value={4}>4 días / semana</option>
                <option value={5}>5 días / semana</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-600">
                Sugerido:{' '}
                <strong>
                  €{getPlanPriceEur(editingStudent.planType, editingStudent.daysPerWeek, planRatesEur)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  setEditingStudent({
                    ...editingStudent,
                    tuitionEur: getPlanPriceEur(
                      editingStudent.planType,
                      editingStudent.daysPerWeek,
                      planRatesEur
                    )
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold text-[11px] cursor-pointer"
              >
                Aplicar sugerido
              </button>
            </div>
            <input
              type="number"
              step="0.01"
              value={editingStudent.tuitionEur}
              onChange={(e) =>
                setEditingStudent({
                  ...editingStudent,
                  tuitionEur: Math.max(0, parseFloat(e.target.value) || 0)
                })
              }
              className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold"
              placeholder="Mensualidad personalizada (€)"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
            >
              Guardar Cambios
            </button>
          </form>
        </div>
      )}

      {/* Modal Mi Cuenta */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAccount}
            className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#0f172a]">Mi cuenta</h3>
              <button type="button" onClick={() => setShowAccountModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="password"
              placeholder="PIN actual"
              value={accountForm.currentPin}
              onChange={(e) => setAccountForm({ ...accountForm, currentPin: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <input
              type="text"
              placeholder="Nuevo usuario"
              value={accountForm.newUsername}
              onChange={(e) => setAccountForm({ ...accountForm, newUsername: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <input
              type="password"
              placeholder="Nuevo PIN (opcional)"
              value={accountForm.newPin}
              onChange={(e) => setAccountForm({ ...accountForm, newPin: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0f172a] text-[#fbbf24] font-extrabold cursor-pointer"
            >
              Actualizar Credenciales
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AcademiaGMCApp />
    </ErrorBoundary>
  );
}
