import { GardenObjectId } from '../types/game';

export function GardenCrestSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#1C2E23" stroke="#D9B25F" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="23" stroke="#6E8E52" strokeWidth="1" strokeDasharray="3 3" />
      <path
        d="M32 48V24M32 38C25 38 22 32 23 27C28 27 32 31 32 38ZM32 34C39 34 42 28 41 23C36 23 32 27 32 34Z"
        stroke="#8BB06B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="19" r="4.5" fill="#E3B95C" />
      <circle cx="20" cy="20" r="2" fill="#F2D479" />
      <circle cx="44" cy="21" r="1.8" fill="#F2D479" />
    </svg>
  );
}

export function BotanicalDivider({ className = 'w-40 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 16" fill="none" className={className} aria-hidden="true">
      <path d="M8 8H72M108 8H172" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <path
        d="M90 3C87 6 87 10 90 13C93 10 93 6 90 3Z"
        fill="currentColor"
        fillOpacity="0.65"
      />
      <path
        d="M82 8C79 6 77 7 76 8C77 9 79 10 82 8ZM98 8C101 6 103 7 104 8C103 9 101 10 98 8Z"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CornerVine({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 16C3 9 9 3 16 3"
        stroke="#6EE7F2"
        strokeOpacity="0.6"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M6 10C6 7 8 5 11 5C10.5 8 8.5 10 6 10Z"
        fill="#F1C264"
        fillOpacity="0.72"
      />
    </svg>
  );
}

export function GardenObjectIcon({
  id,
  className = 'w-5 h-5',
}: {
  id: GardenObjectId;
  className?: string;
}) {
  switch (id) {
    case 'flower':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 21V12" stroke="#6E9454" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 17C9 17 7.5 15 8 13C10 13 12 14.5 12 17Z" fill="#5D8045" />
          <circle cx="12" cy="8.5" r="2.4" fill="#F0C85A" stroke="#2B2118" strokeWidth="1.2" />
          <circle cx="12" cy="4.4" r="1.9" fill="#DF8A62" stroke="#2B2118" strokeWidth="1.1" />
          <circle cx="15.8" cy="7.1" r="1.9" fill="#DF8A62" stroke="#2B2118" strokeWidth="1.1" />
          <circle cx="8.2" cy="7.1" r="1.9" fill="#DF8A62" stroke="#2B2118" strokeWidth="1.1" />
          <circle cx="9.6" cy="11.1" r="1.9" fill="#DF8A62" stroke="#2B2118" strokeWidth="1.1" />
          <circle cx="14.4" cy="11.1" r="1.9" fill="#DF8A62" stroke="#2B2118" strokeWidth="1.1" />
        </svg>
      );
    case 'firefly':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="9" cy="8.5" rx="3.4" ry="2.1" transform="rotate(-28 9 8.5)" fill="#F7E8B0" stroke="#2B2118" strokeWidth="1.2" />
          <ellipse cx="15" cy="8.5" rx="3.4" ry="2.1" transform="rotate(28 15 8.5)" fill="#F7E8B0" stroke="#2B2118" strokeWidth="1.2" />
          <ellipse cx="12" cy="14.6" rx="3.1" ry="4.2" fill="#F4C752" stroke="#2B2118" strokeWidth="1.3" />
          <circle cx="12" cy="9.6" r="1.9" fill="#4E3522" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 13V19.5C9.5 20.3 10.5 21 12 21C13.5 21 14.5 20.3 14.5 19.5V13" fill="#E5D8BC" stroke="#2B2118" strokeWidth="1.3" />
          <path d="M4.5 13C4.5 8.2 7.8 4.8 12 4.8C16.2 4.8 19.5 8.2 19.5 13H4.5Z" fill="#C47448" stroke="#2B2118" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="9.5" cy="9.2" r="1.15" fill="#F3EBD6" />
          <circle cx="14.5" cy="10.1" r="0.95" fill="#F3EBD6" />
          <circle cx="12.2" cy="7" r="0.9" fill="#F3EBD6" />
        </svg>
      );
    case 'fountain':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 14H19L17.5 19.5H6.5L5 14Z" fill="#7D7A68" stroke="#2B2118" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 14V7" stroke="#2B2118" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 7C10 4.6 7.5 5 7 7.5" stroke="#8CC4B4" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 7C14 4.6 16.5 5 17 7.5" stroke="#8CC4B4" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="12" cy="14" rx="6.3" ry="1.5" fill="#639C8E" stroke="#2B2118" strokeWidth="1.2" />
        </svg>
      );
    case 'leaf':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 18C5 10 10.5 5 19 5C19 13.5 14 19 6 19L5 18Z"
            fill="#5E8547"
            stroke="#2B2118"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M6 18L15.5 8.5" stroke="#C8DDA8" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12.5" cy="13.5" r="1.3" fill="#F3E2A0" />
        </svg>
      );
  }
}

export function ExplorerPinSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 56" fill="none" className={className} aria-hidden="true">
      {/* Ground glow */}
      <ellipse cx="24" cy="50" rx="13" ry="4" fill="#0E1A14" fillOpacity="0.48" />
      {/* Mossy cloak */}
      <path
        d="M15 44L18 28H30L33 44C28 46 20 46 15 44Z"
        fill="#4D743B"
        stroke="#1C2818"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Cream scarf */}
      <path d="M18 28C21 31 27 31 30 28" stroke="#EFE6D0" strokeWidth="3.2" strokeLinecap="round" />
      {/* Face */}
      <circle cx="24" cy="22.5" r="6" fill="#E8BF9C" stroke="#1C2818" strokeWidth="1.4" />
      <circle cx="22" cy="22.5" r="1" fill="#221710" />
      <circle cx="26" cy="22.5" r="1" fill="#221710" />
      {/* Oversized explorer hat */}
      <path
        d="M9 19.5C15 16.5 33 16.5 39 19.5C34 21.5 14 21.5 9 19.5Z"
        fill="#BA863B"
        stroke="#1C2818"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 18.5L22.5 5.5C23.5 4 25.5 4.2 26.2 6L32.5 18.5Z"
        fill="#C99446"
        stroke="#1C2818"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M16 17.5C20 18.5 28 18.5 32 17.5" stroke="#4D743B" strokeWidth="2.4" strokeLinecap="round" />
      {/* Glowing firefly lantern */}
      <circle cx="35.5" cy="33" r="4.5" fill="#F6D164" fillOpacity="0.32" />
      <circle cx="35.5" cy="33" r="2.4" fill="#FFE896" stroke="#8F631F" strokeWidth="1" />
    </svg>
  );
}

export function ChapterSymbolSvg({
  levelId,
  className = 'w-6 h-6',
}: {
  levelId: 1 | 2 | 3 | 4;
  className?: string;
}) {
  switch (levelId) {
    case 1:
      return <GardenObjectIcon id="flower" className={className} />;
    case 2:
      return <GardenObjectIcon id="firefly" className={className} />;
    case 3:
      return <GardenObjectIcon id="fountain" className={className} />;
    case 4:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 11.5C4 10.2 7.6 9.5 12 9.5C16.4 9.5 20 10.2 20 11.5L17.5 17.5C16.2 19 13.8 20 12 20C10.2 20 7.8 19 6.5 17.5L4 11.5Z"
            fill="#5D4B38"
            stroke="#241B13"
            strokeWidth="1.3"
          />
          <ellipse cx="12" cy="11" rx="8" ry="2.5" fill="#5D8445" stroke="#241B13" strokeWidth="1.3" />
          <circle cx="12" cy="6.2" r="2" fill="#F5CA5C" stroke="#241B13" strokeWidth="1.1" />
        </svg>
      );
  }
}

