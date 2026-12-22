import { Mascot } from "@/client/ui/Mascot";
import { Scene } from "@/client/ui/bits";
export default function NotFound() { return <Scene className="grid min-h-dvh place-items-center text-center"><div><Mascot mood="shock" size={170} /><h1 className="display text-5xl">Бул жерде эч нерсе жок</h1><a className="btn no-underline" href="/">Башкы бетке</a></div></Scene>; }
