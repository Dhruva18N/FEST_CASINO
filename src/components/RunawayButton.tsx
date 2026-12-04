import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMascot } from '../context/MascotContext';

interface RunawayBaseProps {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

interface RunawayAsButton extends RunawayBaseProps {
  to?: undefined;
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

interface RunawayAsLink extends RunawayBaseProps {
  to: string;
  type?: undefined;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export type RunawayButtonProps = RunawayAsButton | RunawayAsLink;

const JUMP_OFFSETS = [
  { x: 96, y: -38 },
  { x: -84, y: 42 },
  { x: 110, y: 36 },
];

export function RunawayButton(props: RunawayButtonProps) {
  const { notifyRunaway } = useMascot();
  const [evades, setEvades] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hasSurrendered, setHasSurrendered] = useState(false);

  const handleMouseEnter = () => {
    if (props.disabled) return;
    if (evades < 3) {
      const nextJump = JUMP_OFFSETS[evades] || { x: 80, y: -30 };
      const nextCount = evades + 1;
      setEvades(nextCount);
      setOffset(nextJump);
      notifyRunaway('EVADE');
    } else if (!hasSurrendered) {
      setHasSurrendered(true);
      notifyRunaway('SURRENDER');
    }
  };

  const isEvading = evades < 3 && !props.disabled;

  const style: React.CSSProperties = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
    transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
  };

  if (typeof props.to === 'string') {
    const { to, children, className, onClick } = props;
    return (
      <Link
        to={to}
        data-runaway-evading={isEvading ? 'true' : 'false'}
        onMouseEnter={handleMouseEnter}
        onClick={(e) => {
          if (evades >= 3 && !hasSurrendered) {
            setHasSurrendered(true);
            notifyRunaway('SURRENDER');
          }
          onClick?.(e);
        }}
        style={style}
        className={className}
      >
        {children}
      </Link>
    );
  }

  const { type = 'button', disabled, children, className, onClick } = props;
  return (
    <button
      type={type}
      disabled={disabled}
      data-runaway-evading={isEvading ? 'true' : 'false'}
      onMouseEnter={handleMouseEnter}
      onClick={(e) => {
        if (evades >= 3 && !hasSurrendered) {
          setHasSurrendered(true);
          notifyRunaway('SURRENDER');
        }
        onClick?.(e);
      }}
      style={style}
      className={className}
    >
      {children}
    </button>
  );
}
