import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ART, FACETS } from '../data/art.js'
import {
  WORLD, SNAPSHOT_AT, inWorld, byOnline, isLive, upcoming, recentlyOpened, newest, byName, search,
  fmt, compact, fmtDate, plural, totalVotes, worldOnline, daysSince,
} from '../data/catalog.js'
import { Icon, Rail, TopCard, RankRow, FreshCard, UpcomingCard, ServerRow, DetailSheet } from './parts.jsx'
import { WORLD_COPY, allArt, serversWord } from './util.js'
import './showcase.css'

const PAGE = 12
const SORTS = [['online', 'По онлайну'], ['new', 'Новые'], ['az', 'А–Я']]
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function WorldPage({ world }) {
  const W = WORLD[world]
  const copy = WORLD_COPY[world]
  const all = useMemo(() => inWorld(world), [world])

  const [q, setQ] = useState('')
  const [facet, setFacet] = useState(null)
  const [sort, setSort] = useState('online')
  const [shown, setShown] = useState(PAGE)
  const [sheet, setSheet] = useState(null) // { s, closing }
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const opener = useRef(null)
  const listRef = useRef(null)
  const searchRef = useRef(null)

  useEffect(() => { setShown(PAGE) }, [q, facet, sort])
  useEffect(() => { setNoticeOpen(false); setMenuOpen(false) }, [world])

  // world-level facts for the hero
  const liveAll = byOnline(all)
  const onlineSum = worldOnline(world)
  const soonAll = upcoming(all)
  const openedAll = recentlyOpened(all)
  const addedMonth = newest(all).filter(s => daysSince(s.addedAt) <= 30)
  const fresh3 = soonAll.length
    ? [soonAll.length, plural(soonAll.length, ['скоро откроется', 'скоро откроются', 'скоро откроются'])]
    : openedAll.length ? [openedAll.length, plural(openedAll.length, ['открылся за 60 дней', 'открылись за 60 дней', 'открылись за 60 дней'])]
      : [addedMonth.length, plural(addedMonth.length, ['новый за месяц', 'новых за месяц', 'новых за месяц'])]

  // facet → everything below
  const facets = FACETS[world].map(f => ({ ...f, count: all.filter(s => s.chronicle === f.id).length })).filter(f => f.count > 0)
  const scoped = facet ? all.filter(s => s.chronicle === facet) : all
  const facetObj = facets.find(f => f.id === facet)
  const found = search(scoped, q)
  const searching = q.trim().length > 0

  const live = byOnline(scoped)
  const top = live.slice(0, 3)
  const more = live.slice(3, 10)
  const soon = upcoming(scoped)
  const opened = recentlyOpened(scoped).slice(0, 12)
  const added = world === 'l2' ? [] : newest(scoped).filter(s => daysSince(s.addedAt) <= 30).slice(0, 12)
  const voted = scoped.filter(s => s.votes > 0).sort((a, b) => b.votes - a.votes)

  const sorted = useMemo(() => {
    if (sort === 'az') return byName(found)
    if (sort === 'new') return newest(found)
    return [...byOnline(found), ...byName(found.filter(s => !isLive(s)))]
  }, [found, sort])
  const visible = sorted.slice(0, shown)

  const open = useCallback((s, el) => { opener.current = el; setSheet({ s, closing: false }) }, [])
  const close = useCallback(() => {
    setSheet(v => v && { ...v, closing: true })
    setTimeout(() => { setSheet(null); opener.current?.focus?.({ preventScroll: true }) }, reduced() ? 0 : 240)
  }, [])

  const toList = () => listRef.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
  const reset = () => { setQ(''); setFacet(null); searchRef.current?.focus() }
  const pickFacet = id => setFacet(cur => (cur === id ? null : id))
  const facetWord = { l2: 'хроники', mc: 'режима', gta: 'платформы' }[world]
  const noData = scoped.length - live.length

  return <div className="sc" data-w={world}>
    <header className="sc-topbar sc-wrap">
      <a className="sc-brand" href="https://gamescout.online/" target="_blank" rel="noopener noreferrer"><span className="sc-brand__mark" aria-hidden="true">GS</span>GameScout</a>
      <nav className="sc-crumbs" aria-label="Где вы"><span>Миры</span><Icon name="arrow" size={14} /><b>{W.name}</b></nav>
      <div className="sc-top-actions">
        <button type="button" className="sc-top-action" aria-label="Уведомления" aria-expanded={noticeOpen} onClick={() => { setNoticeOpen(v => !v); setMenuOpen(false) }}><Icon name="bell" size={20}/></button>
        <button type="button" className="sc-top-action" aria-label="Меню аккаунта" aria-expanded={menuOpen} onClick={() => { setMenuOpen(v => !v); setNoticeOpen(false) }}><Icon name={menuOpen ? "close" : "menu"} size={20}/></button>
        {noticeOpen && <div className="sc-popover" role="dialog" aria-label="Уведомления">
          <div className="sc-popover__head"><b>Уведомления</b><button type="button" aria-label="Закрыть" onClick={() => setNoticeOpen(false)}><Icon name="close" size={18}/></button></div>
          <p className="sc-popover__caption">Ближайшие открытия и выбор игроков</p>
          {soonAll.slice(0,4).map(s => <a key={s.id} href={`https://gamescout.online/server/${s.slug}`} target="_blank" rel="noopener noreferrer"><span><b>{s.name}</b><small>{fmtDate(s.launch?.at, { day: 'numeric', month: 'short' })} · открытие</small></span><Icon name="arrow" size={16}/></a>)}
          {soonAll.length === 0 && <p className="sc-popover__empty">Ближайших открытий пока нет.</p>}
          <a className="sc-popover__all" href={`https://gamescout.online/openings?game=${({l2:'lineage2',mc:'minecraft',gta:'gtarp'})[world]}`} target="_blank" rel="noopener noreferrer">Все открытия <Icon name="arrow" size={16}/></a>
        </div>}
        {menuOpen && <div className="sc-popover sc-menu" role="menu" aria-label="Быстрый доступ">
          <div className="sc-popover__head"><b>Быстрый доступ</b><button type="button" aria-label="Закрыть" onClick={() => setMenuOpen(false)}><Icon name="close" size={18}/></button></div>
          {[
            ['Личный кабинет','/account'],
            ['Настройки','/account?tab=settings'],
            ['Добавить сервер','/add-server'],
            ['Добавить клан или медиа','/add-group'],
            ['Поддержка','/help'],
          ].map(([label,path]) => <a key={path} href={`https://gamescout.online${path}`} target="_blank" rel="noopener noreferrer" role="menuitem"><b>{label}</b><Icon name="arrow" size={16}/></a>)}
        </div>}
      </div>
    </header>

    {/* ---------- HERO ---------- */}
    <section className="sc-hero sc-wrap" aria-labelledby="sc-h1">
      <div className="sc-hero__card">
        <picture className="sc-hero__pic">
          <source media="(min-width: 1100px)" srcSet={ART[world].hero.d} />
          <source media="(min-width: 640px)" srcSet={ART[world].hero.mid} />
          <img src={ART[world].hero.m} alt="" fetchpriority="high" />
        </picture>
        <div className="sc-hero__shade" aria-hidden="true" />
        <div className="sc-hero__content">
          <p className="sc-eyebrow sc-eyebrow--on-dark">{copy.eyebrow}</p>
          <h1 id="sc-h1" className="sc-hero__h1">{W.name}</h1>
          <p className="sc-hero__promise">{copy.promise}</p>
          <form className="sc-search" role="search" onSubmit={e => { e.preventDefault(); if (searching) toList() }}>
            <label className="sc-search__box">
              <Icon name="search" size={22} className="sc-search__ico" />
              <span className="sc-sr">Поиск сервера</span>
              <input ref={searchRef} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={copy.search} enterKeyHint="search" autoComplete="off" spellCheck="false" />
            </label>
            {q && <button type="button" className="sc-search__clear" onClick={() => { setQ(''); searchRef.current?.focus() }} aria-label="Очистить поиск"><Icon name="close" size={20} /></button>}
          </form>
          <div className="sc-hero__found-wrap" aria-live="polite">
            {searching && <button type="button" className="sc-hero__found" onClick={toList}>{found.length ? <>Найдено: {found.length} {serversWord(found.length)}{facetObj ? ` в ${facetObj.label}` : ''} — к списку</> : <>Ничего не нашли — что попробовать</>}<Icon name="down" size={16} /></button>}
          </div>
          <ul className="sc-hero__facts" aria-label="Мир в цифрах">
            <li><b>{fmt(all.length)}</b><span>{serversWord(all.length)}</span></li>
            <li><b>{compact(onlineSum)}</b><span>онлайн*</span></li>
            <li><b>{fresh3[0]}</b><span>{fresh3[1]}</span></li>
          </ul>
          <p className="sc-hero__note">* сумма свежих замеров по {liveAll.length} из {all.length} {serversWord(all.length)}. Где данных нет — число не придумываем.</p>
        </div>
      </div>
    </section>

    {/* ---------- FACETS ---------- */}
    <section className="sc-sec sc-wrap sc-facets" aria-labelledby="sc-facets-h">
      <div className="sc-sec__head">
        <div>
          <h2 id="sc-facets-h" className="sc-h2">{W.facetPrompt}</h2>
          <p className="sc-lead">Нажми на карточку — всё ниже покажет только её серверы.</p>
        </div>
      </div>
      <div className="sc-facets__grid" role="group" aria-label={W.facetPrompt} style={{ '--n': facets.length + 1 }}>
        <FacetTile label={copy.all} note="Весь мир сразу" count={all.length} art={allArt(world)} on={!facet} onClick={() => setFacet(null)} />
        {facets.map(f => <FacetTile key={f.id} label={f.label} note={f.note} count={f.count} art={f.art(800)} on={facet === f.id} onClick={() => pickFacet(f.id)} />)}
      </div>
      <p className="sc-facets__status" aria-live="polite">
        {facetObj
          ? <>Показаны только {facetWord} <b>{facetObj.label}</b> — {facetObj.count} {serversWord(facetObj.count)}. <button type="button" className="sc-link" onClick={() => setFacet(null)}>Показать все</button></>
          : <>Показаны все {all.length} {serversWord(all.length)} мира {W.name}.</>}
      </p>
    </section>

    {!searching && <>
      {/* ---------- NOW PLAYING ---------- */}
      {top.length > 0 ? <section className="sc-sec sc-wrap" aria-labelledby="sc-top-h">
        <div className="sc-sec__head">
          <div>
            <p className="sc-eyebrow"><i className="sc-dot" aria-hidden="true" />Живой онлайн</p>
            <h2 id="sc-top-h" className="sc-h2">Сейчас играют</h2>
            <p className="sc-lead">{copy.topLead}</p>
          </div>
        </div>
        <div className={`sc-tops sc-tops--${top.length}`}>
          {top.map((s, i) => <TopCard key={s.id} s={s} rank={i + 1} world={world} onOpen={open} />)}
        </div>
        {more.length > 0 && <div className="sc-more">
          <h3 className="sc-h3">Дальше по онлайну</h3>
          <ol className="sc-ranks">{more.map((s, i) => <RankRow key={s.id} s={s} rank={i + 4} world={world} onOpen={open} />)}</ol>
        </div>}
        {noData > 0 && <p className="sc-fine">Места — только по свежему посчитанному онлайну. У {noData} {serversWord(noData)} данных сейчас нет — они в полном списке ниже.</p>}
      </section> : <section className="sc-sec sc-wrap"><div className="sc-quiet"><h2 className="sc-h3">Сейчас играют</h2><p>Для {facetWord} {facetObj?.label} пока нет свежих замеров онлайна — мы не расставляем места наугад. Все серверы — в списке ниже.</p></div></section>}

      {/* ---------- FRESH STARTS ---------- */}
      {(soon.length > 0 || opened.length > 0 || added.length > 0) && <section className="sc-sec sc-wrap" aria-labelledby="sc-fresh-h">
        <div className="sc-sec__head">
          <div>
            <p className="sc-eyebrow">Свежие старты</p>
            <h2 id="sc-fresh-h" className="sc-h2">{soon.length || opened.length ? 'Начни с нуля вместе со всеми' : 'Новые в каталоге'}</h2>
            <p className="sc-lead">{soon.length || opened.length ? 'На свежем сервере у всех равный старт — лучший момент зайти.' : 'Недавно добавленные серверы — загляни первым.'}</p>
          </div>
        </div>
        {soon.length > 0 && <div className="sc-soons">{soon.slice(0, 2).map(s => <UpcomingCard key={s.id} s={s} world={world} onOpen={open} art={world === 'l2' ? ART.l2.tower.d : ART[world].hero.mid} />)}</div>}
        {opened.length > 0 && <>
          <h3 className="sc-h3 sc-rail-title">Недавно открылись</h3>
          <Rail label="Недавно открылись">{opened.map(s => <FreshCard key={s.id} s={s} world={world} kind="opened" onOpen={open} />)}</Rail>
        </>}
        {added.length > 0 && <Rail label="Новые в каталоге">{added.map(s => <FreshCard key={s.id} s={s} world={world} kind="added" onOpen={open} />)}</Rail>}
      </section>}

      {/* ---------- VOTES (honest invitation) ---------- */}
      <section className="sc-sec sc-wrap" aria-labelledby="sc-vote-h">
        <div className="sc-vote">
          <img className="sc-vote__bg" src={ART[world].people[0].bg} alt="" loading="lazy" />
          {ART[world].people[0].hero && <img className="sc-vote__hero" src={ART[world].people[0].hero} alt="" loading="lazy" />}
          <div className="sc-vote__body">
            <p className="sc-eyebrow sc-eyebrow--on-dark">Выбор игроков</p>
            <h2 id="sc-vote-h" className="sc-vote__h">Топ выбирают игроки</h2>
            {voted.length > 0
              ? <ol className="sc-vote__list">{voted.slice(0, 5).map(s => <li key={s.id}><button type="button" onClick={e => open(s, e.currentTarget)}>{s.name}<span>{fmt(s.votes)} {plural(s.votes, ['голос', 'голоса', 'голосов'])}</span></button></li>)}</ol>
              : <p className="sc-vote__p">Голосование открыто на gamescout.online. Рейтинг появится здесь, когда наберутся первые голоса — поддержи свой сервер.</p>}
            <a className="sc-btn sc-btn--light" href={W.liveSite} target="_blank" rel="noopener noreferrer">Голосовать на gamescout.online <Icon name="ext" size={18} /></a>
            {totalVotes(all) === 0 && <p className="sc-vote__fine">Голосов пока нет — поэтому и пьедестала нет.</p>}
          </div>
        </div>
      </section>
    </>}

    {/* ---------- ALL SERVERS ---------- */}
    <section className="sc-sec sc-wrap sc-all" aria-labelledby="sc-all-h" ref={listRef}>
      <div className="sc-sec__head sc-all__head">
        <div>
          <p className="sc-eyebrow">{searching ? 'Поиск' : 'Каталог'}</p>
          <h2 id="sc-all-h" className="sc-h2">{searching ? <>Результаты: «{q.trim()}»</> : 'Все серверы'}</h2>
          <p className="sc-lead">{found.length} {serversWord(found.length)}{facetObj ? ` · ${facetObj.label}` : ''}</p>
        </div>
        {found.length > 1 && <div className="sc-seg" role="group" aria-label="Сортировка">
          {SORTS.map(([id, label]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>)}
        </div>}
      </div>
      {(facetObj || searching) && <div className="sc-chips" aria-label="Активные фильтры">
        {facetObj && <button type="button" className="sc-chip" onClick={() => setFacet(null)} aria-label={`Убрать фильтр ${facetObj.label}`}>{facetObj.label}<Icon name="close" size={16} /></button>}
        {searching && <button type="button" className="sc-chip" onClick={() => setQ('')} aria-label="Убрать поиск">«{q.trim()}»<Icon name="close" size={16} /></button>}
      </div>}

      {found.length === 0 ? <div className="sc-empty">
        <img src={ART[world].avatar} alt="" className="sc-empty__img" />
        <h3>Ничего не нашли{searching ? <> по «{q.trim()}»</> : null}</h3>
        <p>Проверь написание{facetObj ? <> или поищи во всех {({ l2: 'хрониках', mc: 'режимах', gta: 'платформах' })[world]} — сейчас выбрано «{facetObj.label}»</> : null}. Ищем по названию, {world === 'l2' ? 'рейтам и хронике' : world === 'mc' ? 'версии и IP-адресу' : 'платформе'}.</p>
        <button type="button" className="sc-btn sc-btn--primary" onClick={reset}>Сбросить поиск и фильтры</button>
      </div> : <>
        <ul className="sc-rows">{visible.map(s => <ServerRow key={s.id} s={s} world={world} onOpen={open} />)}</ul>
        {sorted.length > shown && <button type="button" className="sc-btn sc-btn--wide" onClick={() => setShown(sorted.length)}>Показать все {sorted.length} {serversWord(sorted.length)}<Icon name="down" size={18} /></button>}
      </>}
    </section>

    <footer className="sc-foot sc-wrap">
      <p>Данные — снимок публичного каталога gamescout.online от {fmtDate(SNAPSHOT_AT, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} (МСК). Онлайн показываем только там, где он реально посчитан, и всегда пишем, кто считал.</p>
      <a className="sc-link" href={W.liveSite} target="_blank" rel="noopener noreferrer">{W.name} на gamescout.online <Icon name="ext" size={16} /></a>
    </footer>

    <nav className="sc-mobile-nav" aria-label="Основная навигация">
      {[
        ['home','Главная',`https://gamescout.online/${({l2:'lineage-2',mc:'minecraft',gta:'gta-rp'})[world]}`],
        ['servers','Каталог',`https://gamescout.online/catalog?game=${({l2:'lineage2',mc:'minecraft',gta:'gtarp'})[world]}`],
        ['trophy','ТОП',`https://gamescout.online/rating?game=${({l2:'lineage2',mc:'minecraft',gta:'gtarp'})[world]}`],
        ['cal','Открытия',`https://gamescout.online/openings?game=${({l2:'lineage2',mc:'minecraft',gta:'gtarp'})[world]}`],
        ['heart','Избранное','https://gamescout.online/favorites'],
      ].map(([icon,label,href], index) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={index === 0 ? 'is-active' : ''} aria-current={index === 0 ? 'page' : undefined}>
        <Icon name={icon} size={21}/><span>{label}</span>
      </a>)}
    </nav>
    {sheet && <DetailSheet s={sheet.s} world={world} closing={sheet.closing} onClose={close} />}
  </div>
}

function FacetTile({ label, note, count, art, on, onClick }) {
  return <button type="button" className={`sc-tile ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={onClick}>
    <span className="sc-tile__art"><img src={art} alt="" loading="lazy" /></span>
    <span className="sc-tile__shade" aria-hidden="true" />
    <span className="sc-tile__check" aria-hidden="true"><Icon name="check" size={18} /></span>
    <span className="sc-tile__count">{count} {serversWord(count)}</span>
    <span className="sc-tile__txt">
      <b>{label}</b>
      <small>{note}</small>
    </span>
  </button>
}
