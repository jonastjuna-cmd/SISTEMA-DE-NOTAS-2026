import React, { useState } from 'react';
import { Database, Trash2, Settings, Users, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { Subject, Student, SystemSettings } from '../types';
import { StudentManager } from './StudentManager';

interface AdminPanelProps {
  subjects: Subject[];
  students: Student[];
  setSubjects: (s: Subject[]) => void;
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  onAddBulk: (e: React.FormEvent<HTMLFormElement>) => void;
  adminAuth: boolean;
  setAdminAuth: (a: boolean) => void;
  settings: SystemSettings;
  setSettings: (s: SystemSettings) => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

export const AdminPanel = ({ 
  subjects, 
  students, 
  setSubjects, 
  setStudents, 
  onAddBulk,
  adminAuth, 
  setAdminAuth,
  settings,
  setSettings,
  onConfirm
}: AdminPanelProps) => {
  const [adminTab, setAdminTab] = useState<'config' | 'students'>('config');

  if (!adminAuth) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 w-full max-w-md text-center">
          <Settings size={64} className="mx-auto text-indigo-600 mb-6" />
          <h2 className="text-2xl font-black mb-2">Área do Administrador</h2>
          <p className="text-gray-500 mb-8">Digite a senha mestra para acessar o painel de controle.</p>
          <form onSubmit={(e) => {
            e.preventDefault();
            const pass = (e.currentTarget.elements[0] as HTMLInputElement).value;
            if (pass === (settings.masterPassword || '3534')) setAdminAuth(true);
            else alert('Senha incorreta!');
          }}>
            <input type="password" placeholder="Senha Mestra" className="w-full p-4 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none text-center text-2xl tracking-widest mb-6" />
            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all">Entrar no Painel</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">PAINEL DE CONTROLE</h1>
          <p className="text-gray-500">Gerenciamento central do sistema</p>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100">
          <button 
            onClick={() => setAdminTab('config')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${adminTab === 'config' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-400 hover:text-indigo-600'}`}
          >
            <Shield size={18} />
            Configurações
          </button>
          <button 
            onClick={() => setAdminTab('students')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${adminTab === 'students' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-400 hover:text-indigo-600'}`}
          >
            <Users size={18} />
            Gerenciar Estudantes
          </button>
        </div>
        <button onClick={() => setAdminAuth(false)} className="text-indigo-600 font-bold hover:underline">Sair do Admin</button>
      </div>

      {adminTab === 'config' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Settings size={32} className="text-blue-600 mb-4" />
            <h3 className="text-xl font-bold mb-4">Parâmetros de Aprovação</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Bimestral Aprovativa</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.passingGrade}
                  onChange={(e) => setSettings({ ...settings, passingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Global Aprovativa</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.globalPassingGrade}
                  onChange={(e) => setSettings({ ...settings, globalPassingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Média Aprovativa Pós-Final</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.finalPassingGrade}
                  onChange={(e) => setSettings({ ...settings, finalPassingGrade: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Soma para Aprovação Final (Média + Final)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={settings.finalExamTarget}
                  onChange={(e) => setSettings({ ...settings, finalExamTarget: parseFloat(e.target.value) })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
                <p className="text-[10px] text-gray-400 mt-1">Ex: 12.0 significa que a média de (Global + Final) deve ser 6.0</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Shield size={32} className="text-amber-600 mb-4" />
            <h3 className="text-xl font-bold mb-4">Gerenciamento de Senhas</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Senha Mestra</label>
                <input 
                  type="text" 
                  value={settings.masterPassword}
                  onChange={(e) => setSettings({ ...settings, masterPassword: e.target.value })}
                  className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-indigo-500 focus:outline-none font-bold"
                />
              </div>
              <div className="pt-4 border-t border-gray-50">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Senhas das Disciplinas</label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {subjects.map(sub => (
                    <div key={sub.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <span className="text-xs font-bold text-gray-600 truncate mr-2">{sub.name}</span>
                      <input 
                        type="text" 
                        value={sub.password}
                        maxLength={4}
                        onChange={(e) => {
                          const newSubjects = subjects.map(s => s.id === sub.id ? { ...s, password: e.target.value } : s);
                          setSubjects(newSubjects);
                        }}
                        className="w-16 p-1 text-center bg-white border border-gray-200 rounded-lg text-xs font-black tracking-widest"
                      />
                    </div>
                  ))}
                  {subjects.length === 0 && <p className="text-xs text-gray-400 italic">Nenhuma disciplina cadastrada.</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Database size={32} className="text-indigo-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Backup do Sistema</h3>
            <p className="text-gray-500 text-sm mb-6">Exporte todos os dados do sistema em um arquivo JSON para segurança.</p>
            <button 
              onClick={() => {
                const data = { subjects, students };
                const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `SGE_Backup_${format(new Date(), 'yyyy-MM-dd')}.json`;
                a.click();
              }}
              className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all"
            >
              Gerar Backup Geral
            </button>
          </div>
          
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <Trash2 size={32} className="text-red-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Limpeza de Dados</h3>
            <p className="text-gray-500 text-sm mb-6">Remova todos os registros do sistema. Esta ação é irreversível.</p>
            <button 
              onClick={() => {
                onConfirm(
                  'Zerar Sistema',
                  'Tem certeza que deseja apagar TODOS os dados? Esta ação é irreversível.',
                  () => {
                    setSubjects([]);
                    setStudents([]);
                    localStorage.clear();
                    alert('Sistema resetado com sucesso.');
                  }
                );
              }}
              className="w-full py-3 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all"
            >
              Zerar Sistema
            </button>
          </div>
        </div>
      ) : (
        <div className="-mx-8">
          <StudentManager students={students} setStudents={setStudents} onAddBulk={onAddBulk} onConfirm={onConfirm} />
        </div>
      )}
    </div>
  );
};
