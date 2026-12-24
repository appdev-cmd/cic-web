'use client';

interface ExtraArtworkProps {
  label?: string;
  compact?: boolean;
  isEn?: boolean;
}

/** Minimal SVG artwork: layered connected system planes for Digital Transformation. */
export function DigitalArtwork({ label, compact = false, isEn = false }: ExtraArtworkProps) {
  return (
    <div className={`relative w-full ${compact ? 'flex flex-col items-center justify-center' : ''}`}>
      {!compact && (
        <span className="absolute left-5 top-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 z-10">
          {label || 'DIGITAL TRANSFORMATION'}
        </span>
      )}
      <svg
        viewBox="0 0 560 360"
        role="img"
        aria-label={isEn ? 'Enterprise digital transformation architecture graphic' : 'Đồ họa kiến trúc chuyển đổi số doanh nghiệp'}
        className={`${compact ? 'h-[190px] w-auto' : 'w-full h-auto'} block`}
      >
        <defs>
          <pattern id="cicDigitalGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="#1e3352" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="560" height="360" fill="url(#cicDigitalGrid)" />

        {/* Subtle vertical sync lines */}
        <g stroke="#334155" strokeWidth="1" strokeDasharray="3 5">
          <line x1="280" y1="68" x2="280" y2="292" />
          <line x1="168" y1="120" x2="168" y2="240" />
          <line x1="392" y1="120" x2="392" y2="240" />
        </g>

        {/* Bottom plane */}
        <polygon
          points="280,224 416,268 280,312 144,268"
          fill="#0f2342"
          stroke="#475569"
          strokeWidth="1.2"
        />
        {/* Middle plane */}
        <polygon
          points="280,152 416,196 280,240 144,196"
          fill="#13294b"
          stroke="#94a3b8"
          strokeWidth="1.3"
        />
        {/* Top plane */}
        <polygon
          points="280,80 416,124 280,168 144,124"
          fill="#163056"
          stroke="#f97316"
          strokeWidth="2"
        />

        {/* Active data spine & nodes */}
        <g fill="none" stroke="#f97316" strokeWidth="2.5">
          <path d="M168 196 L280 232 L392 196" opacity="0.55" />
          <line x1="280" y1="124" x2="280" y2="268" strokeDasharray="4 4" />
        </g>
        <circle cx="280" cy="124" r="7" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" />
        <circle cx="280" cy="196" r="5" fill="#f97316" />
        <circle cx="280" cy="268" r="5" fill="#cbd5e1" />
        <circle cx="168" cy="124" r="4" fill="#cbd5e1" />
        <circle cx="392" cy="124" r="4" fill="#cbd5e1" />
        <circle cx="168" cy="196" r="3.5" fill="#f97316" />
        <circle cx="392" cy="196" r="3.5" fill="#f97316" />

        {/* Single-word micro-labels */}
        <g fill="#94a3b8" fontSize="10" fontWeight="700" letterSpacing="1.6">
          <text x="434" y="128">PLATFORM</text>
          <text x="434" y="200">PROCESS</text>
          <text x="434" y="272">DATA</text>
        </g>
      </svg>
    </div>
  );
}

/** Minimal SVG artwork: geometric neural network constellation for IT & AI. */
export function AiArtwork({ label, compact = false, isEn = false }: ExtraArtworkProps) {
  const inputNodes = [96, 152, 208, 264];
  const hiddenNodes = [76, 132, 188, 244, 288];
  const outputNodes = [128, 184, 240];

  return (
    <div className={`relative w-full ${compact ? 'flex flex-col items-center justify-center' : ''}`}>
      {!compact && (
        <span className="absolute left-5 top-3 text-[11px] font-bold uppercase tracking-[0.12em] text-orange-400 z-10">
          {label || 'IT & AI'}
        </span>
      )}
      <svg
        viewBox="0 0 560 360"
        role="img"
        aria-label={isEn ? 'Artificial intelligence neural network and IT system graphic' : 'Đồ họa mạng nơ-ron trí tuệ nhân tạo và hệ thống CNTT'}
        className={`${compact ? 'h-[190px] w-auto' : 'w-full h-auto'} block`}
      >
        {/* Subtle concentric rings around core */}
        <g fill="none" stroke="#1e3352" strokeWidth="1">
          <circle cx="280" cy="180" r="88" strokeDasharray="3 7" />
          <circle cx="280" cy="180" r="136" />
        </g>

        {/* Synaptic connections */}
        <g stroke="#2c4569" strokeWidth="1">
          {inputNodes.map((y1) =>
            hiddenNodes.map((y2) => (
              <line key={`ih-${y1}-${y2}`} x1="142" y1={y1} x2="280" y2={y2} />
            )),
          )}
          {hiddenNodes.map((y1) =>
            outputNodes.map((y2) => (
              <line key={`ho-${y1}-${y2}`} x1="280" y1={y1} x2="418" y2={y2} />
            )),
          )}
        </g>

        {/* Highlighted inference paths */}
        <g fill="none" stroke="#f97316" strokeWidth="2.2">
          <line x1="142" y1="152" x2="280" y2="188" />
          <line x1="142" y1="208" x2="280" y2="188" />
          <line x1="280" y1="188" x2="418" y2="184" />
          <line x1="280" y1="132" x2="418" y2="184" opacity="0.6" />
        </g>

        {/* Input layer */}
        {inputNodes.map((y, idx) => (
          <circle
            key={`in-${y}`}
            cx="142"
            cy={y}
            r={idx === 1 || idx === 2 ? 6 : 4.5}
            fill={idx === 1 || idx === 2 ? '#f97316' : '#0f2342'}
            stroke={idx === 1 || idx === 2 ? '#fed7aa' : '#64748b'}
            strokeWidth="1.8"
          />
        ))}

        {/* Hidden layer */}
        {hiddenNodes.map((y) => {
          const isCore = y === 188;
          return (
            <circle
              key={`hid-${y}`}
              cx="280"
              cy={y}
              r={isCore ? 11 : y === 132 ? 6.5 : 5}
              fill={isCore ? '#ea580c' : '#13294b'}
              stroke={isCore ? '#ffedd5' : y === 132 ? '#f97316' : '#94a3b8'}
              strokeWidth={isCore ? 3 : 1.8}
            />
          );
        })}

        {/* Output layer */}
        {outputNodes.map((y) => {
          const active = y === 184;
          return (
            <circle
              key={`out-${y}`}
              cx="418"
              cy={y}
              r={active ? 8 : 5.5}
              fill={active ? '#ea580c' : '#0f2342'}
              stroke={active ? '#fed7aa' : '#cbd5e1'}
              strokeWidth="2"
            />
          );
        })}

        <g fill="#94a3b8" fontSize="10" fontWeight="700" letterSpacing="1.6" textAnchor="middle">
          <text x="142" y="320">INPUT</text>
          <text x="280" y="320" fill="#fb923c">AI CORE</text>
          <text x="418" y="320">OUTPUT</text>
        </g>
      </svg>
    </div>
  );
}
