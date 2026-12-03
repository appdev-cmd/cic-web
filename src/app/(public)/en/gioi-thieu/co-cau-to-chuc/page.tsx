import { permanentRedirect } from 'next/navigation';

export default function EnCoCauToChucRedirect() {
  permanentRedirect('/en/about?tab=structure');
}
