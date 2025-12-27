import React from 'react';

interface LcarsButtonProps {
  label: string;
  onClick: () => void;
  color: 'orange' | 'blue' | 'purple' | 'red';
  active?: boolean;
  className?: string;
  code?: string; // Little number usually found on LCARS buttons
}

const colorMap = {
  orange: 'bg-lcars-orange hover:bg-orange-300',
  blue: 'bg-lcars-blue hover:bg-blue-300',
  purple: 'bg-lcars-purple hover:bg-purple-300',
  red: 'bg-lcars-red hover:bg-red-400',
};

const LcarsButton: React.FC<LcarsButtonProps> = ({ label, onClick, color, active, className = '', code }) => {
  return (
    <button
      onClick={onClick}
      className={`
        relative h-12 flex items-center justify-between px-4
        font-lcars uppercase tracking-widest text-black font-bold text-lg
        transition-all duration-200
        ${active ? 'brightness-125 translate-x-2' : 'brightness-90'}
        ${colorMap[color]}
        rounded-l-full mb-1
        ${className}
      `}
    >
      <span>{label}</span>
      {code && <span className="text-xs opacity-70 font-mono">{code}</span>}
      
      {/* Active Indicator Bar */}
      {active && (
        <div className="absolute -right-2 top-0 bottom-0 w-2 bg-white/50" />
      )}
    </button>
  );
};

export default LcarsButton;