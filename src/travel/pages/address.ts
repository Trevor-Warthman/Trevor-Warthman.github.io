/* The search box keeps its words in the address, so going back from a result returns to the same search. */
export const readAsked = () => new URLSearchParams(window.location.search)
export const writeAsked = (query: string) => { try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`) } catch { /* Safari allows only so many changes in a row */ } }
