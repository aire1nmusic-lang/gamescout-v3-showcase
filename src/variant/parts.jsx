import { useEffect, useRef, useState } from 'react'
import { ART } from '../data/art.js'
import { WORLD, fmt, fmtDate, daysUntil, daysSince, plural, ratesLabel, serverUrl } from '../data/catalog.js'
import { ago, artOf, copyText, facetLabel, onlineOf, subline } from './util.js'

/* ---------- icons (inline, no emoji) ---------- */
const P = {
  search: 'M10.5 3a7.5 7.5 0 0 1 5.96 12.06l4.24 4.23-1.42 1.42-4.23-4.24A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4 6.4 5Z',
  arrow: 'M13.2 5.3 19.9 12l-6.7 6.7-1.4-1.4 4.3-4.3H4v-2h12.1l-4.3-4.3 1.4-1.4Z',
  left: 'M10.8 5.3 4.1 12l6.7 6.7 1.4-1.4L7.9 13H20v-2H7.9l4.3-4.3-1.4-1.4Z',
  down: 'M11 4h2v12.1l4.3-4.3 1.4 1.4-6.7 6.7-6.7-6.7 1.4-1.4 4.3 4.3V4Z',
  copy: 'M8 3h11a2 2 0 0 1 2 2v11h-2V5H8V3Zm-3 4h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 2v10h10V9H5Z',
  check: 'M9.5 15.6 19.1 6l1.4 1.4-11 11-5.9-5.9L5 11.1l4.5 4.5Z',
  ext: 'M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  people: 'M9 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM2 19c0-3 3.1-5 7-5s7 2 7 5v1H2v-1Zm2.2-1h9.6c-.6-1.2-2.5-2-4.8-2s-4.2.8-4.8 2ZM17 14c2.9 0 5 1.6 5 4v2h-4v-2c0-1-.4-2-1.2-2.8l.2-1.2Z',
  cal: 'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2ZM5 10v9h14v-9H5Zm0-2h14V6H5v2Z',
  home: 'M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5H14v-6h-4v6H4.5A1.5 1.5 0 0 1 3 19.5v-9Z',
  servers: 'M4 4h16v6H4zM4 14h16v6H4zM7 7h2v1H7zm0 10h2v1H7z',
  trophy: 'M7 3h10v3h4v3a5 5 0 0 1-4.3 4.95A6 6 0 0 1 13 16.8V19h4v2H7v-2h4v-2.2a6 6 0 0 1-3.7-2.85A5 5 0 0 1 3 9V6h4V3Zm0 5H5v1a3 3 0 0 0 2.2 2.9A8 8 0 0 1 7 9V8Zm10 0v1a8 8 0 0 1-.2 2.9A3 3 0 0 0 19 9V8h-2Z',
  heart: 'M12 21s-8-4.8-9.8-10.2C.5 5.7 5.8 2.2 12 7c6.2-4.8 11.5-1.3 9.8 3.8C20 16.2 12 21 12 21Z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 20h4a2 2 0 0 1-4 0Z',
  menu: 'M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z',
}
export const Icon = ({ name, size = 20, className }) => <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d={P[name]} /></svg>

/* ---------- copy IP ---------- */
export function CopyIp({ address, variant = 'chip', label = 'Скопировать IP' }) {
  const [state, setState] = useState('idle')
  useEffect(() => { if (state === 'idle') return; const t = setTimeout(() => setState('idle'), 2200); return () => clearTimeout(t) }, [state])
  const onClick = async e => { e.stopPropagation(); setState((await copyText(address)) ? 'done' : 'fail') }
  return <button type="button" className={`sc-copy sc-copy--${variant} ${state === 'done' ? 'is-done' : ''}`} onClick={onClick} aria-label={state === 'done' ? `IP ${address} скопирован` : `${label}: ${address}`}>
    <Icon name={state === 'done' ? 'check' : 'copy'} size={18} />
    <span aria-live="polite">{state === 'done' ? 'Скопировано' : state === 'fail' ? 'Не вышло — выдели вручную' : label}</span>
  </button>
}

/* ---------- horizontal rail with arrows on wide screens ---------- */
export function Rail({ label, children, className = '' }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => { const el = ref.current; if (!el) return; setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }) }
  useEffect(() => { update(); const el = ref.current; const ro = new ResizeObserver(update); ro.observe(el); return () => ro.disconnect() }, [])
  const go = dir => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return <div className={`sc-rail ${className}`}>
    <div className="sc-rail__track" ref={ref} onScroll={update} role="list" aria-label={label}>{children}</div>
    {!(edge.start && edge.end) && <div className="sc-rail__nav">
      <button type="button" className="sc-iconbtn" onClick={() => go(-1)} disabled={edge.start} aria-label="Прокрутить назад"><Icon name="left" /></button>
      <button type="button" className="sc-iconbtn" onClick={() => go(1)} disabled={edge.end} aria-label="Прокрутить вперёд"><Icon name="arrow" /></button>
    </div>}
  </div>
}

/* ---------- online pill ---------- */
export function Online({ s, size = 'm', onDark = false }) {
  const o = onlineOf(s)
  return <div className={`sc-online sc-online--${size} ${o.live ? 'is-live' : 'is-none'} ${onDark ? 'on-dark' : ''}`}>
    <span className="sc-online__num">{o.live && <i className="sc-dot" aria-hidden="true" />}{o.text}</span>
    {o.live && <span className="sc-online__who">{size === 's' ? o.who : `онлайн · ${o.who}`}</span>}
  </div>
}

/* ---------- top-3 «Сейчас играют» ---------- */
export function TopCard({ s, rank, world, onOpen }) {
  const place = ART[world].support[rank - 1] || ART[world].support[0]
  const o = onlineOf(s)
  const framed = world === 'mc' && rank > 1 // MC #2/#3 art comes with its own rounded frame — crop it away
  return <article className={`sc-top sc-top--${rank}`}>
    <button type="button" className="sc-top__hit" onClick={e => onOpen(s, e.currentTarget)} aria-label={`${s.name} — ${rank} место по онлайну, подробнее`} />
    <div className="sc-top__art"><img src={place.bg} alt="" loading={rank === 1 ? 'eager' : 'lazy'} className={framed ? 'is-framed' : ''} /></div>
    {rank === 1 && place.hero && <img className="sc-top__hero" src={place.hero} alt="" loading="eager" />}
    <img className="sc-top__medal" src={ART[world].medal(rank)} alt={`${rank} место`} width="96" height="96" />
    <div className="sc-top__body">
      <p className="sc-top__facet">{subline(s) || WORLD[world].name}</p>
      <h3 className="sc-top__name">{s.name}</h3>
      <div className="sc-top__row">
        <p className="sc-top__online"><b>{o.text}</b><span>онлайн</span></p>
        {world === 'mc' && s.address
          ? <div className="sc-top__copy"><CopyIp address={s.address} variant="glass" /></div>
          : <span className="sc-top__more" aria-hidden="true">Подробнее <Icon name="arrow" size={18} /></span>}
      </div>
      <p className="sc-top__src">Считает {o.who}{o.when && ` · ${o.when}`}</p>
    </div>
  </article>
}

/* ---------- compact numbered row (ranks 4+) ---------- */
export function RankRow({ s, rank, world, onOpen }) {
  const o = onlineOf(s)
  return <li className="sc-rank">
    <button type="button" className="sc-rank__hit" onClick={e => onOpen(s, e.currentTarget)}>
      <span className="sc-rank__n">{rank}</span>
      <img className="sc-ava sc-ava--s" src={ART[world].avatar} alt="" loading="lazy" />
      <span className="sc-rank__txt"><b>{s.name}</b><small>{subline(s)}</small></span>
      <span className="sc-rank__on"><b>{o.text}</b><small>{o.who}</small></span>
    </button>
  </li>
}

/* ---------- fresh start card (rail) ---------- */
export function FreshCard({ s, world, kind, onOpen }) {
  const when = kind === 'opened' ? s.openedAt : s.addedAt
  const d = daysSince(when)
  const tag = kind === 'opened'
    ? (d === 0 ? 'Открылся сегодня' : `Открылся ${d} ${plural(d, ['день', 'дня', 'дней'])} назад`)
    : (d === 0 ? 'Добавлен сегодня' : `В каталоге ${d} ${plural(d, ['день', 'дня', 'дней'])}`)
  return <article className="sc-fresh" role="listitem">
    <button type="button" className="sc-fresh__hit" onClick={e => onOpen(s, e.currentTarget)} aria-label={`${s.name} — подробнее`} />
    <div className="sc-fresh__art"><img src={artOf(s)} alt="" loading="lazy" /><span className="sc-fresh__tag">{tag}</span></div>
    <div className="sc-fresh__body">
      <img className="sc-ava sc-ava--m sc-fresh__ava" src={ART[world].avatar} alt="" loading="lazy" />
      <h3 className="sc-fresh__name">{s.name}</h3>
      <p className="sc-fresh__sub">{subline(s) || WORLD[world].name}</p>
      <p className="sc-fresh__date"><Icon name="cal" size={16} />{fmtDate(when)}</p>
    </div>
  </article>
}

/* ---------- upcoming launch (big) ---------- */
export function UpcomingCard({ s, world, onOpen, art }) {
  const left = daysUntil(s.launchAt)
  const date = new Date(s.launchAt)
  return <article className="sc-soon">
    <button type="button" className="sc-soon__hit" onClick={e => onOpen(s, e.currentTarget)} aria-label={`${s.name} — старт ${fmtDate(s.launchAt)}, подробнее`} />
    <img className="sc-soon__art" src={art} alt="" loading="lazy" />
    <div className="sc-soon__date" aria-hidden="true">
      <b>{date.toLocaleDateString('ru-RU', { day: 'numeric', timeZone: 'Europe/Moscow' })}</b>
      <span>{date.toLocaleDateString('ru-RU', { month: 'short', timeZone: 'Europe/Moscow' }).replace('.', '')}</span>
    </div>
    <div className="sc-soon__body">
      <p className="sc-soon__kicker">Скоро старт · через {left} {plural(left, ['день', 'дня', 'дней'])}</p>
      <h3 className="sc-soon__name">{s.name}</h3>
      <p className="sc-soon__sub">{subline(s)} · открытие {fmtDate(s.launchAt)}</p>
      <span className="sc-soon__cta" aria-hidden="true">Как попасть на старт <Icon name="arrow" size={18} /></span>
    </div>
  </article>
}

/* ---------- full-list row ---------- */
export function ServerRow({ s, world, onOpen }) {
  return <li className="sc-row">
    <button type="button" className="sc-row__hit" onClick={e => onOpen(s, e.currentTarget)}>
      <img className="sc-ava sc-ava--m" src={ART[world].avatar} alt="" loading="lazy" />
      <span className="sc-row__txt">
        <b className="sc-row__name">{s.name}</b>
        <span className="sc-row__sub">{subline(s) || WORLD[world].name}</span>
      </span>
      <Online s={s} size="s" />
    </button>
    {world === 'mc' && s.address && <div className="sc-row__ip"><span className="sc-row__ipl">IP</span><code>{s.address}</code><CopyIp address={s.address} label="Скопировать" /></div>}
  </li>
}

/* ---------- detail sheet ---------- */
export function DetailSheet({ s, world, onClose, closing }) {
  const ref = useRef(null)
  const closeRef = useRef(null)
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')]
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = prev }
  }, [onClose])

  const o = onlineOf(s)
  const facts = []
  const fl = facetLabel(s)
  if (fl) facts.push([WORLD[world].facetKind, fl])
  if (s.version && s.version !== fl) facts.push(['Версия', s.version])
  if (ratesLabel(s)) facts.push(['Рейты', ratesLabel(s)])
  if (s.modes?.length) facts.push(['Режимы', s.modes.join(', ')])
  if (s.languages?.length) facts.push(['Языки', s.languages.join(', ')])
  if (s.region) facts.push(['Регион', s.region])
  if (s.launchAt && daysUntil(s.launchAt) > 0) facts.push(['Старт', `${fmtDate(s.launchAt)} · через ${daysUntil(s.launchAt)} ${plural(daysUntil(s.launchAt), ['день', 'дня', 'дней'])}`])
  if (s.openedAt) facts.push(['Открыт', fmtDate(s.openedAt, { day: 'numeric', month: 'long', year: 'numeric' })])
  facts.push(['В каталоге с', fmtDate(s.addedAt, { day: 'numeric', month: 'long', year: 'numeric' })])
  if (s.votes > 0) facts.push(['Голоса', fmt(s.votes)])

  const steps = world === 'mc'
    ? [<>Открой Minecraft{s.version ? <> ({s.version})</> : null} → «Сетевая игра».</>, <>Нажми «Добавить сервер» и вставь IP-адрес:</>, <>Выбери сервер в списке и нажми «Подключиться».</>]
    : world === 'l2'
      ? [<>Открой сайт проекта — там регистрация аккаунта.</>, <>Скачай клиент {fl ? <b>{fl}</b> : 'нужной хроники'} и патч проекта по инструкции на сайте.</>, <>Запусти игру и войди под своим аккаунтом.</>]
      : [<>Нужна лицензионная GTA V и клиент {fl ? <b>{fl}</b> : 'платформы'}.</>, <>Открой сайт проекта — там адрес подключения и правила.</>, <>Создай персонажа и начинай свою историю.</>]

  return <div className={`sc-sheet ${closing ? 'is-closing' : ''}`}>
    <div className="sc-sheet__scrim" onClick={onClose} aria-hidden="true" />
    <div className="sc-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="sc-sheet-title" ref={ref}>
      <div className="sc-sheet__grab" aria-hidden="true" />
      <button type="button" className="sc-sheet__close" onClick={onClose} ref={closeRef} aria-label="Закрыть"><Icon name="close" size={22} /></button>
      <div className="sc-sheet__scroll">
        <header className="sc-sheet__head">
          <img className="sc-sheet__art" src={artOf(s, 1600)} alt="" />
          <div className="sc-sheet__title">
            <img className="sc-ava sc-ava--l" src={ART[world].avatar} alt="" />
            <div>
              <p className="sc-sheet__kicker">{subline(s) || WORLD[world].name}</p>
              <h2 id="sc-sheet-title">{s.name}</h2>
            </div>
          </div>
        </header>

        {world === 'mc' && s.address && <div className="sc-sheet__quick">
          <span className="sc-sheet__quickl">IP-адрес сервера</span>
          <div className="sc-ip sc-ip--quick"><code>{s.address}</code><CopyIp address={s.address} variant="solid" label="Скопировать IP" /></div>
        </div>}

        <section className={`sc-sheet__online ${o.live ? 'is-live' : ''}`} aria-label="Онлайн">
          {o.live ? <>
            <p className="sc-sheet__big"><i className="sc-dot" aria-hidden="true" />{o.text}<span>онлайн сейчас</span></p>
            <p className="sc-sheet__src">Считает: <b>{o.who}</b> · проверено {o.when}</p>
            {(s.online.peak24h || s.online.avg7d) && <dl className="sc-sheet__stats">
              {s.online.peak24h ? <div><dt>Пик за сутки</dt><dd>{fmt(s.online.peak24h)}</dd></div> : null}
              {s.online.avg7d ? <div><dt>В среднем за 7 дней</dt><dd>{fmt(s.online.avg7d)}</dd></div> : null}
            </dl>}
          </> : <>
            <p className="sc-sheet__big is-none">{o.text === 'не ответил' ? 'Сервер не ответил' : 'Онлайн: нет данных'}</p>
            <p className="sc-sheet__src">{o.text === 'не ответил' ? `Последняя проверка — ${o.when}.` : 'Свежего замера нет. Мы не показываем число, если не знаем его.'}</p>
          </>}
        </section>

        <section className="sc-sheet__sec">
          <h3>Как начать играть</h3>
          <ol className="sc-steps">
            {steps.map((st, i) => <li key={i}><span className="sc-steps__n">{i + 1}</span><div>{st}{world === 'mc' && i === 1 && s.address && <div className="sc-ip"><code>{s.address}</code><CopyIp address={s.address} variant="solid" label="Скопировать" /></div>}</div></li>)}
          </ol>
        </section>

        <section className="sc-sheet__sec">
          <h3>О сервере</h3>
          <dl className="sc-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>

        <div className="sc-sheet__actions">
          <a className="sc-btn sc-btn--primary" href={serverUrl(s)} target="_blank" rel="noopener noreferrer">Открыть на GameScout <Icon name="ext" size={18} /></a>
          {s.links?.site && <a className="sc-btn sc-btn--ghost" href={s.links.site} target="_blank" rel="noopener noreferrer nofollow">Сайт проекта <Icon name="ext" size={18} /></a>}
          {s.links?.discord && <a className="sc-btn sc-btn--ghost" href={s.links.discord} target="_blank" rel="noopener noreferrer nofollow">Discord <Icon name="ext" size={18} /></a>}
          {s.links?.telegram && <a className="sc-btn sc-btn--ghost" href={s.links.telegram} target="_blank" rel="noopener noreferrer nofollow">Telegram <Icon name="ext" size={18} /></a>}
        </div>
        <p className="sc-sheet__fine">Голосование, избранное и отзывы — на gamescout.online.</p>
      </div>
    </div>
  </div>
}
