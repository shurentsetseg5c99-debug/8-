import { useMemo } from 'react';
import katex from 'katex';

interface MathDisplayProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathDisplay({
  latex,
  displayMode = false,
  className = '',
}: MathDisplayProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex || '\\text{Томьёо бичнэ үү}', {
        throwOnError: false,
        displayMode,
        strict: 'ignore',
      });
    } catch {
      return '';
    }
  }, [latex, displayMode]);

  if (!html) {
    return <span className={`font-mono text-sm ${className}`}>{latex}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
