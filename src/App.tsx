/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Plus, 
  ArrowLeftRight,
  X,
  Printer,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isWithinInterval, parseISO } from 'date-fns';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  BNCC_SUBJECTS, 
  SCHOOL_CLASSES, 
  BIMESTERS, 
  type Subject, 
  type Student, 
  type Grade, 
  type Occurrence,
  type SystemSettings
} from './types';

import { PasswordModal } from './components/PasswordModal';
import { Sidebar } from './components/Sidebar';
import { SubjectCard } from './components/SubjectCard';
import { GradeTable } from './components/GradeTable';
import { StudentManager } from './components/StudentManager';
import { StatsDashboard } from './components/StatsDashboard';
import { AdminPanel } from './components/AdminPanel';
import { OccurrenceManager } from './components/OccurrenceManager';
import { CouncilManager } from './components/CouncilManager';
import { ReportManager } from './components/ReportManager';

export default function App() {
  // State
  const [activeTab, setActiveTab] = useState<'home' | 'stats' | 'reports' | 'occurrences' | 'council' | 'admin'>('home');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedBimester, setSelectedBimester] = useState<number>(1);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [settings, setSettings] = useState<SystemSettings>({
    passingGrade: 6.0,
    globalPassingGrade: 6.0,
    finalExamTarget: 12.0,
    finalPassingGrade: 5.0,
    masterPassword: '3534'
  });
  
  // Modals
  const [passwordModal, setPasswordModal] = useState<{
    isOpen: boolean;
    onConfirm: () => void;
    title?: string;
    correctPassword: string;
  }>({ isOpen: false, onConfirm: () => {}, correctPassword: '' });

  const [newSubjectModal, setNewSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [adminAuth, setAdminAuth] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'info'
  });

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setSelectedSubject(null);
    setSelectedClass(null);
  };

  // Persistence
  useEffect(() => {
    const savedSubjects = localStorage.getItem('sge_subjects');
    const savedStudents = localStorage.getItem('sge_students');
    const savedSettings = localStorage.getItem('sge_settings');
    if (savedSubjects) setSubjects(JSON.parse(savedSubjects));
    if (savedStudents) setStudents(JSON.parse(savedStudents));
    if (savedSettings) setSettings(JSON.parse(savedSettings));
  }, []);

  useEffect(() => {
    localStorage.setItem('sge_subjects', JSON.stringify(subjects));
    localStorage.setItem('sge_students', JSON.stringify(students));
    localStorage.setItem('sge_settings', JSON.stringify(settings));
  }, [subjects, students, settings]);

  // Helpers
  const calculateBimesterMedia = (grade: Grade | undefined) => {
    if (!grade) return 0;
    const avs = [
      Math.max(grade.av1 || 0, grade.rec1 || 0),
      Math.max(grade.av2 || 0, grade.rec2 || 0),
      Math.max(grade.av3 || 0, grade.rec3 || 0)
    ];
    const count = avs.filter(v => v > 0).length || 1;
    return avs.reduce((a, b) => a + b, 0) / count;
  };

  const calculateGlobalMedia = (student: Student, subjectId: string) => {
    const subjectGrades = student.grades[subjectId];
    if (!subjectGrades) return 0;
    let total = 0;
    let count = 0;
    for (let i = 1; i <= 4; i++) {
      const m = calculateBimesterMedia(subjectGrades[i]);
      if (m > 0) {
        total += m;
        count++;
      }
    }
    return count > 0 ? total / count : 0;
  };

  const isCurrentBimester = (bimesterId: number) => {
    const b = BIMESTERS.find(x => x.id === bimesterId);
    if (!b) return false;
    return isWithinInterval(new Date(), {
      start: parseISO(b.start),
      end: parseISO(b.end)
    });
  };

  // --- Handlers ---

  const handleCreateSubject = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const classes = formData.getAll('classes') as string[];
    const isAll = classes.includes('all');
    
    const subjectData = {
      name: (formData.get('name') as string).toUpperCase(),
      professor: formData.get('professor') as string,
      classes: isAll ? SCHOOL_CLASSES : classes,
      password: formData.get('password') as string,
    };

    if (editingSubject) {
      setSubjects(prev => prev.map(s => s.id === editingSubject.id ? { ...s, ...subjectData } : s));
    } else {
      const newSubject: Subject = {
        id: crypto.randomUUID(),
        ...subjectData
      };
      setSubjects([...subjects, newSubject]);
    }
    
    setNewSubjectModal(false);
    setEditingSubject(null);
  };

  const handleDeleteSubject = (subjectId: string) => {
    setSubjects(prev => prev.filter(s => s.id !== subjectId));
  };

  const handleAddStudentBulk = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const className = formData.get('class') as string;
    const namesText = formData.get('names') as string;
    
    if (!namesText || !className) return;

    const names = namesText
      .split('\n')
      .map(n => n.trim())
      .filter(n => n.length > 0);

    const newStudents: Student[] = names.map(name => ({
      id: crypto.randomUUID(),
      name: name.toUpperCase(),
      class: className,
      grades: {},
      occurrences: []
    }));

    setStudents(prev => [...prev, ...newStudents]);
    e.currentTarget.reset();
  };

  const updateGrade = (studentId: string, subjectId: string, bimesterId: number, field: keyof Grade, value: number) => {
    setStudents(prev => prev.map(s => {
      if (s.id !== studentId) return s;
      const newGrades = { ...s.grades };
      if (!newGrades[subjectId]) newGrades[subjectId] = {};
      if (!newGrades[subjectId][bimesterId]) newGrades[subjectId][bimesterId] = { av1: null, rec1: null, av2: null, rec2: null, av3: null, rec3: null };
      
      newGrades[subjectId][bimesterId] = {
        ...newGrades[subjectId][bimesterId],
        [field]: value
      };
      
      return { ...s, grades: newGrades };
    }));
  };

  const updateFinalExam = (studentId: string, subjectId: string, value: number) => {
    setStudents(prev => prev.map(s => {
      if (s.id !== studentId) return s;
      const newGrades = { ...s.grades };
      if (!newGrades[subjectId]) newGrades[subjectId] = {};
      newGrades[subjectId].finalExam = value;
      return { ...s, grades: newGrades };
    }));
  };

  const generateReportCard = (studentIds: string[], school: string = 'ECIT DR. JOSÉ DUARTE FILHO', tutor: string = '') => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    studentIds.forEach((id, index) => {
      const student = students.find(s => s.id === id);
      if (!student) return;
      if (index > 0) doc.addPage();

      // Header
      doc.setFillColor(248, 250, 252);
      doc.rect(0, 0, pageWidth, 40, 'F');
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(school.toUpperCase(), pageWidth / 2, 15, { align: 'center' });
      doc.setFontSize(12);
      doc.text("BOLETIM DE DESEMPENHO ESCOLAR", pageWidth / 2, 25, { align: 'center' });
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.5);
      doc.line(20, 32, pageWidth - 20, 32);

      // Student Info
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text("ESTUDANTE:", 20, 45);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.text(student.name, 45, 45);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text("SÉRIE/TURMA:", 20, 52);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.text(student.class, 50, 52);

      if (tutor) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text("TUTOR(A):", 120, 52);
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'bold');
        doc.text(tutor.toUpperCase(), 140, 52);
      }

      const tableData = subjects.map(sub => {
        const grades = student.grades[sub.id] || {};
        const m1 = calculateBimesterMedia(grades[1]);
        const m2 = calculateBimesterMedia(grades[2]);
        const m3 = calculateBimesterMedia(grades[3]);
        const m4 = calculateBimesterMedia(grades[4]);
        const global = calculateGlobalMedia(student, sub.id);
        const finalExam = grades.finalExam;
        
        let situation = '-';
        if (global >= settings.globalPassingGrade) situation = 'APROVADO';
        else if (finalExam !== undefined && finalExam !== null) {
          situation = ((global + finalExam) / 2) >= settings.globalPassingGrade ? 'APROVADO' : 'REPROVADO';
        } else if (global > 0) situation = 'EM REC.';

        return [
          sub.name,
          m1 > 0 ? m1.toFixed(1) : '-',
          m2 > 0 ? m2.toFixed(1) : '-',
          m3 > 0 ? m3.toFixed(1) : '-',
          m4 > 0 ? m4.toFixed(1) : '-',
          global > 0 ? global.toFixed(1) : '-',
          finalExam !== undefined && finalExam !== null ? finalExam.toFixed(1) : '-',
          situation
        ];
      });

      autoTable(doc, {
        startY: 65,
        head: [['Disciplina', '1ºB', '2ºB', '3ºB', '4ºB', 'Média', 'Final', 'Situação']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold', halign: 'center' },
        columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center', fontStyle: 'bold' }, 6: { halign: 'center' }, 7: { halign: 'center', fontStyle: 'bold' } },
        styles: { fontSize: 8, cellPadding: 3 }
      });

      // Occurrences Section
      let currentY = (doc as any).lastAutoTable.finalY + 15;
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text("OCORRÊNCIAS REGISTRADAS", 20, currentY);
      
      doc.setDrawColor(226, 232, 240);
      doc.line(20, currentY + 2, pageWidth - 20, currentY + 2);
      
      currentY += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      
      if (student.occurrences && student.occurrences.length > 0) {
        student.occurrences.forEach(occ => {
          const text = `[${occ.date}] [Prof: ${occ.professor}] Ocorrência: ${occ.description}`;
          const splitText = doc.splitTextToSize(text, pageWidth - 40);
          
          if (currentY + (splitText.length * 4) > 260) {
            doc.addPage();
            currentY = 20;
          }
          
          doc.text(splitText, 20, currentY);
          currentY += (splitText.length * 5);
        });
      } else {
        doc.setTextColor(150, 150, 150);
        doc.text("Nenhuma ocorrência registrada até o momento.", 20, currentY);
      }

      const finalY = 270;
      doc.setDrawColor(200, 200, 200);
      doc.line(60, finalY, 150, finalY);
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text("Assinatura do Tutor(a) / Responsável", pageWidth / 2, finalY + 5, { align: 'center' });
    });
    doc.save(`Boletins_SGE.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-gray-900">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        isSidebarOpen={isSidebarOpen} 
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + (selectedSubject?.id || '')}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {selectedSubject ? (
              <div className="p-8">
                <button 
                  onClick={() => { setSelectedSubject(null); setSelectedClass(null); }}
                  className="flex items-center gap-2 text-indigo-600 font-bold mb-6 hover:translate-x-[-4px] transition-transform"
                >
                  <ArrowLeftRight size={20} className="rotate-180" />
                  Voltar para Disciplinas
                </button>
                <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 mb-8">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                        <BookOpen size={40} />
                      </div>
                      <div>
                        <h1 className="text-4xl font-black text-gray-900">{selectedSubject.name}</h1>
                        <p className="text-gray-500 text-lg">Professor: <span className="font-bold text-gray-700">{selectedSubject.professor}</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-10">
                    <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">Turmas Vinculadas</h3>
                    <div className="flex flex-wrap gap-3">
                      {selectedSubject.classes.map(className => (
                        <div key={className} className="relative group">
                          <button
                            onClick={() => setSelectedClass(className)}
                            className={`px-8 py-4 rounded-2xl font-black text-xl transition-all shadow-sm border-2 ${selectedClass === className ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-gray-100 text-gray-600"}`}
                          >
                            {className}
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setPasswordModal({
                                isOpen: true,
                                correctPassword: selectedSubject.password,
                                title: `Excluir Turma ${className}`,
                                onConfirm: () => {
                                  setSubjects(subjects.map(s => s.id === selectedSubject.id ? { ...s, classes: s.classes.filter(c => c !== className) } : s));
                                  if (selectedClass === className) setSelectedClass(null);
                                  setPasswordModal(prev => ({ ...prev, isOpen: false }));
                                }
                              });
                            }}
                            className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {selectedClass && (
                  <GradeTable 
                    students={students}
                    selectedSubject={selectedSubject}
                    selectedClass={selectedClass}
                    selectedBimester={selectedBimester}
                    setSelectedBimester={setSelectedBimester}
                    updateGrade={updateGrade}
                    updateFinalExam={updateFinalExam}
                    calculateBimesterMedia={calculateBimesterMedia}
                    calculateGlobalMedia={calculateGlobalMedia}
                    isCurrentBimester={isCurrentBimester}
                    exportPDF={() => generateReportCard(students.filter(s => s.class === selectedClass).map(s => s.id))}
                    settings={settings}
                  />
                )}
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <div className="p-8">
                    <div className="flex justify-between items-center mb-10">
                      <div>
                        <h1 className="text-4xl font-black text-gray-900 tracking-tight">DISCIPLINAS</h1>
                        <p className="text-gray-500 font-medium">Gestão de turmas e lançamento de notas</p>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        animate={{ 
                          boxShadow: ["0 0 0 0 rgba(79, 70, 229, 0)", "0 0 0 10px rgba(79, 70, 229, 0.1)", "0 0 0 0 rgba(79, 70, 229, 0)"] 
                        }}
                        transition={{ 
                          repeat: Infinity, 
                          duration: 2,
                          ease: "easeInOut"
                        }}
                        onClick={() => {
                          setEditingSubject(null);
                          setNewSubjectModal(true);
                        }}
                        className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all"
                      >
                        <Plus size={20} strokeWidth={3} />
                        Nova Disciplina
                      </motion.button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                      {subjects.map(subject => (
                        <div key={subject.id}>
                          <SubjectCard 
                            subject={subject} 
                            onClick={() => {
                              setPasswordModal({
                                isOpen: true,
                                correctPassword: subject.password,
                                title: `Acesso: ${subject.name}`,
                                onConfirm: () => {
                                  setSelectedSubject(subject);
                                  setPasswordModal(prev => ({ ...prev, isOpen: false }));
                                }
                              });
                            }} 
                            onEdit={(e) => {
                              e.stopPropagation();
                              setPasswordModal({
                                isOpen: true,
                                title: `Editar ${subject.name}`,
                                correctPassword: subject.password,
                                onConfirm: () => {
                                  setEditingSubject(subject);
                                  setNewSubjectModal(true);
                                  setPasswordModal(prev => ({ ...prev, isOpen: false }));
                                }
                              });
                            }}
                            onDelete={(e) => {
                              e.stopPropagation();
                              setPasswordModal({
                                isOpen: true,
                                title: `Excluir ${subject.name}`,
                                correctPassword: subject.password,
                                onConfirm: () => {
                                  handleDeleteSubject(subject.id);
                                  setPasswordModal(prev => ({ ...prev, isOpen: false }));
                                }
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {activeTab === 'occurrences' && (
                  <OccurrenceManager 
                    students={students} 
                    setStudents={setStudents} 
                    subjects={subjects} 
                    onOpenPasswordModal={(title, password, onConfirm) => {
                      setPasswordModal({ isOpen: true, correctPassword: password, title, onConfirm: () => { onConfirm(); setPasswordModal(prev => ({ ...prev, isOpen: false })); } });
                    }}
                    onConfirm={(title, message, onConfirm) => {
                      setConfirmModal({ isOpen: true, title, message, onConfirm, type: 'danger' });
                    }}
                  />
                )}
                {activeTab === 'council' && (
                  <CouncilManager 
                    students={students} 
                    setStudents={setStudents} 
                    subjects={subjects} 
                    calculateGlobalMedia={calculateGlobalMedia} 
                    settings={settings}
                  />
                )}
                {activeTab === 'stats' && (
                  <StatsDashboard 
                    students={students} 
                    subjects={subjects} 
                    calculateGlobalMedia={calculateGlobalMedia} 
                    calculateBimesterMedia={calculateBimesterMedia}
                    settings={settings}
                  />
                )}
                {activeTab === 'admin' && (
                  <AdminPanel 
                    subjects={subjects} 
                    students={students} 
                    setSubjects={setSubjects} 
                    setStudents={setStudents} 
                    onAddBulk={handleAddStudentBulk}
                    adminAuth={adminAuth} 
                    setAdminAuth={setAdminAuth} 
                    settings={settings}
                    setSettings={setSettings}
                    onConfirm={(title, message, onConfirm) => {
                      setConfirmModal({ isOpen: true, title, message, onConfirm, type: 'danger' });
                    }}
                  />
                )}
                {activeTab === 'reports' && (
                  <ReportManager 
                    students={students}
                    subjects={subjects}
                    calculateBimesterMedia={calculateBimesterMedia}
                    calculateGlobalMedia={calculateGlobalMedia}
                    settings={settings}
                  />
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <PasswordModal 
        isOpen={passwordModal.isOpen}
        onClose={() => setPasswordModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={passwordModal.onConfirm}
        title={passwordModal.title}
        correctPassword={passwordModal.correctPassword}
      />

      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-gray-100"
          >
            <div className={`flex items-center gap-3 mb-4 ${confirmModal.type === 'danger' ? 'text-red-600' : 'text-amber-600'}`}>
              <AlertCircle size={24} />
              <h3 className="text-xl font-bold">{confirmModal.title}</h3>
            </div>
            <p className="text-gray-600 mb-6">{confirmModal.message}</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 py-3 px-4 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                }}
                className={`flex-1 py-3 px-4 rounded-xl text-white font-bold transition-colors shadow-lg ${
                  confirmModal.type === 'danger' ? 'bg-red-600 hover:bg-red-700 shadow-red-100' : 'bg-amber-600 hover:bg-amber-700 shadow-amber-100'
                }`}
              >
                Confirmar
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {newSubjectModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden relative"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-blue-900" />
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-black text-gray-900 leading-tight">
                  {editingSubject ? 'EDITAR DISCIPLINA' : 'NOVA DISCIPLINA'}
                </h3>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em]">
                  {editingSubject ? 'Atualização de Matéria' : 'Cadastro de Matéria'}
                </p>
              </div>
              <button 
                onClick={() => {
                  setNewSubjectModal(false);
                  setEditingSubject(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
              >
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleCreateSubject} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest ml-1">Matéria</label>
                <input 
                  name="name" 
                  list="subjects-list"
                  required 
                  defaultValue={editingSubject?.name || ""}
                  placeholder="DIGITE OU SELECIONE A DISCIPLINA"
                  className="w-full p-3.5 rounded-2xl border-2 border-blue-100 bg-blue-50/30 focus:border-blue-900 focus:bg-white focus:outline-none font-bold uppercase transition-all text-sm"
                />
                <datalist id="subjects-list">
                  {BNCC_SUBJECTS.map(s => <option key={s} value={s} />)}
                </datalist>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest ml-1">Professor Responsável</label>
                <input 
                  name="professor" 
                  required 
                  defaultValue={editingSubject?.professor}
                  placeholder="NOME DO PROFESSOR" 
                  className="w-full p-3.5 rounded-2xl border-2 border-blue-100 bg-blue-50/30 focus:border-blue-900 focus:bg-white focus:outline-none font-bold transition-all placeholder:text-blue-200 text-sm" 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest ml-1">Senha de Acesso (4 dígitos)</label>
                <input 
                  name="password" 
                  type="password" 
                  maxLength={4} 
                  required 
                  defaultValue={editingSubject?.password}
                  placeholder="0000" 
                  className="w-full p-3.5 rounded-2xl border-2 border-blue-100 bg-blue-50/30 focus:border-blue-900 focus:bg-white focus:outline-none font-black text-center tracking-[1em] transition-all placeholder:text-blue-200 text-sm" 
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest">Turmas Vinculadas</label>
                  <label className="flex items-center gap-2 text-[10px] font-black text-blue-900 uppercase tracking-widest cursor-pointer hover:opacity-80">
                    <input 
                      type="checkbox" 
                      onChange={(e) => {
                        const checkboxes = document.querySelectorAll<HTMLInputElement>('input[name="classes"]');
                        checkboxes.forEach(cb => cb.checked = e.target.checked);
                      }}
                      className="w-3 h-3 rounded border-gray-300 text-blue-900 focus:ring-blue-900"
                    />
                    Todas
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-1.5 max-h-24 overflow-y-auto p-2 bg-blue-50/20 rounded-2xl border border-blue-100/50">
                  {SCHOOL_CLASSES.map(c => (
                    <label key={c} className="flex items-center gap-2 p-2 border border-white bg-white rounded-xl cursor-pointer hover:bg-blue-50 transition-colors shadow-sm">
                      <input 
                        type="checkbox" 
                        name="classes" 
                        value={c} 
                        defaultChecked={editingSubject?.classes.includes(c)}
                        className="w-3.5 h-3.5 rounded border-gray-300 text-blue-900 focus:ring-blue-900" 
                      />
                      <span className="text-[10px] font-black text-gray-600">{c}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full py-3.5 bg-blue-900 text-white rounded-2xl font-black shadow-xl hover:bg-blue-950 transition-all active:scale-[0.98] mt-1 tracking-widest text-xs"
              >
                {editingSubject ? 'SALVAR ALTERAÇÕES' : 'CRIAR DISCIPLINA'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
