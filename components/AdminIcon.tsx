/** Small, consistent interface icons for the private workspace. */
export function AdminIcon({name}:{name:string}) {
  const paths:Record<string,string>={
    Dashboard:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    Projects:"M4 21V7l8-4v18 M12 9h8v12 M2 21h20 M7 8v2 M7 13v2 M16 12v2 M16 17v2",
    Units:"M3 11l9-8 9 8 M5 10v11h14V10 M9 21v-7h6v7",
    "3D Models":"M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5",
    "360 Tours":"M3 8c4-4 14-4 18 0v8c-4 4-14 4-18 0z M3 8c4 4 14 4 18 0 M12 10v8",
    Media:"M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M16 7h.01",
    Leads:"M3 5h18v14H3z M3 5l9 8 9-8",
    "Knowledge Base":"M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1z M12 5v15",
    Settings:"M4 7h16 M4 17h16 M8 4v6 M16 14v6",
    plus:"M12 5v14 M5 12h14", right:"M4 12h16 M14 6l6 6-6 6",
    external:"M14 3h7v7 M21 3L10 14 M10 3H3v18h18v-7",
    close:"M6 6l12 12 M18 6L6 18", menu:"M4 6h16 M4 12h16 M4 18h16",
    search:"M21 21l-6-6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0",
    logout:"M9 3H3v18h6 M9 12h12 M16 7l5 5-5 5"
  };
  return <svg className="admin-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]||paths.Dashboard}/></svg>;
}
