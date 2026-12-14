import Image from "next/image";

export default function Loading() {
  return <div className="page-loader" aria-label="Loading"><div><Image src="/altarys-mark.png" alt="" width={52} height={52} unoptimized/><strong>ALTARYS<small>GROUP</small></strong></div><i><b /></i></div>;
}
