import { Fragment, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { SiteLink } from '../../../router'
import { Entry, Go, Mark, useKept, type Group, type Item } from './shared'
import './small.css'

/** Every smaller kind is a block of its own, under the name of its big kind. A block with a good photo wears it on top. The plus drops the rest of its list down right under the block. */
export function Small({ list }: { list: Group[] }) {
  return <div className="ks">{list.map((group) => <Kind key={group.id} group={group} />)}</div>
}

function Kind({ group }: { group: Group }) {
  const [open, setOpen] = useKept(`home-${group.id}`, ''), pressed = useRef<{ button: HTMLElement; top: number } | null>(null)
  /* one list is open at a time in each big kind. When another one above closes, the plus you pressed stays under your finger */
  useLayoutEffect(() => {
    const was = pressed.current
    pressed.current = null
    if (was) window.scrollBy({ top: was.button.getBoundingClientRect().top - was.top, behavior: 'instant' })
  }, [open])
  /* the ones with a photo stand together, so none is left tall and empty beside one */
  const parts = [...group.parts].sort((a, b) => Number(!a.items.some((item) => item.pic)) - Number(!b.items.some((item) => item.pic)))
  return (
    <section className={`ks-n${parts.length}`} style={{ '--c': group.color, '--parts': Math.max(2, parts.length) } as CSSProperties}>
      <h2>{group.word}</h2>
      <ul className="ks-row">{parts.map((part, i) => {
        const lead = part.items.find((item) => item.pic), all = lead ? [lead, ...part.items.filter((item) => item !== lead)] : part.items, few = lead ? 3 : 5
        /* a plus for a single thing would take as much room as the thing */
        const shown = all.length === few + 1 ? all : all.slice(0, few), rest: Item[] = all.slice(shown.length), is = open === part.id && rest.length > 0, color = { '--c': part.color } as CSSProperties
        return (
          <Fragment key={part.id}>
            <li style={color} className={`${is ? 'is-open' : ''}${i % 2 ? ' is-right' : i === parts.length - 1 ? ' is-alone' : ''}${i > 2 ? ' is-late' : ''}`}>
              {lead ? <SiteLink className="ks-pic" href={lead.href} aria-hidden="true" tabIndex={-1}><img src={lead.pic!.src} alt="" loading="lazy" /></SiteLink> : null}
              <div><h3>{part.word}</h3><ul>{shown.map((item) => <li key={item.id}><Entry item={item} /></li>)}</ul>{rest.length ? <button type="button" className="ks-more" aria-expanded={is} aria-controls={is ? `more-${part.id}` : undefined} aria-label={`${rest.length} more, ${part.word}`} onClick={(event) => { pressed.current = { button: event.currentTarget, top: event.currentTarget.getBoundingClientRect().top }; setOpen(is ? '' : part.id) }}>{rest.length} more<Mark open={is} /></button> : null}</div>
            </li>
            {is ? <li className="ks-rest" id={`more-${part.id}`} style={color}><ul>{rest.map((item) => <li key={item.id}><Entry item={item} /></li>)}</ul><Go href={part.href}>{part.word} on one page</Go></li> : null}
          </Fragment>
        )
      })}</ul>
    </section>
  )
}
