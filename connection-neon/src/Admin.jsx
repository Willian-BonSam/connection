import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  Filter,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { supabase, eventView } from './neon.js';

const emptyEvent = {
  eventDate: '',
  title: '',
  category: 'Connection',
  tag: 'Encontro',
  time: '',
  place: '',
  featured: false,
  published: true,
};

function formatDate(value) {
  if (!value) return 'Sem data';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export default function AdminApp() {
  const [user, setUser] = useState(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState([]);
  const [prayers, setPrayers] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [eventQuery, setEventQuery] = useState('');
  const [eventVisibility, setEventVisibility] = useState('all');

  async function loadAdminData() {
    setRefreshing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setUser(null); return; }
      setUser({ name: session.user.email });
      const { data: allowed, error } = await supabase.rpc('is_connection_admin');
      setAccessDenied(Boolean(error) || !allowed);
      if (error || !allowed) return;
      const [ev, pr] = await Promise.all([
        supabase.from('events').select('*').order('event_date', { ascending: false }),
        supabase.from('prayer_requests').select('*').order('created_at', { ascending: false }).limit(100),
      ]);
      if (ev.data) setEvents(ev.data.map(eventView));
      if (pr.data) setPrayers(pr.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAdminData().catch(() => {
      setLoading(false);
      setRefreshing(false);
    });
  }, []);

  function updateForm(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    }));
  }

  function resetEditor() {
    setEditingId(null);
    setForm(emptyEvent);
  }

  async function saveEvent(event) {
    event.preventDefault();
    setNotice('');
    const { eventDate, time, ...rest } = form;
    const row = { ...rest, event_date: eventDate, time_label: time };
    const { error } = editingId
      ? await supabase.from('events').update(row).eq('id', editingId)
      : await supabase.from('events').insert(row);
    if (error) {
      setNotice('Não foi possível salvar. Confira os campos obrigatórios.');
      return;
    }
    setNotice(editingId ? 'Evento atualizado com sucesso.' : 'Evento adicionado à agenda.');
    resetEditor();
    await loadAdminData();
  }

  function editEvent(event) {
    setEditingId(event.id);
    setForm({
      eventDate: event.eventDate,
      title: event.title,
      category: event.category,
      tag: event.tag,
      time: event.time,
      place: event.place,
      featured: event.featured,
      published: event.published,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteEvent(id) {
    if (!window.confirm('Excluir este evento? Esta ação não pode ser desfeita.')) return;
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) {
      setNotice('Não foi possível excluir o evento.');
      return;
    }
    setNotice('Evento excluído.');
    await loadAdminData();
  }

  async function updatePrayer(id, status) {
    const { error } = await supabase.from('prayer_requests').update({ status }).eq('id', id);
    if (error) {
      setNotice('Não foi possível atualizar o pedido.');
      return;
    }
    setNotice(status === 'approved' ? 'Pedido aprovado.' : status === 'archived' ? 'Pedido arquivado.' : 'Pedido reaberto.');
    await loadAdminData();
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.reload();
  }

  const [signupMode, setSignupMode] = useState(false);

  async function login(event) {
    event.preventDefault();
    const fields = new FormData(event.target);
    const email = String(fields.get('email')).trim();
    const password = String(fields.get('password'));
    if (signupMode) {
      const { error: signUpError } = await supabase.auth.signUp({ email, password, options: { data: { name: email.split('@')[0] } } });
      if (signUpError) return setNotice('Não foi possível criar a conta: ' + (signUpError.message || 'tente outra senha (mínimo 8 caracteres).'));
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setNotice('E-mail ou senha incorretos.');
    }
    setNotice('');
    await loadAdminData();
  }

  const pendingPrayers = prayers.filter((prayer) => prayer.status === 'pending').length;
  const publishedEvents = events.filter((event) => event.published).length;
  const filteredEvents = useMemo(() => {
    const query = eventQuery.trim().toLowerCase();
    return events.filter((event) => {
      const matchesVisibility = eventVisibility === 'all' || (eventVisibility === 'published' ? event.published : !event.published);
      const matchesQuery = !query || `${event.title} ${event.category} ${event.place}`.toLowerCase().includes(query);
      return matchesVisibility && matchesQuery;
    });
  }, [eventQuery, eventVisibility, events]);

  if (loading) return <div className="admin-loading"><RefreshCw size={18} className="spin" /> Carregando painel…</div>;

  if (!user) {
    return (
      <div className="admin-login">
        <a className="brand light-brand" href="/" aria-label="Voltar ao site Connection">
          <span className="brand-mark"><span></span><span></span></span><span>connection</span>
        </a>
        <div className="admin-login-card">
          <span className="section-kicker">Área restrita da equipe</span>
          <h1>Administre o que<br /><em>acontece por aqui.</em></h1>
          <p>Entre com sua conta autorizada para atualizar a agenda e revisar os pedidos de oração.</p>
          <form className="admin-form" onSubmit={login}>
            <label>E-mail<input name="email" type="email" required /></label>
            <label>Senha<input name="password" type="password" required /></label>
            <button className="primary-button" type="submit">{signupMode ? 'Criar conta' : 'Entrar'} <ArrowLeft size={17} /></button>
            <button type="button" className="back-link" onClick={() => { setSignupMode(!signupMode); setNotice(''); }}>{signupMode ? 'Já tenho conta' : 'Criar conta (primeiro acesso)'}</button>
          </form>
          {notice && <p role="alert">{notice}</p>}
          <div className="admin-login-help"><ShieldCheck size={16} /><span>O acesso é protegido. Apenas proprietários e administradores autorizados podem alterar o conteúdo.</span></div>
          <a className="back-link" href="/">Voltar para o site</a>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="admin-login admin-denied-shell">
        <a className="brand light-brand" href="/" aria-label="Voltar ao site Connection">
          <span className="brand-mark"><span></span><span></span></span><span>connection</span>
        </a>
        <div className="admin-login-card admin-denied-card">
          <span className="section-kicker">Acesso recebido, permissão necessária</span>
          <h1>Esta conta ainda<br /><em>não administra o site.</em></h1>
          <p>Você entrou como <strong>{user.name}</strong>, mas sua conta não tem o papel de proprietário ou administrador da organização. Peça ao proprietário do projeto para autorizar a conta correta.</p>
          <div className="admin-login-help"><ShieldCheck size={16} /><span>Por segurança, o painel não permite cadastrar ou alterar permissões pelo navegador.</span></div>
          <div className="admin-login-actions"><button className="secondary-button dark-secondary" onClick={logout}>Sair e entrar com outra conta</button><a className="outline-button light-outline" href="/">Ver site público</a></div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <a className="brand" href="/" aria-label="Voltar ao site Connection">
          <span className="brand-mark"><span></span><span></span></span><span>connection</span>
        </a>
        <div className="admin-header-actions">
          <a className="admin-public-link" href="/"><Eye size={15} /> Ver site público</a>
          <button className="admin-refresh" onClick={() => loadAdminData()} disabled={refreshing} title="Atualizar dados"><RefreshCw size={15} className={refreshing ? 'spin' : ''} /><span>Atualizar</span></button>
          <span className="admin-user-name">{user.name}</span>
          <button className="admin-logout" onClick={logout}><LogOut size={15} /><span>Sair</span></button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-welcome">
          <div>
            <span className="section-kicker">Painel administrativo</span>
            <h1>Olá, {user.name.split(' ')[0]}.</h1>
            <p>Um só lugar para manter a programação atualizada e cuidar da comunidade.</p>
          </div>
          <button className="primary-button admin-new-event" onClick={() => { resetEditor(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Plus size={16} /> Novo evento</button>
        </div>

        {notice && <div className="admin-notice" role="status">{notice}</div>}

        <section className="admin-overview" aria-label="Resumo do painel">
          <div className="admin-stat-card"><span className="admin-stat-icon"><CalendarDays size={18} /></span><div><strong>{events.length}</strong><span>Eventos cadastrados</span></div></div>
          <div className="admin-stat-card"><span className="admin-stat-icon published"><Eye size={18} /></span><div><strong>{publishedEvents}</strong><span>Visíveis no site</span></div></div>
          <div className="admin-stat-card"><span className="admin-stat-icon prayer"><MessageCircle size={18} /></span><div><strong>{pendingPrayers}</strong><span>Pedidos pendentes</span></div></div>
        </section>

        <div className="admin-grid">
          <section className="admin-card" id="editor-evento">
            <div className="admin-card-heading">
              <div><span className="section-kicker">Programação</span><h2>{editingId ? 'Editar evento' : 'Adicionar evento'}</h2></div>
              {editingId && <button className="text-action" onClick={resetEditor}><X size={15} /> Cancelar edição</button>}
            </div>
            <p className="admin-helper">Preencha os dados abaixo. Você pode deixar um evento como rascunho e publicar depois.</p>
            <form className="admin-form" onSubmit={saveEvent}>
              <label>Data<input name="eventDate" type="date" value={form.eventDate} onChange={updateForm} required /></label>
              <label>Título<input name="title" value={form.title} onChange={updateForm} placeholder="Ex.: Connection Night" required /></label>
              <div className="admin-form-row"><label>Categoria<select name="category" value={form.category} onChange={updateForm}><option>Connection</option><option>Igreja</option></select></label><label>Tipo<input name="tag" value={form.tag} onChange={updateForm} placeholder="Encontro" required /></label></div>
              <div className="admin-form-row"><label>Horário<input name="time" value={form.time} onChange={updateForm} placeholder="19h00" required /></label><label>Local<input name="place" value={form.place} onChange={updateForm} placeholder="Espaço Connection" required /></label></div>
              <div className="admin-checks"><label><input name="featured" type="checkbox" checked={form.featured} onChange={updateForm} /> Destacar na home</label><label><input name="published" type="checkbox" checked={form.published} onChange={updateForm} /> Publicar no site</label></div>
              <button className="primary-button" type="submit">{editingId ? 'Salvar alterações' : 'Adicionar evento'} <Check size={16} /></button>
            </form>
          </section>

          <section className="admin-card">
            <div className="admin-card-heading"><div><span className="section-kicker">Programação</span><h2>Agenda cadastrada</h2></div><span className="admin-count">{filteredEvents.length} exibidos</span></div>
            <div className="admin-list-tools"><label className="admin-search"><Filter size={15} /><input value={eventQuery} onChange={(event) => setEventQuery(event.target.value)} placeholder="Buscar evento…" /></label><select className="admin-filter" value={eventVisibility} onChange={(event) => setEventVisibility(event.target.value)}><option value="all">Todos</option><option value="published">Publicados</option><option value="draft">Rascunhos</option></select></div>
            <div className="admin-list">
              {filteredEvents.length === 0 && <p className="admin-empty">Nenhum evento corresponde aos filtros.</p>}
              {filteredEvents.map((event) => <div className="admin-list-row" key={event.id}>
                <div className="admin-event-info"><div className="admin-event-date">{formatDate(event.eventDate)}</div><strong>{event.title}</strong><small>{event.time} · {event.place} · {event.category}</small></div>
                <div className="admin-event-status"><span className={`status-badge ${event.published ? 'approved' : 'draft'}`}>{event.published ? 'Publicado' : 'Rascunho'}</span>{event.featured && <span className="featured-label">Destaque</span>}</div>
                <div className="admin-row-actions"><button className="admin-action-button" onClick={() => editEvent(event)}><Pencil size={14} /> Editar</button><button className="admin-action-button danger" onClick={() => deleteEvent(event.id)}><Trash2 size={14} /> Excluir</button></div>
              </div>)}
            </div>
          </section>
        </div>

        <section className="admin-card prayers-admin" id="pedidos-oracao">
          <div className="admin-card-heading"><div><span className="section-kicker">Comunidade</span><h2>Pedidos de oração</h2><p className="admin-heading-description">Revise os pedidos públicos antes de qualquer publicação e cuide também dos pedidos anônimos.</p></div><span className="admin-count">{pendingPrayers} pendentes</span></div>
          <div className="admin-list">
            {prayers.length === 0 && <p className="admin-empty">Nenhum pedido recebido ainda.</p>}
            {prayers.map((prayer) => <div className="prayer-admin-row" key={prayer.id}>
              <div className="prayer-admin-content"><div className="prayer-admin-meta"><span className={`status-badge ${prayer.status}`}>{prayer.status === 'pending' ? 'Pendente' : prayer.status === 'approved' ? 'Aprovado' : 'Arquivado'}</span><span className="prayer-visibility">{prayer.visibility === 'public' ? `Público · ${prayer.display_name}` : 'Anônimo'}</span><small>{new Date(prayer.created_at).toLocaleString('pt-BR')}</small></div><p>{prayer.message}</p></div>
              <div className="admin-row-actions prayer-actions">{prayer.status !== 'approved' && <button className="admin-action-button approve" onClick={() => updatePrayer(prayer.id, 'approved')}><Check size={14} /> Aprovar</button>}{prayer.status !== 'archived' && <button className="admin-action-button danger" onClick={() => updatePrayer(prayer.id, 'archived')}><Trash2 size={14} /> Arquivar</button>}{prayer.status === 'archived' && <button className="admin-action-button" onClick={() => updatePrayer(prayer.id, 'pending')}><EyeOff size={14} /> Reabrir</button>}</div>
            </div>)}
          </div>
        </section>
      </main>
    </div>
  );
}
