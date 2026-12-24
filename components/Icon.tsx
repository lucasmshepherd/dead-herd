const icons = {
  play: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        d="M5 3Q5 1 7 2L22 11Q23.5 12 22 13L7 22Q5 23 5 21Z"
      />
    </>
  ),
  pause: (
    <>
      <path stroke="none" fill="currentColor" d="M5 3h5v18H5zm9 0h5v18h-5z" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m9 10.4 6-3.7M9 13.6l6 3.7" />
    </>
  ),
  text: (
    <>
      <path d="M4 5h16M4 10h11M4 15h16M4 20h8" />
    </>
  ),
  queue: (
    <>
      <path d="M2 5h18M2 11h9M2 17h9" />
      <path fill="currentColor" d="M16 11v9l6-4.5Z" />
    </>
  ),
  close: (
    <>
      <path d="M5 5l14 14M5 19 19 5" />
    </>
  ),
  next: (
    <>
      <path fill="currentColor" stroke="none" d="M4 4v16l12-8zm13 0h3v16h-3z" />
    </>
  ),
  link: (
    <>
      <path d="m10 14 4-4m-4-2 4-4a4.24 4.24 0 0 1 6 6l-4 4M8 10l-4 4a4.24 4.24 0 0 0 6 6l4-4" />
    </>
  ),
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {icons[name]}
    </svg>
  );
}
