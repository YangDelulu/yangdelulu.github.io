const paths = {
  stories: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  dota: 'M4 3l4 1 11 12-3 3L4 7zM14 21l7-7m-3 4 4 4M3 21l4-4m-4-3 7 7M6 16l3-3m5-5 4-4 3-1-1 4-4 4',
  deadlock: 'M2 12Q12-4 22 12 12 28 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M5 4l1 2m12 12 1 2M19 4l-1 2M6 18l-1 2',
  poe1: 'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15M4.5 15l1-2m5-3 2 1m6-2 1-1',
  poe2: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM17 6l-3 8-7 4 3-8zM10 10l4 4',
  editor: 'M6 2v15a1 1 0 0 0 1 1h15M2 6h15a1 1 0 0 1 1 1v15M10 14l4-4',
  backgrounds: 'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M6 17l4-5 3 3 2-2 3 4M16 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  colors: 'M13 6l4-4a3.54 3.54 0 0 1 5 5l-4 4M11 5l8 8M12 7l-9 9-1 6 6-1 9-9M7 14h7',
  pdf: 'M6 2h9l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM14 2v6h6M8 13h8m-8 4h5',
  braille: ['9 5', '18 5', '9 12', '18 12', '9 19', '18 19']
    .map(point => `M${point}a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0`).join(''),
  units: 'M2 16 16 2l6 6L8 22zM6 12l3 3m0-6 2 2m1-5 3 3',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  qr: 'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h-3zM21 14v3m-7 4h3m4 0v-.1',
  about: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0',
  arrow: 'M5 19 19 5M6 5h13v13',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  close: 'M6 6l12 12M6 18 18 6',
  upload: 'M12 16V3m-6 6 6-6 6 6M3 15v4q0 2 2 2h14q2 0 2-2v-4',
}

export default function Icon({ name, size = 22 }: { name: keyof typeof paths, size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}
