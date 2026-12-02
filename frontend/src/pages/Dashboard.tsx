import React, { useCallback, useEffect, useMemo, useState } from 'react';
import api, { getApiErrorMessage } from '../api';

type Member = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
};

type Workout = {
  id: number;
  name: string;
  description: string | null;
  duration: number;
};

type Enrollment = {
  id: number;
  enrollmentDate: string;
  member: Member;
  workout: Workout;
};

type Section = 'overview' | 'members' | 'workouts' | 'enrollments';
type MemberForm = Omit<Member, 'id'> & { id?: number };
type WorkoutForm = Omit<Workout, 'id'> & { id?: number };

const emptyMember: MemberForm = { name: '', email: '', phone: '' };
const emptyWorkout: WorkoutForm = { name: '', description: '', duration: 30 };

function getSessionRole() {
  const savedRole = localStorage.getItem('userRole');
  if (savedRole) return savedRole.toUpperCase();

  try {
    const payload = localStorage.getItem('token')?.split('.')[1];
    if (!payload) return '';
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const json = decodeURIComponent(Array.from(atob(base64), (character) => (
      `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`
    )).join(''));
    return (JSON.parse(json) as { role?: string }).role?.toUpperCase() || '';
  } catch {
    return '';
  }
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function Dashboard() {
  const [members, setMembers] = useState<Member[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [section, setSection] = useState<Section>('overview');
  const [memberForm, setMemberForm] = useState<MemberForm | null>(null);
  const [workoutForm, setWorkoutForm] = useState<WorkoutForm | null>(null);
  const [showEnrollmentForm, setShowEnrollmentForm] = useState(false);
  const [enrollmentMemberId, setEnrollmentMemberId] = useState('');
  const [enrollmentWorkoutId, setEnrollmentWorkoutId] = useState('');

  const role = getSessionRole();
  const isAdmin = role === 'ADMIN';
  const email = localStorage.getItem('userEmail') || '';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [memberResponse, workoutResponse, enrollmentResponse] = await Promise.all([
        api.get<Member[]>('/members'),
        api.get<Workout[]>('/workouts'),
        api.get<Enrollment[]>('/enrollments'),
      ]);
      setMembers(memberResponse.data);
      setWorkouts(workoutResponse.data);
      setEnrollments(enrollmentResponse.data);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível carregar os dados.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const recentEnrollments = useMemo(
    () => [...enrollments]
      .sort((left, right) => new Date(right.enrollmentDate).getTime() - new Date(left.enrollmentDate).getTime())
      .slice(0, 5),
    [enrollments],
  );

  const saveMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAdmin || !memberForm) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        name: memberForm.name.trim(),
        email: memberForm.email.trim(),
        phone: memberForm.phone?.trim() || '',
      };
      if (memberForm.id) {
        await api.put(`/members/${memberForm.id}`, payload);
        setNotice('Cadastro do aluno atualizado.');
      } else {
        await api.post('/members', payload);
        setNotice('Aluno cadastrado.');
      }
      setMemberForm(null);
      await loadData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível salvar o aluno.'));
    } finally {
      setSaving(false);
    }
  };

  const saveWorkout = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAdmin || !workoutForm) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        name: workoutForm.name.trim(),
        description: workoutForm.description?.trim() || '',
        duration: Number(workoutForm.duration),
      };
      if (workoutForm.id) {
        await api.put(`/workouts/${workoutForm.id}`, payload);
        setNotice('Treino atualizado.');
      } else {
        await api.post('/workouts', payload);
        setNotice('Treino cadastrado.');
      }
      setWorkoutForm(null);
      await loadData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível salvar o treino.'));
    } finally {
      setSaving(false);
    }
  };

  const createEnrollment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAdmin) return;

    setSaving(true);
    setError('');
    try {
      await api.post('/enrollments', {
        memberId: Number(enrollmentMemberId),
        workoutId: Number(enrollmentWorkoutId),
      });
      setNotice('Matrícula criada.');
      setShowEnrollmentForm(false);
      setEnrollmentMemberId('');
      setEnrollmentWorkoutId('');
      await loadData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível criar a matrícula.'));
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (kind: 'member' | 'workout' | 'enrollment', id: number) => {
    if (!isAdmin) return;
    const labels = { member: 'este aluno', workout: 'este treino', enrollment: 'esta matrícula' };
    if (!window.confirm(`Deseja realmente excluir ${labels[kind]}?`)) return;

    setError('');
    try {
      const endpoint = kind === 'member' ? 'members' : kind === 'workout' ? 'workouts' : 'enrollments';
      await api.delete(`/${endpoint}/${id}`);
      setNotice(kind === 'enrollment' ? 'Matrícula cancelada.' : 'Registro excluído.');
      await loadData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível excluir o registro.'));
    }
  };

  const sectionItems: { id: Section; label: string }[] = [
    { id: 'overview', label: 'Visão geral' },
    { id: 'members', label: 'Alunos' },
    { id: 'workouts', label: 'Treinos' },
    { id: 'enrollments', label: 'Matrículas' },
  ];

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">GYM MANAGEMENT</p>
          <h1>Olá{email ? `, ${email.split('@')[0]}` : ''}</h1>
          <p className="muted">Acompanhe e gerencie as atividades da academia.</p>
        </div>
        <div className="dashboard-user">
          <span className={`role-badge ${isAdmin ? 'role-admin' : ''}`}>
            {isAdmin ? 'Administrador' : 'Usuário'}
          </span>
          <button className="button button-secondary" type="button" onClick={() => void loadData()} disabled={loading}>
            {loading ? 'Atualizando…' : 'Atualizar dados'}
          </button>
        </div>
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <nav className="dashboard-tabs" aria-label="Seções do sistema">
        {sectionItems.map((item) => (
          <button
            type="button"
            key={item.id}
            className={section === item.id ? 'dashboard-tab active' : 'dashboard-tab'}
            onClick={() => {
              setSection(item.id);
              setError('');
              setNotice('');
            }}
            aria-current={section === item.id ? 'page' : undefined}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {loading && <p className="loading-message" role="status">Carregando os dados…</p>}

      {section === 'overview' && (
        <section aria-labelledby="overview-title">
          <div className="section-title">
            <div>
              <h2 id="overview-title">Visão geral</h2>
              <p className="muted">Resumo dos registros disponíveis para sua conta.</p>
            </div>
          </div>
          <div className="stat-grid">
            <article className="stat-card"><span>Alunos</span><strong>{members.length}</strong></article>
            <article className="stat-card"><span>Treinos disponíveis</span><strong>{workouts.length}</strong></article>
            <article className="stat-card"><span>Matrículas</span><strong>{enrollments.length}</strong></article>
          </div>
          <section className="panel">
            <div className="panel-heading"><div><h3>Matrículas recentes</h3><p className="muted">Atividade mais recente da sua conta.</p></div></div>
            <EnrollmentTable
              enrollments={recentEnrollments}
              isAdmin={isAdmin}
              onDelete={(id) => void deleteRecord('enrollment', id)}
              emptyText="Ainda não há matrículas para exibir."
            />
          </section>
        </section>
      )}

      {section === 'members' && (
        <section aria-labelledby="members-title">
          <div className="section-title">
            <div><h2 id="members-title">Alunos</h2><p className="muted">{isAdmin ? 'Cadastre e gerencie os alunos.' : 'Visualize os dados associados à sua conta.'}</p></div>
            {isAdmin && <button className="button button-primary" type="button" onClick={() => setMemberForm({ ...emptyMember })}>+ Novo aluno</button>}
          </div>
          {memberForm && isAdmin && (
            <form className="panel edit-form" onSubmit={(event) => void saveMember(event)}>
              <h3>{memberForm.id ? 'Editar aluno' : 'Novo aluno'}</h3>
              <div className="form-grid">
                <label>Nome<input required value={memberForm.name} onChange={(event) => setMemberForm({ ...memberForm, name: event.target.value })} /></label>
                <label>E-mail<input required type="email" value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} /></label>
                <label>Telefone<input type="tel" value={memberForm.phone || ''} onChange={(event) => setMemberForm({ ...memberForm, phone: event.target.value })} /></label>
              </div>
              <FormActions saving={saving} onCancel={() => setMemberForm(null)} />
            </form>
          )}
          <section className="panel"><MemberTable
            members={members}
            isAdmin={isAdmin}
            onEdit={(member) => setMemberForm({ ...member })}
            onDelete={(id) => void deleteRecord('member', id)}
            emptyText={isAdmin ? 'Nenhum aluno cadastrado.' : 'Nenhum cadastro de aluno está associado a esta conta.'}
          /></section>
        </section>
      )}

      {section === 'workouts' && (
        <section aria-labelledby="workouts-title">
          <div className="section-title">
            <div><h2 id="workouts-title">Treinos</h2><p className="muted">Consulte os treinos disponíveis na academia.</p></div>
            {isAdmin && <button className="button button-primary" type="button" onClick={() => setWorkoutForm({ ...emptyWorkout })}>+ Novo treino</button>}
          </div>
          {workoutForm && isAdmin && (
            <form className="panel edit-form" onSubmit={(event) => void saveWorkout(event)}>
              <h3>{workoutForm.id ? 'Editar treino' : 'Novo treino'}</h3>
              <div className="form-grid">
                <label>Nome<input required value={workoutForm.name} onChange={(event) => setWorkoutForm({ ...workoutForm, name: event.target.value })} /></label>
                <label>Duração (minutos)<input required type="number" min="1" value={workoutForm.duration} onChange={(event) => setWorkoutForm({ ...workoutForm, duration: Number(event.target.value) })} /></label>
                <label className="form-wide">Descrição<textarea rows={3} value={workoutForm.description || ''} onChange={(event) => setWorkoutForm({ ...workoutForm, description: event.target.value })} /></label>
              </div>
              <FormActions saving={saving} onCancel={() => setWorkoutForm(null)} />
            </form>
          )}
          <section className="panel"><WorkoutTable
            workouts={workouts}
            isAdmin={isAdmin}
            onEdit={(workout) => setWorkoutForm({ ...workout })}
            onDelete={(id) => void deleteRecord('workout', id)}
            emptyText="Nenhum treino cadastrado."
          /></section>
        </section>
      )}

      {section === 'enrollments' && (
        <section aria-labelledby="enrollments-title">
          <div className="section-title">
            <div><h2 id="enrollments-title">Matrículas</h2><p className="muted">{isAdmin ? 'Gerencie as matrículas dos alunos.' : 'Consulte as matrículas associadas à sua conta.'}</p></div>
            {isAdmin && <button className="button button-primary" type="button" onClick={() => setShowEnrollmentForm((visible) => !visible)}>+ Nova matrícula</button>}
          </div>
          {showEnrollmentForm && isAdmin && (
            <form className="panel edit-form" onSubmit={(event) => void createEnrollment(event)}>
              <h3>Nova matrícula</h3>
              {!members.length || !workouts.length ? <p className="muted">Cadastre ao menos um aluno e um treino antes de criar uma matrícula.</p> : (
                <div className="form-grid">
                  <label>Aluno<select required value={enrollmentMemberId} onChange={(event) => setEnrollmentMemberId(event.target.value)}><option value="">Selecione um aluno</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
                  <label>Treino<select required value={enrollmentWorkoutId} onChange={(event) => setEnrollmentWorkoutId(event.target.value)}><option value="">Selecione um treino</option>{workouts.map((workout) => <option key={workout.id} value={workout.id}>{workout.name}</option>)}</select></label>
                </div>
              )}
              <FormActions saving={saving} onCancel={() => setShowEnrollmentForm(false)} disabled={!members.length || !workouts.length} />
            </form>
          )}
          <section className="panel"><EnrollmentTable
            enrollments={enrollments}
            isAdmin={isAdmin}
            onDelete={(id) => void deleteRecord('enrollment', id)}
            emptyText={isAdmin ? 'Nenhuma matrícula registrada.' : 'Nenhuma matrícula associada a esta conta.'}
          /></section>
        </section>
      )}
    </main>
  );
}

function FormActions({ saving, onCancel, disabled = false }: { saving: boolean; onCancel: () => void; disabled?: boolean }) {
  return <div className="form-actions"><button className="button button-secondary" type="button" onClick={onCancel}>Cancelar</button><button className="button button-primary" type="submit" disabled={saving || disabled}>{saving ? 'Salvando…' : 'Salvar'}</button></div>;
}

function MemberTable({ members, isAdmin, onEdit, onDelete, emptyText }: {
  members: Member[];
  isAdmin: boolean;
  onEdit: (member: Member) => void;
  onDelete: (id: number) => void;
  emptyText: string;
}) {
  if (!members.length) return <p className="empty-state">{emptyText}</p>;
  return <div className="table-scroll"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th>{isAdmin && <th>Ações</th>}</tr></thead><tbody>
    {members.map((member) => <tr key={member.id}><td className="strong-cell">{member.name}</td><td>{member.email}</td><td>{member.phone || '—'}</td>{isAdmin && <td className="row-actions"><button className="button button-small button-secondary" type="button" onClick={() => onEdit(member)}>Editar</button><button className="button button-small button-danger" type="button" onClick={() => onDelete(member.id)}>Excluir</button></td>}</tr>)}
  </tbody></table></div>;
}

function WorkoutTable({ workouts, isAdmin, onEdit, onDelete, emptyText }: {
  workouts: Workout[];
  isAdmin: boolean;
  onEdit: (workout: Workout) => void;
  onDelete: (id: number) => void;
  emptyText: string;
}) {
  if (!workouts.length) return <p className="empty-state">{emptyText}</p>;
  return <div className="table-scroll"><table><thead><tr><th>Treino</th><th>Descrição</th><th>Duração</th>{isAdmin && <th>Ações</th>}</tr></thead><tbody>
    {workouts.map((workout) => <tr key={workout.id}><td className="strong-cell">{workout.name}</td><td>{workout.description || '—'}</td><td>{workout.duration} min</td>{isAdmin && <td className="row-actions"><button className="button button-small button-secondary" type="button" onClick={() => onEdit(workout)}>Editar</button><button className="button button-small button-danger" type="button" onClick={() => onDelete(workout.id)}>Excluir</button></td>}</tr>)}
  </tbody></table></div>;
}

function EnrollmentTable({ enrollments, isAdmin, onDelete, emptyText }: {
  enrollments: Enrollment[];
  isAdmin: boolean;
  onDelete: (id: number) => void;
  emptyText: string;
}) {
  if (!enrollments.length) return <p className="empty-state">{emptyText}</p>;
  return <div className="table-scroll"><table><thead><tr><th>Aluno</th><th>Treino</th><th>Data</th>{isAdmin && <th>Ações</th>}</tr></thead><tbody>
    {enrollments.map((enrollment) => <tr key={enrollment.id}><td className="strong-cell">{enrollment.member?.name || '—'}</td><td>{enrollment.workout?.name || '—'}</td><td>{formatDate(enrollment.enrollmentDate)}</td>{isAdmin && <td className="row-actions"><button className="button button-small button-danger" type="button" onClick={() => onDelete(enrollment.id)}>Cancelar</button></td>}</tr>)}
  </tbody></table></div>;
}

export default Dashboard;
