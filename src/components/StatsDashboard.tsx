import React, { useState } from 'react';
import { Users, AlertCircle, GraduationCap, Search, Target, BookOpen, Download, X } from 'lucide-react';
import { Student, Subject, KNOWLEDGE_AREAS, cn, BIMESTERS, SystemSettings } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface StatsDashboardProps {
  students: Student[];
  subjects: Subject[];
  calculateGlobalMedia: (s: Student, subId: string) => number;
  calculateBimesterMedia: (g: any) => number;
  settings: SystemSettings;
}

export const StatsDashboard = ({ students, subjects, calculateGlobalMedia, calculateBimesterMedia, settings }: StatsDashboardProps) => {
  const [search, setSearch] = useState('');
  const [searchStudent, setSearchStudent] = useState('');
  const [searchClass, setSearchClass] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | 'all'>('all');
  const [view, setView] = useState<'stats' | 'overview'>('stats');
  const [selectedCategory, setSelectedCategory] = useState<{
    title: string;
    students: Student[];
    color: string;
  } | null>(null);

  const totalStudents = students.length;
  
  const getPercentage = (count: number) => {
    if (totalStudents === 0) return '0%';
    return `${((count / totalStudents) * 100).toFixed(1)}%`;
  };

  const belowSixStudents = students.filter(s => {
    return subjects.some(sub => {
      const media = calculateGlobalMedia(s, sub.id);
      return media < settings.globalPassingGrade && media > 0;
    });
  });

  const midRangeStudents = students.filter(s => {
    const medias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
    return medias.length > 0 && medias.some(m => m >= settings.globalPassingGrade && m <= 8);
  });

  const highPerformersStudents = students.filter(s => {
    const medias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
    return medias.length > 0 && medias.every(m => m >= 8);
  });

  const frequentRecoveryStudents = students.filter(s => {
    return Object.values(s.grades).some(subjectGrades => {
      return Object.entries(subjectGrades).some(([key, bimesterGrade]) => {
        if (key === 'finalExam') return false;
        const g = bimesterGrade as any;
        return (g.av1 !== null && g.av1 <= settings.passingGrade) ||
               (g.av2 !== null && g.av2 <= settings.passingGrade) ||
               (g.av3 !== null && g.av3 <= settings.passingGrade);
      });
    });
  });

  const belowSix = belowSixStudents.length;
  const midRange = midRangeStudents.length;
  const highPerformers = highPerformersStudents.length;
  const frequentRecovery = frequentRecoveryStudents.length;

  const filteredSubjects = subjects.filter(sub => {
    const matchesSearch = sub.name.toLowerCase().includes(search.toLowerCase());
    if (selectedArea === 'all') return matchesSearch;
    const areaSubjects = KNOWLEDGE_AREAS[selectedArea as keyof typeof KNOWLEDGE_AREAS] || [];
    return matchesSearch && areaSubjects.includes(sub.name);
  });
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchStudent.toLowerCase()) &&
    s.class.toLowerCase().includes(searchClass.toLowerCase())
  );

  const exportGeneralReport = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    doc.text("RELATÓRIO GERAL DE DESEMPENHO - ECIT DR. JOSÉ DUARTE FILHO", 148, 15, { align: 'center' });
    
    const head = [['Estudante', 'Turma', ...subjects.map(s => s.name), 'Média Geral']];
    const body = students.map(s => {
      const medias = subjects.map(sub => calculateGlobalMedia(s, sub.id));
      const validMedias = medias.filter(m => m > 0);
      const overallAvg = validMedias.length > 0 
        ? (validMedias.reduce((a, b) => a + b, 0) / validMedias.length).toFixed(1)
        : '-';
      
      return [
        s.name,
        s.class,
        ...medias.map(m => m > 0 ? m.toFixed(1) : '-'),
        overallAvg
      ];
    });

    autoTable(doc, {
      startY: 25,
      head: head,
      body: body,
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    });

    doc.save(`Relatorio_Geral_SGE.pdf`);
  };

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">DESEMPENHO</h1>
          <p className="text-gray-500">Análise estatística e visão geral dos estudantes</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportGeneralReport}
            className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 text-sm"
          >
            <Download size={18} />
            Relatório Geral PDF
          </button>
          <div className="flex bg-gray-100 p-1 rounded-2xl">
            <button 
              onClick={() => setView('stats')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-bold text-sm transition-all",
                view === 'stats' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              Estatísticas
            </button>
            <button 
              onClick={() => setView('overview')}
              className={cn(
                "px-6 py-2.5 rounded-xl font-bold text-sm transition-all",
                view === 'overview' ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              Visão Geral
            </button>
          </div>
        </div>
      </div>
      
      {view === 'stats' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
            <button 
              onClick={() => setSelectedCategory({ title: 'Todos os Alunos', students, color: 'indigo' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-indigo-200 transition-all hover:shadow-md group"
            >
              <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Users size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Total de Alunos</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1">{totalStudents}</h2>
                <span className="text-xs font-bold text-gray-400">100%</span>
              </div>
            </button>
            
            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos Abaixo da Média', students: belowSixStudents, color: 'red' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-red-200 transition-all hover:shadow-md group"
            >
              <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertCircle size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Abaixo de {settings.globalPassingGrade.toFixed(1)}</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-red-600">{belowSix}</h2>
                <span className="text-xs font-bold text-red-400">{getPercentage(belowSix)}</span>
              </div>
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos em Recuperação Frequente', students: frequentRecoveryStudents, color: 'orange' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-orange-200 transition-all hover:shadow-md group"
            >
              <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertCircle size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Em Recuperação</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-orange-600">{frequentRecovery}</h2>
                <span className="text-xs font-bold text-orange-400">{getPercentage(frequentRecovery)}</span>
              </div>
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos Regulares', students: midRangeStudents, color: 'amber' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-amber-200 transition-all hover:shadow-md group"
            >
              <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Target size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Regular ({settings.globalPassingGrade.toFixed(1)} - 8.0)</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-amber-600">{midRange}</h2>
                <span className="text-xs font-bold text-amber-400">{getPercentage(midRange)}</span>
              </div>
            </button>

            <button 
              onClick={() => setSelectedCategory({ title: 'Alunos de Alto Desempenho (8+)', students: highPerformersStudents, color: 'emerald' })}
              className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-left hover:border-emerald-200 transition-all hover:shadow-md group"
            >
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <GraduationCap size={20} />
              </div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">Alto Desempenho (8+)</p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-black mt-1 text-emerald-600">{highPerformers}</h2>
                <span className="text-xs font-bold text-emerald-400">{getPercentage(highPerformers)}</span>
              </div>
            </button>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <h3 className="text-xl font-bold">Desempenho por Área e Disciplina</h3>
              <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="px-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm shadow-sm"
                >
                  <option value="all">Todas as Áreas</option>
                  {Object.keys(KNOWLEDGE_AREAS).map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Filtrar disciplinas..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
                  />
                </div>
              </div>
            </div>
            
            <div className="space-y-10">
              {Object.entries(KNOWLEDGE_AREAS).map(([area, areaSubjects]) => {
                const areaSubjectsInApp = filteredSubjects.filter(s => areaSubjects.includes(s.name));
                if (areaSubjectsInApp.length === 0) return null;

                return (
                  <div key={area} className="space-y-4">
                    <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                      <BookOpen size={16} className="text-indigo-600" />
                      <h4 className="font-black text-gray-900 text-sm tracking-widest">{area}</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {areaSubjectsInApp.map(sub => {
                        const studentGrades = students.map(s => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                        const avg = studentGrades.length > 0 
                          ? studentGrades.reduce((acc, val) => acc + val, 0) / studentGrades.length 
                          : 0;
                        
                        return (
                          <div key={sub.id} className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                            <div className="flex justify-between text-xs font-bold mb-2">
                              <span className="text-gray-700">{sub.name}</span>
                              <span className={avg >= 6 ? "text-emerald-600" : "text-red-600"}>
                                Média: {avg.toFixed(1)}
                              </span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full transition-all duration-500",
                                  avg >= 8 ? "bg-emerald-500" : avg >= 6 ? "bg-indigo-500" : "bg-red-500"
                                )} 
                                style={{ width: `${avg * 10}%` }} 
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Pesquisar estudante..." 
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
              />
            </div>
            <div className="relative w-full md:w-48">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Turma..." 
                value={searchClass}
                onChange={(e) => setSearchClass(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm" 
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 border-b sticky left-0 bg-gray-50 z-10">Estudante / Turma</th>
                  {subjects.map(sub => (
                    <th key={sub.id} className="px-4 py-4 border-b text-center min-w-[120px]">{sub.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map(student => (
                  <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 sticky left-0 bg-white z-10 border-r border-gray-50">
                      <div className="font-bold text-gray-900">{student.name}</div>
                      <div className="text-[10px] text-gray-400 font-black uppercase">{student.class}</div>
                    </td>
                    {subjects.map(sub => {
                      const media = calculateGlobalMedia(student, sub.id);
                      return (
                        <td key={sub.id} className="px-4 py-4 text-center">
                          <span className={cn(
                            "font-bold",
                            media >= settings.globalPassingGrade ? "text-emerald-600" : media > 0 ? "text-red-600" : "text-gray-300"
                          )}>
                            {media > 0 ? media.toFixed(1) : '-'}
                          </span>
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

      {/* Modal de Estudantes por Categoria */}
      {selectedCategory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] p-8 w-full max-w-2xl shadow-2xl border border-gray-100 overflow-hidden relative max-h-[80vh] flex flex-col">
            <div className={`absolute top-0 left-0 w-full h-2 bg-${selectedCategory.color}-600`} />
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-black text-gray-900 leading-tight">
                  {selectedCategory.title}
                </h3>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em]">
                  {selectedCategory.students.length} Estudantes Encontrados
                </p>
              </div>
              <button 
                onClick={() => setSelectedCategory(null)}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedCategory.students.map(s => (
                  <div key={s.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                    <div>
                      <div className="font-bold text-gray-900">{s.name}</div>
                      <div className="text-[10px] text-gray-400 font-black uppercase">{s.class}</div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-black text-gray-400 uppercase">Média Geral</span>
                      <span className={cn(
                        "font-black",
                        (() => {
                          const validMedias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                          const avg = validMedias.length > 0 ? validMedias.reduce((a, b) => a + b, 0) / validMedias.length : 0;
                          return avg >= settings.globalPassingGrade ? "text-emerald-600" : avg > 0 ? "text-red-600" : "text-gray-300";
                        })()
                      )}>
                        {(() => {
                          const validMedias = subjects.map(sub => calculateGlobalMedia(s, sub.id)).filter(m => m > 0);
                          return validMedias.length > 0 ? (validMedias.reduce((a, b) => a + b, 0) / validMedias.length).toFixed(1) : '-';
                        })()}
                      </span>
                    </div>
                  </div>
                ))}
                {selectedCategory.students.length === 0 && (
                  <div className="col-span-full py-10 text-center text-gray-400 font-bold">
                    Nenhum estudante nesta categoria.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
