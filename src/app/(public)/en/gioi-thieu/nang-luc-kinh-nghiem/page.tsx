import { permanentRedirect } from 'next/navigation';

export default function EnNangLucKinhNghiemRedirect() {
  permanentRedirect('/en/about?tab=experience');
}
