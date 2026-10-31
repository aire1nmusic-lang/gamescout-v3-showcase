import { SNAPSHOT_AT, WORLD, facetOf, isLive, counted, fmt, plural, ratesLabel } from '../data/catalog.js'
import { FACETS, ART } from '../data/art.js'

const snap = Date.parse(SNAPSHOT_AT)
const B = import.meta.env.BASE_URL

/** "12 мин назад" relative to the snapshot time (never to the viewer's clock). */
export function ago(iso) {
  if (!iso) return ''
  const min = Math.max(0, Math.round((snap - Date.parse(iso)) / 60000))
  if (min < 2) return 'только что'
  if (min < 60) return `${min} мин назад`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} ${plural(h, ['час', 'часа', 'часов'])} назад`
  const d = Math.round(h / 24)
  return `${d} ${plural(d, ['день', 'дня', 'дней'])} назад`
}

/** Facet label for a server; L2 servers outside the 5 chronicles fall back to their own version (C4, Gracia Epilogue…). */
export const facetLabel = s => facetOf(s)?.label ?? (s.world === 'l2' ? s.version : null)

/** Short "what is it" line under the server name. */
export function subline(s) {
  const parts = []
  const f = facetLabel(s)
  if (f) parts.push(f)
  if (s.world === 'l2') { const r = ratesLabel(s); if (r) parts.push(r) }
  if (s.world === 'mc' && s.version && s.version !== f) parts.push(s.version)
  return parts.join(' · ')
}

/** Online state in words: { live, value, who, when, label }. */
export function onlineOf(s) {
  if (isLive(s)) return { live: true, value: s.online.current, text: fmt(s.online.current), who: counted(s), when: ago(s.online.checkedAt) }
  if (s.online.status === 'OFFLINE') return { live: false, text: 'не ответил', who: 'при последней проверке', when: ago(s.online.checkedAt) }
  return { live: false, text: 'нет данных', who: '', when: '' }
}

/** Art for a server card: its facet art, otherwise the world's key art. */
export const artOf = (s, size = 800) => {
  const f = FACETS[s.world].find(x => x.id === s.chronicle)
  return f ? f.art(size) : ART[s.world].hero.mid
}

/** "Все" tile art. L2 has a dedicated approved "all chronicles" piece in the site's media. */
export const allArt = world => world === 'l2' ? `${B}media/worlds/lineage-2/chronicle-all-approved-v1-800.webp` : ART[world].hero.mid

export const WORLD_COPY = {
  l2: {
    eyebrow: 'Мир Lineage 2',
    promise: 'Найди сервер своей хроники и рейтов — классика, новые старты и живой онлайн в одном месте.',
    search: 'Название или рейты',
    all: 'Все хроники',
    topLead: 'Где больше всего игроков прямо сейчас — по свежим замерам.',
  },
  mc: {
    eyebrow: 'Мир Minecraft',
    promise: 'Выживание, анархия, мини-игры. Выбирай режим, копируй IP и заходи играть.',
    search: 'Название, версия, IP',
    all: 'Все режимы',
    topLead: 'Самые людные серверы прямо сейчас. Нажми — и узнай, как зайти.',
  },
  gta: {
    eyebrow: 'Мир GTA RP',
    promise: 'Ролевые серверы GTA V: выбирай платформу, город и свою историю.',
    search: 'Название или платформа',
    all: 'Все платформы',
    topLead: 'Где сейчас больше всего игроков — по ответу самих серверов.',
  },
}

export const facetNoun = world => ({ l2: ['хроника', 'хроники', 'хроник'], mc: ['режим', 'режима', 'режимов'], gta: ['платформа', 'платформы', 'платформ'] })[world]
export const serversWord = n => plural(n, ['сервер', 'сервера', 'серверов'])
export const worldName = w => WORLD[w].name

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {
    try {
      const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok
    } catch { return false }
  }
}
