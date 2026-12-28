import type { ReactNode } from "react";

type Theme = { start: string; end: string; accent: string; trim: string };

const themes: Record<string, Theme> = {
  "neon-drift": { start:"#18204d", end:"#090f22", accent:"#35e4ff", trim:"#f55fc9" },
  "orbit-breaker": { start:"#152c60", end:"#0b1027", accent:"#6bd8ff", trim:"#bda2ff" },
  "migrated-memory": { start:"#4c2b58", end:"#17152b", accent:"#f5bd83", trim:"#e9a5e4" },
  "migrated-mines": { start:"#3a465e", end:"#11192a", accent:"#ffbb73", trim:"#e5d39a" },
  "migrated-merge": { start:"#51304e", end:"#17172b", accent:"#ffd17b", trim:"#d99aca" },
  "migrated-snake": { start:"#145441", end:"#071f26", accent:"#9aff9d", trim:"#56d99a" },
  "migrated-simon": { start:"#203a5c", end:"#10172b", accent:"#7ce8ff", trim:"#f6d36e" },
  "migrated-math": { start:"#2c4775", end:"#10172b", accent:"#89c6ff", trim:"#f6d77e" },
  "migrated-scramble": { start:"#57355c", end:"#17172c", accent:"#ffb486", trim:"#f8d888" },
  "migrated-capitals": { start:"#174e68", end:"#101c31", accent:"#83ddff", trim:"#ffe0a1" },
  "migrated-typing": { start:"#233b61", end:"#0d172a", accent:"#82cdff", trim:"#c5b8ff" },
  "migrated-runner": { start:"#1c4a4e", end:"#0b1b2a", accent:"#8af0d4", trim:"#ffcc7c" },
  "migrated-catch": { start:"#393b70", end:"#11162d", accent:"#91dfff", trim:"#ffda82" },
  "migrated-pursuit": { start:"#51283e", end:"#17172b", accent:"#ff7984", trim:"#ffd08a" },
  "migrated-nightshift": { start:"#153e68", end:"#08162c", accent:"#63d4ff", trim:"#ffda9a" },
  "migrated-moto": { start:"#513344", end:"#141a2d", accent:"#ffad76", trim:"#ffe0a4" },
  "migrated-garden": { start:"#1b593c", end:"#0b1d27", accent:"#93f0a7", trim:"#dbf49c" },
  "migrated-forge": { start:"#4b2c45", end:"#18162b", accent:"#ff9c82", trim:"#c9eaff" },
  "migrated-strikers": { start:"#176047", end:"#0a1d28", accent:"#85f0bd", trim:"#f7e2a2" },
  "migrated-skybound": { start:"#2a5b86", end:"#101b38", accent:"#8addff", trim:"#f3e2a7" },
  "migrated-void": { start:"#1a2d62", end:"#080f28", accent:"#7bd8ff", trim:"#b6a5ff" },
  "migrated-chess": { start:"#444761", end:"#15192e", accent:"#f0dfbd", trim:"#b4c0e5" },
  "migrated-cards": { start:"#542b4e", end:"#17152c", accent:"#ffd097", trim:"#f1a9d1" }
};

const scenes: Record<string, ReactNode> = {
  "neon-drift": <g>
    <path d="M70 445 C240 320 425 270 585 257 C735 245 840 160 955 65" fill="none" stroke="#172d48" strokeWidth="155" strokeLinecap="round"/>
    <path d="M70 445 C240 320 425 270 585 257 C735 245 840 160 955 65" fill="none" stroke="#e6fbff" strokeOpacity=".75" strokeWidth="5" strokeDasharray="34 30"/>
    <g transform="translate(410 250) rotate(-13)"><path d="M-190 65 L-155 14 Q-130 -8 -78 -16 L38 -22 Q90 -18 132 13 L176 46 L183 73 L-190 73Z" fill="#16d5ed" stroke="#c4fbff" strokeWidth="6"/><path d="M-68 -12 L25 -15 L80 20 L-97 20Z" fill="#07172b" stroke="#c4fbff" strokeWidth="4"/><path d="M-175 45 L-104 38 M106 40 L170 50" stroke="#ff5dca" strokeWidth="9"/><circle cx="-120" cy="75" r="34" fill="#070b18" stroke="#b9f8ff" strokeWidth="9"/><circle cx="124" cy="75" r="34" fill="#070b18" stroke="#b9f8ff" strokeWidth="9"/></g>
  </g>,
  "orbit-breaker": <g>
    <circle cx="500" cy="265" r="129" fill="#315ba0" stroke="#8eeaff" strokeWidth="8"/>
    <path d="M360 220 Q500 135 642 220 M365 315 Q500 405 636 315" fill="none" stroke="#a4deff" strokeWidth="15" opacity=".4"/>
    <ellipse cx="500" cy="265" rx="276" ry="74" fill="none" stroke="#b7a0ff" strokeWidth="14" transform="rotate(-22 500 265)"/>
    <g fill="#83dfff" stroke="#e4fbff" strokeWidth="5"><rect x="285" y="82" width="112" height="42" rx="9"/><rect x="424" y="68" width="112" height="42" rx="9"/><rect x="563" y="82" width="112" height="42" rx="9"/></g>
    <path d="M430 420 L500 355 L570 420Z" fill="#efcaff" stroke="#fff" strokeWidth="5"/>
    <circle cx="762" cy="145" r="22" fill="#ffe7a1"/>
  </g>,
  "migrated-memory": <g>
    <g transform="translate(300 270) rotate(-12)"><rect x="-82" y="-125" width="164" height="250" rx="24" fill="#a66dc9" stroke="#f4d7ff" strokeWidth="7"/><path d="M-42 -75 L42 75 M42 -75 L-42 75" stroke="#fff1ff" strokeWidth="15"/></g>
    <g transform="translate(515 255) rotate(8)"><rect x="-82" y="-125" width="164" height="250" rx="24" fill="#e3aa67" stroke="#fff0c6" strokeWidth="7"/><circle r="44" fill="#fff1cf"/><path d="M-30 0 L-6 26 L38 -30" fill="none" stroke="#835cb8" strokeWidth="13"/></g>
    <g transform="translate(730 275) rotate(15)"><rect x="-82" y="-125" width="164" height="250" rx="24" fill="#438ebf" stroke="#dff5ff" strokeWidth="7"/><path d="M0 -55 L18 -12 L62 0 L18 15 L0 58 L-15 15 L-60 0 L-15 -12Z" fill="#e1f7ff"/></g>
  </g>,
  "migrated-mines": <g>
    <g fill="#53647e" stroke="#adbed6" strokeWidth="5"><rect x="240" y="115" width="100" height="100" rx="12"/><rect x="355" y="115" width="100" height="100" rx="12"/><rect x="470" y="115" width="100" height="100" rx="12"/><rect x="585" y="115" width="100" height="100" rx="12"/><rect x="240" y="230" width="100" height="100" rx="12"/><rect x="355" y="230" width="100" height="100" rx="12"/><rect x="470" y="230" width="100" height="100" rx="12"/><rect x="585" y="230" width="100" height="100" rx="12"/><rect x="240" y="345" width="100" height="100" rx="12"/><rect x="355" y="345" width="100" height="100" rx="12"/><rect x="470" y="345" width="100" height="100" rx="12"/><rect x="585" y="345" width="100" height="100" rx="12"/></g>
    <circle cx="520" cy="280" r="38" fill="#151c2a" stroke="#ffbf77" strokeWidth="7"/><path d="M520 216 V238 M520 322 V344 M456 280 H478 M562 280 H584 M474 234 L490 250 M550 310 L566 326 M474 326 L490 310 M550 250 L566 234" stroke="#ffd08a" strokeWidth="9" strokeLinecap="round"/>
    <path d="M280 180 L312 132 L344 180Z" fill="#ffe08c"/>
  </g>,
  "migrated-merge": <g>
    <g transform="rotate(-9 500 260)"><rect x="226" y="120" width="140" height="140" rx="20" fill="#805db7" stroke="#e7d1ff" strokeWidth="6"/><rect x="410" y="120" width="140" height="140" rx="20" fill="#d39162" stroke="#ffe3ae" strokeWidth="6"/><rect x="594" y="120" width="140" height="140" rx="20" fill="#e5b85f" stroke="#fff0c1" strokeWidth="6"/><rect x="410" y="300" width="140" height="140" rx="20" fill="#dc8d7a" stroke="#ffe3ae" strokeWidth="6"/></g>
    <g fill="#fff6e9" fontSize="66" fontWeight="900" textAnchor="middle"><text x="296" y="213">2</text><text x="480" y="213">4</text><text x="664" y="213">8</text><text x="480" y="393">16</text></g>
  </g>,
  "migrated-snake": <g>
    <path d="M180 380 C180 175 365 120 470 240 C575 360 400 442 520 410 C630 380 640 255 750 250" fill="none" stroke="#218f60" strokeWidth="76" strokeLinecap="round"/>
    <path d="M180 380 C180 175 365 120 470 240 C575 360 400 442 520 410 C630 380 640 255 750 250" fill="none" stroke="#a7ff9d" strokeWidth="12" strokeLinecap="round" strokeDasharray="8 24"/>
    <circle cx="750" cy="250" r="46" fill="#69da8d" stroke="#c9ffb0" strokeWidth="8"/><circle cx="768" cy="235" r="7" fill="#092419"/>
    <circle cx="820" cy="145" r="22" fill="#ff5e74" stroke="#ffc1b2" strokeWidth="6"/>
  </g>,
  "migrated-simon": <g>
    <g transform="translate(480 270)"><path d="M0 0 L0 -185 A185 185 0 0 0 -185 0Z" fill="#fa6475" stroke="#ffc0ca" strokeWidth="8"/><path d="M0 0 L185 0 A185 185 0 0 0 0 -185Z" fill="#75dca0" stroke="#d0ffe0" strokeWidth="8"/><path d="M0 0 L0 185 A185 185 0 0 0 185 0Z" fill="#568fe8" stroke="#c2dfff" strokeWidth="8"/><path d="M0 0 L-185 0 A185 185 0 0 0 0 185Z" fill="#f2c66a" stroke="#fff0bc" strokeWidth="8"/><circle r="48" fill="#151b2c" stroke="#fff" strokeWidth="7"/><circle r="15" fill="#e7dcff"/></g>
  </g>,
  "migrated-math": <g fill="#f4f7ff" fontSize="138" fontWeight="900" textAnchor="middle"><text x="270" y="325">2</text><text x="405" y="325" fill="#8fc7ff">+</text><text x="535" y="325" fill="#fff0ae">2</text><text x="675" y="325" fill="#86eac8">=</text><text x="805" y="325" fill="#ffc66d">4</text></g>,
  "migrated-scramble": <g transform="rotate(-5 480 270)"><g fill="#a86b9e" stroke="#f6c9df" strokeWidth="6"><rect x="175" y="190" width="105" height="128" rx="15"/><rect x="300" y="190" width="105" height="128" rx="15"/><rect x="425" y="190" width="105" height="128" rx="15"/><rect x="550" y="190" width="105" height="128" rx="15"/><rect x="675" y="190" width="105" height="128" rx="15"/></g><g fill="#fff3e8" fontSize="76" fontWeight="900" textAnchor="middle"><text x="228" y="275">A</text><text x="353" y="275">T</text><text x="478" y="275">R</text><text x="603" y="275">I</text><text x="728" y="275">S</text></g><path d="M250 390 H710" stroke="#f8cd8e" strokeWidth="8" strokeLinecap="round"/></g>,
  "migrated-capitals": <g>
    <circle cx="445" cy="260" r="158" fill="#186b8b" stroke="#9ce9ff" strokeWidth="8"/><ellipse cx="445" cy="260" rx="72" ry="158" fill="none" stroke="#aeeeff" strokeWidth="8"/><ellipse cx="445" cy="260" rx="158" ry="60" fill="none" stroke="#aeeeff" strokeWidth="8"/><path d="M287 260 H603" stroke="#aeeeff" strokeWidth="6"/>
    <g fill="#f7d99b" stroke="#fff1c7" strokeWidth="5"><path d="M650 430 V275 H710 V430Z"/><path d="M725 430 V205 H785 V430Z"/><path d="M800 430 V300 H860 V430Z"/><path d="M645 275 L680 240 L715 275Z"/><path d="M720 205 L755 168 L790 205Z"/></g>
  </g>,
  "migrated-typing": <g transform="translate(480 280)"><rect x="-310" y="-130" width="620" height="260" rx="25" fill="#172e48" stroke="#95d5ff" strokeWidth="8"/><g fill="#79bde9" stroke="#d7f3ff" strokeWidth="4">{Array.from({length:30},(_,i)=><rect key={i} x={-275+(i%10)*61} y={-96+Math.floor(i/10)*68} width="49" height="50" rx="7"/>)}</g><path d="M-135 151 H135" stroke="#a3ddff" strokeWidth="20" strokeLinecap="round"/><path d="M-70 -70 V-10 M-90 -40 H-50" stroke="#fff" strokeWidth="9" strokeLinecap="round"/></g>,
  "migrated-runner": <g>
    <path d="M130 450 L290 145 H670 L830 450Z" fill="#182f40" stroke="#8cebd8" strokeWidth="8"/><path d="M480 160 V438" stroke="#f2d48e" strokeWidth="9" strokeDasharray="32 24"/>
    <g transform="translate(460 275)" stroke="#e9fffb" strokeWidth="23" strokeLinecap="round" fill="none"><circle cx="0" cy="-82" r="37" fill="#ffc875" stroke="#fff0c2" strokeWidth="6"/><path d="M0 -42 L-18 65 L50 125 M-12 -2 L-93 44 M-18 65 L-88 139"/></g>
  </g>,
  "migrated-catch": <g>
    <g fill="#f8d67b" stroke="#fff1ba" strokeWidth="6"><path d="M280 90 L300 136 L350 143 L313 175 L323 226 L280 200 L237 226 L247 175 L210 143 L260 136Z"/><path d="M705 130 L724 171 L768 178 L735 205 L743 250 L705 227 L667 250 L675 205 L642 178 L686 171Z"/><path d="M480 60 L495 92 L530 97 L505 120 L511 156 L480 139 L449 156 L455 120 L430 97 L465 92Z"/></g><path d="M290 340 Q480 440 670 340 L625 445 Q480 505 335 445Z" fill="#718ae0" stroke="#c6d4ff" strokeWidth="9"/>
  </g>,
  "migrated-pursuit": <g>
    <path d="M80 470 L280 170 H680 L900 470Z" fill="#162942" stroke="#fd7581" strokeWidth="8"/><path d="M480 190 V450" stroke="#eae7dc" strokeWidth="8" strokeDasharray="28 24"/>
    <g transform="translate(470 330) rotate(-5)"><path d="M-188 55 L-140 -8 Q-110 -38 -45 -42 L75 -35 Q125 -22 168 28 L188 72 L-188 72Z" fill="#d99c5e" stroke="#fff0c3" strokeWidth="6"/><path d="M-45 -34 L73 -30 L113 16 L-88 14Z" fill="#10203b" stroke="#cde7ff" strokeWidth="4"/><circle cx="-115" cy="74" r="35" fill="#080e1b" stroke="#c5d2e3" strokeWidth="8"/><circle cx="125" cy="74" r="35" fill="#080e1b" stroke="#c5d2e3" strokeWidth="8"/><path d="M-42 -60 H40" stroke="#ff596e" strokeWidth="12"/><path d="M-42 -75 H40" stroke="#70aeff" strokeWidth="12"/></g>
  </g>,
  "migrated-nightshift": <g>
    <circle cx="760" cy="112" r="66" fill="#ffedbb"/>
    <path d="M35 450 C230 350 310 180 515 200 C680 220 730 340 930 405" fill="none" stroke="#253850" strokeWidth="140"/>
    <path d="M35 450 C230 350 310 180 515 200 C680 220 730 340 930 405" fill="none" stroke="#a8eaff" strokeWidth="5" strokeDasharray="34 24"/>
    <g transform="translate(465 310) rotate(-7)"><path d="M-183 52 L-140 -8 Q-103 -42 -40 -42 L72 -35 Q130 -18 174 34 L182 72 L-183 72Z" fill="#218eb7" stroke="#d2faff" strokeWidth="6"/><path d="M-42 -33 L66 -30 L106 14 L-94 12Z" fill="#09152a" stroke="#92e5ff" strokeWidth="4"/><circle cx="-116" cy="74" r="33" fill="#070d18" stroke="#b5f6ff" strokeWidth="8"/><circle cx="122" cy="74" r="33" fill="#070d18" stroke="#b5f6ff" strokeWidth="8"/></g>
  </g>,
  "migrated-moto": <g transform="translate(480 300)">
    <circle cx="-145" cy="85" r="58" fill="none" stroke="#d9e8f8" strokeWidth="13"/><circle cx="155" cy="85" r="58" fill="none" stroke="#d9e8f8" strokeWidth="13"/>
    <path d="M-145 85 L-35 -12 L65 85 L155 85 L65 -10 L-35 -12" fill="none" stroke="#ff9f6d" strokeWidth="15" strokeLinejoin="round"/>
    <path d="M-35 -12 L35 -78 L103 -50 L65 -8Z" fill="#d9a16c" stroke="#fff0c8" strokeWidth="6"/><circle cx="22" cy="-110" r="30" fill="#f5ca8b" stroke="#fff0c8" strokeWidth="5"/>
    <path d="M-3 -80 L-43 -28 M42 -30 L110 -5" stroke="#f4d39d" strokeWidth="19" strokeLinecap="round"/>
  </g>,
  "migrated-garden": <g>
    <path d="M40 460 Q235 330 420 400 Q620 310 920 455Z" fill="#205c44" stroke="#88ecae" strokeWidth="7"/>
    <g stroke="#b7f6b8" strokeWidth="13" strokeLinecap="round" fill="none"><path d="M285 405 Q270 270 290 145 M485 410 Q520 275 500 115 M685 410 Q705 275 720 155"/></g>
    <g fill="#6bd397" stroke="#c1ffc9" strokeWidth="6"><ellipse cx="245" cy="245" rx="66" ry="29" transform="rotate(28 245 245)"/><ellipse cx="350" cy="220" rx="68" ry="29" transform="rotate(-28 350 220)"/><ellipse cx="445" cy="240" rx="64" ry="28" transform="rotate(28 445 240)"/><ellipse cx="560" cy="198" rx="70" ry="29" transform="rotate(-28 560 198)"/><ellipse cx="650" cy="270" rx="70" ry="29" transform="rotate(28 650 270)"/><ellipse cx="765" cy="220" rx="66" ry="29" transform="rotate(-28 765 220)"/></g><circle cx="500" cy="110" r="38" fill="#f1d780" stroke="#fff2bd" strokeWidth="6"/>
  </g>,
  "migrated-forge": <g transform="translate(480 285)" strokeLinecap="round">
    <g stroke="#e8c29b" strokeWidth="25" fill="none"><circle cx="-172" cy="-107" r="42" fill="#e8c29b" strokeWidth="6"/><path d="M-172 -58 L-185 70 L-252 158 M-183 12 L-92 55 M-185 70 L-125 182"/></g>
    <g stroke="#91c8df" strokeWidth="25" fill="none"><circle cx="172" cy="-107" r="42" fill="#91c8df" strokeWidth="6"/><path d="M172 -58 L185 70 L252 158 M183 12 L92 55 M185 70 L125 182"/></g>
    <path d="M-55 -170 L55 145 M55 -170 L-55 145" stroke="#ffe1a1" strokeWidth="13"/><path d="M-88 -175 H-20 M20 -175 H88" stroke="#ff9e81" strokeWidth="18"/>
  </g>,
  "migrated-strikers": <g>
    <path d="M76 112 H884 V432 H76Z" fill="#1f754d" stroke="#baf7c6" strokeWidth="8"/><path d="M480 112 V432 M76 272 H884 M245 112 V205 H715 V112 M245 432 V340 H715 V432" fill="none" stroke="#d3f8d4" strokeWidth="6"/><circle cx="480" cy="272" r="85" fill="none" stroke="#d3f8d4" strokeWidth="6"/>
    <g transform="translate(370 284)" stroke="#f3e8c7" strokeWidth="22" strokeLinecap="round" fill="none"><circle cx="0" cy="-95" r="35" fill="#f3c88c" strokeWidth="6"/><path d="M0 -50 L38 52 L115 98 M18 -5 L-70 33 M38 52 L-42 144"/></g><circle cx="690" cy="365" r="35" fill="#f8fcff" stroke="#cbdfea" strokeWidth="6"/><path d="M690 329 L706 346 L700 371 L679 371 L674 346Z" fill="#23354c"/>
  </g>,
  "migrated-skybound": <g>
    <circle cx="752" cy="112" r="70" fill="#f7e4a8"/>
    <g fill="#29517e" stroke="#9cddff" strokeWidth="7"><path d="M70 414 Q190 326 315 405 L295 450 H95Z"/><path d="M340 305 Q470 205 600 302 L575 340 H370Z"/><path d="M635 414 Q760 325 895 410 L875 458 H655Z"/></g>
    <g transform="translate(465 206)" stroke="#f5e7c8" strokeWidth="20" strokeLinecap="round" fill="none"><circle cx="0" cy="-45" r="31" fill="#f0c48e" strokeWidth="5"/><path d="M0 -10 L-18 55 L45 90 M-14 20 L-72 -10 M-18 55 L-78 103"/></g>
  </g>,
  "migrated-void": <g>
    <g fill="#d1edff"><circle cx="110" cy="105" r="4"/><circle cx="240" cy="76" r="6"/><circle cx="830" cy="125" r="5"/><circle cx="730" cy="83" r="3"/><circle cx="170" cy="320" r="4"/><circle cx="810" cy="360" r="4"/><circle cx="645" cy="120" r="3"/></g>
    <circle cx="735" cy="245" r="115" fill="#244e82" stroke="#88ddff" strokeWidth="7"/>
    <path d="M300 230 L480 120 L660 230 L570 274 L550 355 L480 305 L410 355 L390 274Z" fill="#7188c8" stroke="#e2efff" strokeWidth="8"/><path d="M480 120 V305 M390 274 H570" stroke="#c9ddff" strokeWidth="6"/>
    <path d="M480 305 L480 445 L444 500 H516 L480 445Z" fill="#66caff"/>
  </g>,
  "migrated-chess": <g transform="translate(480 275) rotate(-8)">
    <rect x="-215" y="-185" width="430" height="370" rx="15" fill="#ddd3b9" stroke="#fff0c8" strokeWidth="7"/>
    {Array.from({length:64},(_,i)=><rect key={i} x={-200+(i%8)*50} y={-170+Math.floor(i/8)*42.5} width="50" height="42.5" fill={(Math.floor(i/8)+i%8)%2?"#596583":"#f3e4bf"}/>)}
    <path d="M-12 125 L-12 -24 L-72 -80 L-80 -136 L-32 -122 L10 -165 L64 -126 L49 -81 L-12 -24 L48 2 L48 125Z" fill="#2a3552" stroke="#fff0c8" strokeWidth="8"/>
  </g>,
  "migrated-cards": <g transform="translate(480 270)">
    <g transform="translate(-155 0) rotate(-15)"><rect x="-108" y="-168" width="216" height="336" rx="24" fill="#2b527c" stroke="#c4eaff" strokeWidth="8"/><path d="M0 -60 C-68 -126 -124 -12 0 82 C124 -12 68 -126 0 -60Z" fill="#eef8ff"/></g>
    <g transform="translate(132 -4) rotate(15)"><rect x="-108" y="-168" width="216" height="336" rx="24" fill="#8e3b69" stroke="#ffd2e1" strokeWidth="8"/><path d="M0 -105 L26 -25 L105 0 L26 26 L0 105 L-26 26 L-105 0 L-26 -25Z" fill="#fff0c6"/></g>
  </g>
};

export default function GameCoverArtwork({ gameId, title, genre }: { gameId: string; title: string; genre: string }) {
  const theme = themes[gameId] ?? themes["neon-drift"];
  const scene = scenes[gameId] ?? scenes["orbit-breaker"];
  const safeId = gameId.replace(/[^a-z0-9-]/gi, "");
  return <svg className="game-cover-image" data-game-cover={gameId} viewBox="0 0 960 540" role="img" aria-label={title + " cover artwork"} preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={"cover-bg-" + safeId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={theme.start}/><stop offset=".65" stopColor={theme.end}/><stop offset="1" stopColor="#070c19"/></linearGradient>
      <radialGradient id={"cover-glow-" + safeId} cx=".56" cy=".45" r=".6"><stop offset="0" stopColor={theme.accent} stopOpacity=".4"/><stop offset="1" stopColor={theme.accent} stopOpacity="0"/></radialGradient>
      <linearGradient id={"cover-shade-" + safeId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050917" stopOpacity="0"/><stop offset="1" stopColor="#050917" stopOpacity=".9"/></linearGradient>
      <filter id={"cover-blur-" + safeId} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="17"/></filter>
    </defs>
    <rect width="960" height="540" fill={"url(#cover-bg-" + safeId + ")"}/>
    <rect width="960" height="540" fill={"url(#cover-glow-" + safeId + ")"}/>
    <g opacity=".13" stroke={theme.trim} strokeWidth="2"><path d="M0 100 H960 M0 180 H960 M0 260 H960 M0 340 H960 M0 420 H960"/><path d="M80 0 V540 M240 0 V540 M400 0 V540 M560 0 V540 M720 0 V540 M880 0 V540"/></g>
    <circle cx="760" cy="120" r="145" fill={theme.accent} opacity=".13" filter={"url(#cover-blur-" + safeId + ")"}/>
    <g>{scene}</g>
    <rect width="960" height="540" fill={"url(#cover-shade-" + safeId + ")"}/>
    <g transform="translate(48 42)"><rect width="212" height="35" rx="17.5" fill="#050917" fillOpacity=".67" stroke={theme.trim} strokeOpacity=".75"/><circle cx="18" cy="17.5" r="5" fill={theme.accent}/><text x="35" y="23" fill="#edf4ff" fontSize="13" fontWeight="800" letterSpacing="2.3">GAMEWAVE ORIGINAL</text></g>
    <path d="M48 450 H912" stroke={theme.trim} strokeOpacity=".42" strokeWidth="2"/>
    <text x="52" y="500" fill="#f6f8ff" fontSize="30" fontWeight="900" letterSpacing="1.7">{title.toUpperCase()}</text>
    <text x="910" y="498" textAnchor="end" fill={theme.trim} fontSize="12" fontWeight="800" letterSpacing="2">{genre.toUpperCase()}</text>
  </svg>;
}
