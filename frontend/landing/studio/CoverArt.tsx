export function CoverArt() {
  return (
    <svg
      className="reader"
      aria-hidden="true"
      viewBox="0 0 244 165"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="125" cy="152" rx="85" ry="8" fill="#292451" opacity=".14" />
      <g stroke="#302641" strokeWidth="5" fill="none">
        <path d="M87 136L66 149L53 139M156 139L181 150L192 138" />
      </g>
      <path
        fill="#68bf92"
        d="M119 49Q124 35 120 28Q85 34 82 6Q109 1 121 21Q129 0 161 3Q159 31 128 28L126 51"
      />
      <path
        fill="#95dbb5"
        d="M123 34C170 34 201 81 191 117C186 139 160 146 121 146C79 146 48 140 49 111C48 71 80 34 123 34Z"
      />
      <path
        d="M55 90Q86 135 190 99C195 144 154 147 114 146Q34 145 55 90"
        fill="#409e89"
        opacity=".24"
      />
      <path
        d="M77 66q8-10 17-12"
        stroke="#cbefd0"
        strokeWidth="7"
        fill="none"
      />
      <g fill="#302641">
        <ellipse cx="95" cy="80" rx="4.5" ry="6" />
        <ellipse cx="144" cy="80" rx="4.5" ry="6" />
      </g>
      <path
        d="M112 90Q119 98 127 90"
        fill="none"
        stroke="#302641"
        strokeWidth="4"
      />
      <g fill="#f79986" opacity=".7">
        <ellipse cx="82" cy="89" rx="9" ry="5" />
        <ellipse cx="158" cy="89" rx="9" ry="5" />
      </g>
      <path
        d="M72 103Q95 98 121 112Q145 98 168 103L163 142H78Z"
        fill="#fff6d8"
        stroke="#594784"
        strokeWidth="2"
      />
      <path
        d="M66 109Q97 107 121 118Q145 107 174 109L166 145Q143 144 121 153Q99 144 74 145Z"
        fill="#8779cb"
        stroke="#514379"
        strokeWidth="3"
      />
      <path d="M121 118V152" stroke="#594684" strokeWidth="3" />
      <path d="M91 111V129L96 125L101 130V113" fill="#ffd383" />
      <path
        d="M55 115Q57 128 73 123M187 115Q183 128 168 123"
        stroke="#302641"
        strokeWidth="5"
        fill="none"
      />
      <g fill="#ffdc84">
        {[
          [20, 145],
          [215, 130],
          [226, 145],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4" />
        ))}
      </g>
    </svg>
  );
}
