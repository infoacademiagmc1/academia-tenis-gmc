// ... existing code ...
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

// Tarifario base en EUR según Plan de Entrenamiento y Días por Semana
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
// ... existing code ...
  const [eurRate, setEurRate] = useState(65.5);
  const [usdRate, setUsdRate] = useState(58.2);
  const [planRatesEur, setPlanRatesEur] = useState(TRAINING_PLAN_RATES_EUR);
// ... existing code ...
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    phone: '',
    type: 'Tenis',
    level: 'Principiante',
    campus: 'Sede Parque El Retiro',
    planType: 'Grupo de 4',
    daysPerWeek: 2,
    tuitionEur: getPlanPriceEur('Grupo de 4', 2),
    tuitionPaid: false,
    notes: ''
  });
// ... existing code ...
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
      planType: newStudentForm.planType || 'Grupo de 4',
      daysPerWeek: parseInt(newStudentForm.daysPerWeek, 10) || 1,
      tuitionEur: parseFloat(newStudentForm.tuitionEur) || 0,
      tuitionPaid: Boolean(newStudentForm.tuitionPaid),
      notes: newStudentForm.notes.trim()
    };
    setStudents((prev) => [created, ...prev]);
    addAudit(
      currentSession.name,
      `Registró nuevo alumno (${created.type} - ${created.planType}, ${created.daysPerWeek}d/sem): ${created.name}`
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
      tuitionPaid: false,
      notes: ''
    });
    setShowAddStudentModal(false);
    notify(`${created.name} agregado con plan ${created.planType}`);
  };
// ... existing code ...
                            <div className="font-bold text-slate-900 text-sm">{s.name}</div>
                            <div className="text-[11px] text-slate-600">
                              {s.type} • {s.level} • {s.campus} • {s.phone}
                            </div>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              <span className="px-2 py-0.5 rounded-lg bg-[#0f172a] text-[#fbbf24] font-bold">
                                Plan: {s.planType || 'Grupo de 4'} • {s.daysPerWeek || 2} día(s)/sem
                              </span>
                              <span className={`px-2 py-0.5 rounded-lg font-bold ${s.tuitionPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                Mens.: €{s.tuitionEur} (Bs. {(s.tuitionEur * eurRate).toFixed(2)}) — {s.tuitionPaid ? 'Pagada' : 'Pendiente'}
                              </span>
                              <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-900 font-bold">
                                Tienda: ${storeDebt.toFixed(2)} (Bs. {(storeDebt * usdRate).toFixed(2)})
                              </span>
                            </div>
                          </div>
// ... existing code ...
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
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editingStudent.planType || 'Grupo de 4'}
                  onChange={(e) => {
                    const nextPlan = e.target.value;
                    const days = editingStudent.daysPerWeek || 2;
                    setEditingStudent({
                      ...editingStudent,
                      planType: nextPlan,
                      tuitionEur: getPlanPriceEur(nextPlan, days, planRatesEur)
                    });
                  }}
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value="Grupo de 6">Grupo de 6 personas</option>
                  <option value="Grupo de 4">Grupo de 4 personas</option>
                  <option value="Pareja (2 personas)">Pareja (2 personas)</option>
                  <option value="Individual">Plan Individual</option>
                </select>
                <select
                  value={editingStudent.daysPerWeek || 2}
                  onChange={(e) => {
                    const nextDays = parseInt(e.target.value, 10) || 1;
                    const plan = editingStudent.planType || 'Grupo de 4';
                    setEditingStudent({
                      ...editingStudent,
                      daysPerWeek: nextDays,
                      tuitionEur: getPlanPriceEur(plan, nextDays, planRatesEur)
                    });
                  }}
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-semibold"
                >
                  <option value={1}>1 día / semana</option>
                  <option value={2}>2 días / semana</option>
                  <option value={3}>3 días / semana</option>
                  <option value={4}>4 días / semana</option>
                  <option value={5}>5 días / semana</option>
                </select>
              </div>
              <input type="number" value={editingStudent.tuitionEur} onChange={(e) => setEditingStudent({ ...editingStudent, tuitionEur: parseFloat(e.target.value) || 0 })} className="w-full p-2 rounded-xl border border-slate-300" />
            </div>
// ... existing code ...
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStudentForm.planType}
                  onChange={(e) => {
                    const nextPlan = e.target.value;
                    setNewStudentForm((prev) => ({
                      ...prev,
                      planType: nextPlan,
                      tuitionEur: getPlanPriceEur(nextPlan, prev.daysPerWeek, planRatesEur)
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
                      tuitionEur: getPlanPriceEur(prev.planType, nextDays, planRatesEur)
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
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, tuitionEur: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
              </div>
// ... existing code ...
