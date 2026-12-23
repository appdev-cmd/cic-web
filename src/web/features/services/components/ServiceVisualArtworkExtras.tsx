'use client';

interface ExtraArtworkProps {
  label?: string;
  compact?: boolean;
}

/** Minimal SVG artwork: layered connected system planes for Digital Transformation. */
export function DigitalArtwork({ label, compact = false }: ExtraArtworkProps) {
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
        aria-label="Đồ họa kiến trúc chuyển đổi số doanh nghiệp"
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
export function AiArtwork({ label, compact = false }: ExtraArtworkProps) {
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
        aria-label="Đồ họa mạng nơ-ron trí tuệ nhân tạo và hệ thống CNTT"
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

/** Minimal SVG artwork: rising capability steps + transfer arc for Training & Transfer. */
export function TrainingArtwork({ label, compact = false }: ExtraArtworkProps) {
  return (
    <div className={`relative w-full ${compact ? 'flex flex-col items-center justify-center' : ''}`}>
      {!compact && (
        <span className="absolute left-5 top-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 z-10">
          {label || 'TRAINING & TRANSFER'}
        </span>
      )}
      <svg
        viewBox="0 0 560 360"
        role="img"
        aria-label="Đồ họa đào tạo và chuyển giao công nghệ"
        className={`${compact ? 'h-[190px] w-auto' : 'w-full h-auto'} block`}
      >
        <defs>
          <pattern id="cicTrainGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="#1e3352" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="560" height="360" fill="url(#cicTrainGrid)" />

        {/* Baseline */}
        <line x1="80" y1="290" x2="480" y2="290" stroke="#475569" strokeWidth="1.2" />

        {/* 3 ascending capability blocks */}
        <rect x="116" y="216" width="88" height="74" rx="5" fill="#13294b" stroke="#64748b" strokeWidth="1.2" />
        <rect x="236" y="168" width="88" height="122" rx="5" fill="#163056" stroke="#94a3b8" strokeWidth="1.4" />
        <rect x="356" y="114" width="88" height="176" rx="5" fill="#17345e" stroke="#f97316" strokeWidth="2" />

        {/* Sweeping orange transfer arc */}
        <path
          d="M160 198 Q280 56 396 92"
          fill="none"
          stroke="#f97316"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <polygon points="402,94 388,82 385,99" fill="#f97316" />

        {/* Step nodes */}
        <circle cx="160" cy="198" r="5" fill="#cbd5e1" />
        <circle cx="280" cy="126" r="5.5" fill="#f97316" />
        <circle cx="400" cy="114" r="6" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" />

        {/* Minimal numeric labels */}
        <g fontSize="13" fontWeight="800" textAnchor="middle" letterSpacing="1">
          <text x="160" y="258" fill="#cbd5e1">01</text>
          <text x="280" y="234" fill="#e2e8f0">02</text>
          <text x="400" y="206" fill="#fb923c">03</text>
        </g>
      </svg>
    </div>
  );
}
