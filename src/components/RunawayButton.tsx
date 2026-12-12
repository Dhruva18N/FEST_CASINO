import React, { useEffect, useRef, useState } from 'react';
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

const RETURN_DELAY_MS = 320;

export function RunawayButton(props: RunawayButtonProps) {
  const { notifyRunaway } = useMascot();
  const [evades, setEvades] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isReturning, setIsReturning] = useState(false);
  const [hasSurrendered, setHasSurrendered] = useState(false);
  const returnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (props.disabled) {
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
        returnTimerRef.current = null;
      }
      setOffset({ x: 0, y: 0 });
      setIsReturning(false);
    }
  }, [props.disabled]);

  const triggerEvade = () => {
    if (props.disabled) return;
    if (evades < 3) {
      const nextJump = JUMP_OFFSETS[evades] || { x: 80, y: -30 };
      const nextCount = evades + 1;
      setEvades(nextCount);
      setOffset(nextJump);
      notifyRunaway('EVADE');

      if (nextCount === 3) {
        setIsReturning(true);
        if (returnTimerRef.current !== null) {
          window.clearTimeout(returnTimerRef.current);
        }
        returnTimerRef.current = window.setTimeout(() => {
          returnTimerRef.current = null;
          setOffset({ x: 0, y: 0 });
          setIsReturning(false);
          setHasSurrendered(true);
          notifyRunaway('SURRENDER');
        }, RETURN_DELAY_MS);
      }
    } else if (!isReturning && !hasSurrendered) {
      setOffset({ x: 0, y: 0 });
      setHasSurrendered(true);
      notifyRunaway('SURRENDER');
    }
  };

  const handleMouseEnter = () => {
    triggerEvade();
  };

  const isEvading = (evades < 3 || isReturning) && !props.disabled;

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
        data-runaway-evades={evades}
        onMouseEnter={handleMouseEnter}
        onClick={(e) => {
          // Keep full keyboard (Tab + Enter) access (e.detail === 0), while requiring
          // all 3 dodges and return-to-origin before pointer clicks trigger navigation.
          if (e.detail > 0 && isEvading) {
            e.preventDefault();
            e.stopPropagation();
            triggerEvade();
            return;
          }
          if (evades >= 3 && !isReturning && !hasSurrendered) {
            setOffset({ x: 0, y: 0 });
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
      data-runaway-evades={evades}
      onMouseEnter={handleMouseEnter}
      onClick={(e) => {
        // Keep full keyboard (Tab + Enter/Space) access (e.detail === 0), while requiring
        // all 3 dodges and return-to-origin before pointer clicks activate the button.
        if (e.detail > 0 && isEvading) {
          e.preventDefault();
          e.stopPropagation();
          triggerEvade();
          return;
        }
        if (evades >= 3 && !isReturning && !hasSurrendered) {
          setOffset({ x: 0, y: 0 });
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
