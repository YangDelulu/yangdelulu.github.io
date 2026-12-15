import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { destinations } from '../destinations'
import Icon from './Icon'
import './SiteSearch.css'

export default function SiteSearch() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const { pathname } = useLocation()
  const terms = query.toLowerCase().trim().split(/\s+/)
  const matches = destinations.filter(({ title, note, to }) =>
    terms.every(term => `${title} ${note} ${to}`.toLowerCase().includes(term)))

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return
      if (document.querySelector('[aria-modal="true"], dialog[open]') ||
          (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return
      event.preventDefault()
      dialog.current?.showModal()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  return <>
    <button className="search-trigger" aria-label="Search site" aria-keyshortcuts="/" aria-haspopup="dialog"
      onClick={() => dialog.current?.showModal()}>
      <Icon name="search" size={17} /><span>Search</span><kbd>/</kbd>
    </button>
    {createPortal(<dialog ref={dialog} className="site-search" aria-label="Search site" onClose={() => setQuery('')}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className="search-field">
        <Icon name="search" />
        <input autoFocus type="search" aria-label="Find a page" placeholder="Find a tool, story or page"
          value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return
            const first = dialog.current?.querySelector('a')
            if (event.key === 'Enter') first?.click()
            if (event.key === 'ArrowDown') { event.preventDefault(); first?.focus() }
          }} />
        <button aria-label="Close search" onClick={() => dialog.current?.close()}><Icon name="close" size={18} /></button>
      </div>
      <div className="search-results" onKeyDown={event => {
        if (!(event.target instanceof HTMLAnchorElement)) return
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault()
          const sibling = event.key === 'ArrowUp'
            ? event.target.previousElementSibling ?? dialog.current?.querySelector('input')
            : event.target.nextElementSibling
          if (sibling instanceof HTMLElement) sibling.focus()
        }
      }}>
        {matches.map(item => <Link to={item.to} key={item.id} aria-current={item.to === pathname ? 'page' : undefined}
          onClick={() => dialog.current?.close()}>
          <span style={{ color: item.color }}><Icon name={item.id} size={19} /></span>
          {item.title}
          <small>{item.note}</small>
        </Link>)}
        {!matches.length && <p role="status">No pages found. Try a different word.</p>}
      </div>
    </dialog>, document.body)}
  </>
}
