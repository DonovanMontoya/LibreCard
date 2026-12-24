const paths={
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3',
  cube:'M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10',
  play:'M6 3v18l15-9Z',pause:'M8 4v16M16 4v16',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  edit:'M14 5l5 5M4 16 16.5 3.5a2.83 2.83 0 014 4L8 20l-5 1z',
  undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6M20 11H10q-7 0-7 8',
  saved:'M7 19a5 5 0 01-1.5-9.8 7 7 0 0113.3 1.1A4.4 4.4 0 0118 19M9 15l2 2 5-5',
  eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 11-6 0 3 3 0 016 0',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  print:'M6 8V3h12v5M6 18H4a2 2 0 01-2-2v-6a2 2 0 012-2h16a2 2 0 012 2v6a2 2 0 01-2 2h-2M6 14h12v7H6zM17 11h1',
  Templates:'M3 4q0-1 1-1h5q1 0 1 1v6H3zM14 3h6q1 0 1 1v6h-7zM3 14h7v7H4q-1 0-1-1zM14 14h7v6q0 1-1 1h-6z',
  Text:'M4 7V4h16v3M12 4v16M8 20h8',
  Artwork:'M7 3l5 8H2zM12 14h8v7h-8zM9 18a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0M17 3v7m-3.5-3.5h7',
  Photos:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM3 17l5-5 5 5 3-3 5 5M17 8a2 2 0 11-4 0 2 2 0 014 0',
  Colors:'M12 2a10 10 0 100 20c5 0 1-5 4-6 2-.7 6 1 6-5q0-8-10-9ZM7 11h.3M10 7h.3M15 7.5h.3M18 11h.3',
  Help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 016 0c0 2-3 2-3 5m0 3v.2',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',minus:'M5 12h14',plus:'M4 12h16M12 4v16',
  size:'M2 15L15 2l7 7-13 13zM6 11l3 3M9 8l2 2m1-5 3 3',
  fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  Front:'M5 3h14v18H5zM8 3v18', Inside:'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',Back:'M5 3h14v18H5zM16 3v18',
  check:'M4 12l5 5L20 6', search:'M18 10.5a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0M16 16l5 5',close:'M6 6l12 12M6 18 18 6',
  remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  duplicate:'M9 9h12v12H9zM5 15H3V3h12v2',raise:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
  upload:'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5'
}
const icon=k=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
for(const i of document.querySelectorAll('[data-i]'))i.outerHTML=icon(i.dataset.i)
