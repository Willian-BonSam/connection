import React, { useEffect, useMemo, useState } from 'react';
import AdminApp from './Admin.jsx';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, CalendarDays, Camera, ChevronDown, Clock3, MapPin, Menu, MessageCircle, Music2, Sparkles, UsersRound, X } from 'lucide-react';
import './styles.css';
import { supabase, eventView } from './neon.js';
import { site } from './config.js';

const filters = ['Tudo', 'Connection', 'Igreja'];

const testimonials = [
  { image: '/images/image-1.webp', quote: 'Aqui eu encontrei pessoas com quem posso ser eu mesmo e crescer junto.', name: 'Lucas, 21 anos', role: 'Connection há 2 anos' },
  { image: '/images/image-2.webp', quote: 'O Connection me mostrou que servir também pode ser leve, divertido e cheio de propósito.', name: 'Ana, 19 anos', role: 'Equipe de música' },
  { image: '/images/image-3.webp', quote: 'Eu cheguei sozinho, mas logo percebi que tinha encontrado uma comunidade.', name: 'Rafael, 24 anos', role: 'Grupo de conexão' },
];

function App() {
  const [activeFilter, setActiveFilter] = useState('Tudo');
  const [period, setPeriod] = useState('Próximos 30 dias');
  const [menuOpen, setMenuOpen] = useState(false);
  const [eventData, setEventData] = useState([]);
  const [prayerType, setPrayerType] = useState('anonymous');
  const [prayerName, setPrayerName] = useState('');
  const [prayerMessage, setPrayerMessage] = useState('');
  const [prayerSent, setPrayerSent] = useState(false);
  const [prayerError, setPrayerError] = useState('');

  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    supabase.from('events').select('*').eq('published', true).gte('event_date', today).order('event_date')
      .then(({ data }) => { if (data) setEventData(data.map(eventView)); });
  }, []);

  const handlePrayerSubmit = async (event) => {
    event.preventDefault();
    setPrayerSent(false);
    setPrayerError('');
    if (!prayerMessage.trim() || (prayerType === 'public' && !prayerName.trim())) return;
    try {
      const { error } = await supabase.from('prayer_requests').insert({ message: prayerMessage.trim(), visibility: prayerType, display_name: prayerType === 'public' ? prayerName.trim() : null });
      if (error) throw error;
      setPrayerSent(true);
      setPrayerName('');
      setPrayerMessage('');
      setPrayerType('anonymous');
    } catch {
      setPrayerError('Não foi possível enviar agora. Tente novamente em alguns instantes.');
    }
  };

  const limit = new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-CA');
  const filteredEvents = eventData.filter(event => (activeFilter === 'Tudo' || event.category === activeFilter) && (period === 'Todos os eventos' || event.event_date <= limit));
  const next = eventData.find(event => event.category === 'Connection');
  const featured = eventData.filter(event => event.featured);

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#inicio" aria-label="Connection, voltar ao início">
          <span className="brand-mark"><span></span><span></span></span>
          <span>connection</span>
        </a>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
        <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
          <a href="#agenda" onClick={() => setMenuOpen(false)}>Agenda</a>
          <a href="#sobre" onClick={() => setMenuOpen(false)}>Sobre o Connection</a>
          <a href="#visite" onClick={() => setMenuOpen(false)}>Visite a igreja</a>
          <a href="#oracao" onClick={() => setMenuOpen(false)}>Pedidos de oração</a>
          <a className="nav-cta" href="#agenda" onClick={() => setMenuOpen(false)}>Ver programação <ArrowUpRight size={16} /></a>
        </nav>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot"></span> Ministério de jovens</div>
            <h1>Um lugar para<br /><em>chegar junto.</em></h1>
            <p className="hero-text">A fé acontece quando a gente se encontra. Confira tudo o que está rolando na igreja e no Connection.</p>
            <a className="primary-button" href="#agenda">Escolha seu próximo encontro <ArrowUpRight size={17} /></a>
            <div className="hero-note"><span className="note-line"></span><span>Chegue como você está.<br />A gente prepara o resto.</span></div>
          </div>
          <div className="hero-aside">
            <div className="aside-label">Próximo no Connection <ArrowUpRight size={16} /></div>
            {next && <div className="hero-event-card">
              <div className="event-date large"><strong>{next.day}</strong><span>{next.month}<br />{next.weekday.slice(0, 3)}</span></div>
              <div className="event-card-info"><span className="pill coral">{next.tag.toUpperCase()}</span><h3>{next.title}</h3><p><Clock3 size={15} /> {next.time} <span className="separator">•</span> {next.place}</p></div>
              <span className="event-arrow"><ArrowUpRight size={20} /></span>
            </div>}
            <div className="hero-aside-footer"><span>Uma comunidade para<br />viver a fé de verdade.</span><UsersRound size={30} strokeWidth={1.4} /></div>
          </div>
          <div className="hero-shape shape-one"></div><div className="hero-shape shape-two"></div>
        </section>

        <section className="quick-strip" aria-label="Atalhos de programação">
          <div><span className="quick-icon"><CalendarDays size={20} /></span><span><small>Hoje na igreja</small><strong>Cultos e encontros</strong></span></div>
          <div><span className="quick-icon coral-bg"><Sparkles size={20} /></span><span><small>Para os jovens</small><strong>Eventos Connection</strong></span></div>
          <div><span className="quick-icon blue-bg"><MessageCircle size={20} /></span><span><small>Ficou com dúvida?</small><strong>Fale com a gente</strong></span></div>
        </section>

        <section className="section agenda-section" id="agenda">
          <div className="section-heading"><div><span className="section-kicker">Calendário aberto</span><h2>O que vem por aí<span className="accent-dot">.</span></h2></div><p>Programe-se para estar presente.<br />Você é parte do que acontece aqui.</p></div>
          <div className="agenda-toolbar">
            <div className="filter-group">{filters.map(filter => <button key={filter} className={activeFilter === filter ? 'filter-button active' : 'filter-button'} onClick={() => setActiveFilter(filter)}>{filter}</button>)}</div>
            <label className="period-select"><span>Exibindo:</span><select value={period} onChange={e => setPeriod(e.target.value)}><option>Próximos 30 dias</option><option>Todos os eventos</option></select><ChevronDown size={15} /></label>
          </div>
          <div className="event-list">{filteredEvents.map(event => <EventRow event={event} key={event.id} />)}</div>
          {filteredEvents.length === 0 && <div className="empty-state">Nenhum evento encontrado para este filtro.</div>}
        </section>

        <section className="section featured-section" id="sobre">
          <div className="section-heading compact"><div><span className="section-kicker">Não fica de fora</span><h2>Momentos que<br /><em>merecem presença.</em></h2></div><a className="text-link" href="#agenda">Ver todos os eventos <ArrowUpRight size={16} /></a></div>
          <div className="featured-grid">{featured.map((event, index) => <div className={index === 0 ? 'feature-card dark' : 'feature-card'} key={event.id}><div className="feature-top"><span className="pill">{event.tag.toUpperCase()}</span><span className="feature-number">0{index + 1}</span></div><h3>{event.title}</h3><p>{index === 0 ? 'Uma noite para celebrar, ouvir e lembrar que ninguém caminha sozinho.' : 'Uma noite feita para você se conectar, rir, conversar e encontrar seu lugar.'}</p><div className="feature-bottom"><span><Clock3 size={15} /> {event.time}</span><span><MapPin size={15} /> {event.place}</span></div><div className="feature-orbit"></div></div>)}</div>
        </section>

        <section className="section testimonials-section" id="historias">
          <div className="section-heading compact"><div><span className="section-kicker">Gente de verdade</span><h2>Quem vive o Connection<br /><em>conta melhor.</em></h2></div><p>Histórias de quem encontrou<br />um lugar para pertencer.</p></div>
          <div className="testimonials-grid">{testimonials.map((testimonial) => <article className="testimonial-card" key={testimonial.name}><div className="testimonial-photo"><img src={testimonial.image} alt={`Momento da comunidade Connection — ${testimonial.name}`} /><span className="photo-badge">Connection</span></div><div className="testimonial-copy"><span className="quote-mark">“</span><p>{testimonial.quote}</p><strong>{testimonial.name}</strong><small>{testimonial.role}</small></div></article>)}</div>
        </section>

        <section className="prayer-section" id="oracao">
          <div className="prayer-intro"><span className="section-kicker">Um espaço seguro</span><h2>Você não precisa<br /><em>carregar sozinho.</em></h2><p>Compartilhe um pedido de oração com a nossa comunidade. Você escolhe se quer enviar de forma anônima ou pública.</p><div className="prayer-note"><MessageCircle size={18} /> Pedidos públicos só devem aparecer depois de uma revisão da equipe.</div></div>
          <form className="prayer-form" onSubmit={handlePrayerSubmit}>
            <div className="form-heading"><span>Seu pedido</span><small>Leva menos de um minuto.</small></div>
            <div className="visibility-toggle" role="group" aria-label="Visibilidade do pedido"><button type="button" className={prayerType === 'anonymous' ? 'visibility-option active' : 'visibility-option'} onClick={() => setPrayerType('anonymous')}>Anônimo</button><button type="button" className={prayerType === 'public' ? 'visibility-option active' : 'visibility-option'} onClick={() => setPrayerType('public')}>Público</button></div>
            {prayerType === 'public' && <label className="form-field"><span>Como podemos chamar você?</span><input value={prayerName} onChange={event => setPrayerName(event.target.value)} placeholder="Seu primeiro nome" maxLength={60} required /></label>}
            <label className="form-field"><span>Escreva seu pedido</span><textarea value={prayerMessage} onChange={event => setPrayerMessage(event.target.value)} placeholder="Pode escrever com calma. Estamos aqui para ouvir." rows="5" maxLength={1000} required /></label>
            <button className="primary-button prayer-submit" type="submit">Enviar pedido <ArrowUpRight size={17} /></button>
            {prayerSent && <div className="form-success" role="status">Recebemos seu pedido. Obrigado por confiar na gente.</div>}
            {prayerError && <div className="form-error" role="alert">{prayerError}</div>}
            <small className="form-disclaimer">Pedidos anônimos ficam visíveis apenas para a equipe. Pedidos públicos passam por revisão antes de serem publicados.</small>
          </form>
        </section>

        <section className="visit-section" id="visite"><div className="visit-art"><div className="orbit orbit-a"></div><div className="orbit orbit-b"></div><Music2 size={40} /></div><div className="visit-copy"><span className="section-kicker">Primeira vez por aqui?</span><h2>Vem com a gente.<br /><em>Tem lugar para você.</em></h2><p>Estamos na {site.address}. Os cultos de domingo são às 10h e 19h. Se precisar de ajuda para chegar, chama a gente.</p><div className="visit-actions"><a className="primary-button light" href={site.mapUrl} target="_blank" rel="noreferrer">Como chegar <ArrowUpRight size={17} /></a><a className="outline-button" href={`mailto:${site.email}`}>Entrar em contato</a></div></div></section>
      </main>

      <footer className="site-footer"><div className="footer-brand"><a className="brand light-brand" href="#inicio"><span className="brand-mark"><span></span><span></span></span><span>connection</span></a><p>Uma comunidade para viver a fé<br />de verdade.</p></div><div className="footer-links"><div><small>Explorar</small><a href="#agenda">Agenda</a><a href="#sobre">Sobre o Connection</a><a href="#visite">Visite a igreja</a></div><div><small>Converse com a gente</small><a href={site.instagramUrl} target="_blank" rel="noreferrer"><Camera size={15} /> {site.instagramHandle}</a><a href={`mailto:${site.email}`}><MessageCircle size={15} /> {site.email}</a></div></div><div className="footer-admin-area"><span>Área restrita da equipe</span><a href="/admin">É um administrador? Acessar painel <ArrowUpRight size={15} /></a></div><div className="footer-bottom"><span>© 2025 Connection</span><span>Feito para conectar.</span></div></footer>
    </div>
  );
}

function EventRow({ event }) {
  return <article className="event-row"><div className="event-date"><strong>{event.day}</strong><span>{event.month}<br />{event.weekday}</span></div><div className="event-main"><div><span className={event.category === 'Connection' ? 'pill coral' : 'pill navy'}>{event.category}</span><h3>{event.title}</h3></div><div className="event-meta"><span><Clock3 size={15} />{event.time}</span><span><MapPin size={15} />{event.place}</span></div></div><button className="row-arrow" aria-label={`Ver detalhes de ${event.title}`}><ArrowUpRight size={20} /></button></article>;
}

function AppRouter() {
  return window.location.pathname.startsWith('/admin') ? <AdminApp /> : <App />;
}

createRoot(document.getElementById('root')).render(<AppRouter />);
