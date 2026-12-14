type IconProps = { className?: string };

export function ArrowUpRightIcon({ className = "icon-arrow" }: IconProps) {
  return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" focusable="false" className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M9 6h9v9"/></svg>;
}

export function ArrowLeftIcon({ className = "icon-arrow" }: IconProps) {
  return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" focusable="false" className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18"/></svg>;
}

export function ArrowRightIcon({ className = "icon-arrow" }: IconProps) {
  return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" focusable="false" className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 7 7-7 7M21 12H3"/></svg>;
}

export function ArrowDownIcon({ className = "icon-arrow" }: IconProps) {
  return <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" focusable="false" className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="m5 14 7 7 7-7M12 21V3"/></svg>;
}

export function DirectionIcon({direction="up-right"}:{direction?:"up-right"|"down-right"|"left"|"right"|"down"|"up"|"refresh"}) {
 const paths={"up-right":"M6 18 18 6M9 6h9v9","down-right":"M6 6l12 12M9 18h9V9",left:"m10 5-7 7 7 7M3 12h18",right:"m14 5 7 7-7 7M21 12H3",down:"m5 14 7 7 7-7M12 21V3",up:"m5 10 7-7 7 7M12 3v18",refresh:"M20 7v5h-5M20 12a8 8 0 1 0-2 5"};
 return <svg className="icon-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[direction]}/></svg>;
}

export function ControlIcon({name}:{name:"plus"|"minus"|"compass"|"gyro"|"expand"|"close"}) {
 const paths={plus:"M12 5v14M5 12h14",minus:"M5 12h14",compass:"m16 8-3 5-5 3 3-5 5-3M12 2v2M12 20v2M2 12h2M20 12h2",gyro:"M4 8a9 9 0 0 1 16 0M20 16a9 9 0 0 1-16 0M4 4v4h4M20 20v-4h-4M10 7h4v10h-4z",expand:"M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5",close:"m6 6 12 12M18 6 6 18"};
 return <svg className="icon-control" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]}/></svg>;
}
