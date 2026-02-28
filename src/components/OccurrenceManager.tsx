import React, { useState } from 'react';
import { AlertCircle, Edit2, Trash2, X } from 'lucide-react';
import { format } from 'date-fns';
import { Student, Subject, Occurrence, SCHOOL_CLASSES } from '../types';

interface OccurrenceManagerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  subjects: Subject[];
  onOpenPasswordModal: (title: string, password: string, onConfirm: () => void) => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

export const OccurrenceManager = ({ 
  students, 
  setStudents, 
  subjects, 
  onOpenPasswordModal,
  onConfirm
}: OccurrenceManagerProps) => {
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [editingOccurrence, setEditingOccurrence] = useState<(Occurrence & { studentId: string }) | null>(null);

  const handleAddOccurrence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const studentId = formData.get('studentId') as string;
    const subjectId = formData.get('subjectId') as string;
    const subject = subjects.find(s => s.id === subjectId);
    
    if (!subject) return;

    onOpenPasswordModal("Senha da Disciplina", subject.password, () => {
      const newOcc: Occurrence = {
        id: crypto.randomUUID(),
        date: format(new Date(), 'dd/MM/yyyy HH:mm'),
        professor: formData.get('professor') as string,
        subjectId,
        description: formData.get('description') as string
      };
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, occurrences: [...s.occurrences, newOcc] } : s));
      (e.target as HTMLFormElement).reset();
      setSelectedClass('');
    });
  };

  const handleUpdateOccurrence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingOccurrence) return;

    const formData = new FormData(e.currentTarget);
    const subjectId = editingOccurrence.subjectId;
    const subject = subjects.find(s => s.id === subjectId);
    
    if (!subject) return;

    onOpenPasswordModal("Senha da Disciplina", subject.password, () => {
      const updatedOcc: Occurrence = {
        ...editingOccurrence,
        professor: formData.get('professor') as string,
        description: formData.get('description') as string
      };

      setStudents(prev => prev.map(s => 
        s.id === editingOccurrence.studentId 
          ? { ...s, occurrences: s.occurrences.map(o => o.id === updatedOcc.id ? updatedOcc : o) } 
          : s
      ));
      setEditingOccurrence(null);
    });
  };

  const handleDeleteOccurrence = (studentId: string, occurrenceId: string, subjectId: string) => {
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;

    onConfirm(
      "Excluir Ocorrência",
      "Tem certeza que deseja excluir esta ocorrência? Esta ação requer a senha da disciplina.",
      () => {
        onOpenPasswordModal("Senha da Disciplina", subject.password, () => {
          setStudents(prev => prev.map(s => 
            s.id === studentId 
              ? { ...s, occurrences: s.occurrences.filter(o => o.id !== occurrenceId) } 
              : s
          ));
        });
      }
    );
  };

  const [historyFilter, setHistoryFilter] = useState<string>('');

  const filteredStudents = selectedClass 
    ? students.filter(s => s.class === selectedClass)
    : students;

  const allOccurrences = students.flatMap(s => 
    s.occurrences.map(o => ({ ...o, studentId: s.id, studentName: s.name, studentClass: s.class }))
  ).filter(occ => !historyFilter || occ.studentClass === historyFilter)
   .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900">OCORRÊNCIAS</h1>
          <p className="text-gray-500">Registro de comportamento e eventos disciplinares</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <AlertCircle className="text-indigo-600" />
                {editingOccurrence ? 'Editar Ocorrência' : 'Nova Ocorrência'}
              </h3>
              {editingOccurrence && (
                <button 
                  onClick={() => setEditingOccurrence(null)}
                  className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
                >
                  <X size={20} />
                </button>
              )}
            </div>
            
            <form onSubmit={editingOccurrence ? handleUpdateOccurrence : handleAddOccurrence} className="space-y-4">
              {!editingOccurrence && (
                <>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Turma</label>
                    <select 
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm"
                    >
                      <option value="">Todas as Turmas</option>
                      {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Estudante</label>
                    <select name="studentId" required className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm">
                      <option value="">Selecionar Estudante</option>
                      {filteredStudents.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Disciplina</label>
                    <select name="subjectId" required className="w-full p-3.5 rounded-2xl border-2 border-gray-100 bg-gray-50/30 focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-sm">
                      {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </>
              )}
              
              {editingOccurrence && (
                <div className="p-4 bg-indigo-50 rounded-2xl mb-4">
                  <p className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-1">Editando para:</p>
                  <p className="font-bold text-gray-900">{editingOccurrence.studentName}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {subjects.find(s => s.id === editingOccurrence.subjectId)?.name}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2">Professor</label>
                <input 
                  name="professor" 
                  required 
                  defaultValue={editingOccurrence?.professor || ''}
                  key={editingOccurrence?.id || 'new'}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-medium" 
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-600 mb-2">Descrição</label>
                <textarea 
                  name="description" 
                  required 
                  rows={4} 
                  defaultValue={editingOccurrence?.description || ''}
                  key={editingOccurrence?.id || 'new-desc'}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-medium resize-none" 
                />
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                {editingOccurrence ? 'Salvar Alterações' : 'Registrar Ocorrência'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold">Histórico de Ocorrências</h3>
              <select 
                value={historyFilter}
                onChange={(e) => setHistoryFilter(e.target.value)}
                className="p-2 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold text-xs"
              >
                <option value="">Todas as Turmas</option>
                {SCHOOL_CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="divide-y divide-gray-100">
              {allOccurrences.map(occ => (
                <div key={occ.id} className="p-6 hover:bg-gray-50 transition-colors group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">{occ.date}</span>
                      <h4 className="font-bold text-lg">{occ.studentName} <span className="text-gray-400 font-medium">({occ.studentClass})</span></h4>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        {subjects.find(s => s.id === occ.subjectId)?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500">Prof. {occ.professor}</span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setEditingOccurrence(occ)}
                          className="p-2 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteOccurrence(occ.studentId, occ.id, occ.subjectId)}
                          className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="text-gray-600">{occ.description}</p>
                </div>
              ))}
              {allOccurrences.length === 0 && (
                <div className="py-20 text-center text-gray-400">Nenhuma ocorrência registrada.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
