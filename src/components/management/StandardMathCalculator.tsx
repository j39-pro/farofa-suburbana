import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightCircle,
  Check,
  ClipboardCopy,
  Delete,
  FileDown,
  History,
} from 'lucide-react';
import { formatBRL } from '../../data/catalog';

type BinaryOp = '+' | '−' | '×' | '÷' | '^';

interface MathHistoryEntry {
  id: string;
  expression: string;
  result: number;
  resultFormatted: string;
}

interface StandardMathCalculatorProps {
  onSendResultToCashier?: (value: number) => void;
  onExportCalculation?: (expression: string, resultFormatted: string, history: MathHistoryEntry[]) => void;
}

function roundSafe(value: number): number {
  if (!Number.isFinite(value)) return NaN;
  const rounded = Math.round(value * 1e10) / 1e10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatNumberPtBr(value: number): string {
  if (!Number.isFinite(value)) return 'Erro';
  const rounded = roundSafe(value);
  const abs = Math.abs(rounded);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return rounded.toExponential(4).replace('.', ',');
  }
  const [intPart, decPart] = String(rounded).split('.');
  const formattedInt = Number(intPart).toLocaleString('pt-BR');
  return decPart ? `${formattedInt},${decPart}` : formattedInt;
}

function parseDisplay(display: string): number {
  if (display === 'Erro') return NaN;
  const num = Number(display.replace(',', '.'));
  return Number.isFinite(num) ? num : NaN;
}

function computeBinary(left: number, op: BinaryOp, right: number): number {
  if (op === '+') return roundSafe(left + right);
  if (op === '−') return roundSafe(left - right);
  if (op === '×') return roundSafe(left * right);
  if (op === '÷') return right === 0 ? NaN : roundSafe(left / right);
  if (op === '^') return roundSafe(Math.pow(left, right));
  return right;
}

export const StandardMathCalculator: React.FC<StandardMathCalculatorProps> = ({
  onSendResultToCashier,
  onExportCalculation,
}) => {
  const [display, setDisplay] = useState('0');
  const [storedValue, setStoredValue] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<BinaryOp | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [expressionLabel, setExpressionLabel] = useState('');
  const [history, setHistory] = useState<MathHistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const pushHistory = useCallback((expression: string, result: number) => {
    if (!Number.isFinite(result)) return;
    const resultFormatted = formatNumberPtBr(result);
    setHistory((prev) => [
      {
        id: `mh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        expression,
        result,
        resultFormatted,
      },
      ...prev.slice(0, 9),
    ]);
  }, []);

  const inputDigit = useCallback(
    (digit: string) => {
      if (display === 'Erro' || waitingForOperand) {
        setDisplay(digit);
        setWaitingForOperand(false);
        return;
      }
      if (display.replace(/[-,]/g, '').length >= 13) return;
      setDisplay(display === '0' ? digit : display + digit);
    },
    [display, waitingForOperand]
  );

  const inputDecimal = useCallback(() => {
    if (display === 'Erro' || waitingForOperand) {
      setDisplay('0,');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(',')) {
      setDisplay(display + ',');
    }
  }, [display, waitingForOperand]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setStoredValue(null);
    setPendingOp(null);
    setWaitingForOperand(false);
    setExpressionLabel('');
  }, []);

  const handleBackspace = useCallback(() => {
    if (display === 'Erro' || waitingForOperand) {
      setDisplay('0');
      setWaitingForOperand(false);
      return;
    }
    if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
      return;
    }
    setDisplay(display.slice(0, -1));
  }, [display, waitingForOperand]);

  const handleToggleSign = useCallback(() => {
    if (display === 'Erro' || display === '0') return;
    setDisplay(display.startsWith('-') ? display.slice(1) : `-${display}`);
  }, [display]);

  const handleOperator = useCallback(
    (nextOp: BinaryOp) => {
      const current = parseDisplay(display);
      if (!Number.isFinite(current)) {
        handleClear();
        return;
      }

      if (storedValue === null) {
        setStoredValue(current);
        setPendingOp(nextOp);
        setWaitingForOperand(true);
        setExpressionLabel(`${formatNumberPtBr(current)} ${nextOp}`);
        return;
      }

      if (pendingOp && !waitingForOperand) {
        const result = computeBinary(storedValue, pendingOp, current);
        if (!Number.isFinite(result)) {
          setDisplay('Erro');
          setStoredValue(null);
          setPendingOp(null);
          setWaitingForOperand(true);
          setExpressionLabel('Divisão inválida');
          return;
        }
        setDisplay(String(result).replace('.', ','));
        setStoredValue(result);
        setPendingOp(nextOp);
        setWaitingForOperand(true);
        setExpressionLabel(`${formatNumberPtBr(result)} ${nextOp}`);
        return;
      }

      setPendingOp(nextOp);
      setExpressionLabel(`${formatNumberPtBr(storedValue)} ${nextOp}`);
    },
    [display, storedValue, pendingOp, waitingForOperand, handleClear]
  );

  const handleEquals = useCallback(() => {
    if (pendingOp === null || storedValue === null) return;
    const current = parseDisplay(display);
    if (!Number.isFinite(current)) return;

    const result = computeBinary(storedValue, pendingOp, current);
    const expr = `${formatNumberPtBr(storedValue)} ${pendingOp} ${formatNumberPtBr(current)}`;

    if (!Number.isFinite(result)) {
      setDisplay('Erro');
      setStoredValue(null);
      setPendingOp(null);
      setWaitingForOperand(true);
      setExpressionLabel(`${expr} =`);
      return;
    }

    setDisplay(String(result).replace('.', ','));
    setExpressionLabel(`${expr} =`);
    pushHistory(expr, result);
    setStoredValue(null);
    setPendingOp(null);
    setWaitingForOperand(true);
  }, [display, pendingOp, storedValue, pushHistory]);

  const handlePercent = useCallback(() => {
    const current = parseDisplay(display);
    if (!Number.isFinite(current)) return;

    if (storedValue !== null && pendingOp && (pendingOp === '+' || pendingOp === '−')) {
      const pctOfBase = roundSafe((storedValue * current) / 100);
      setDisplay(String(pctOfBase).replace('.', ','));
      setExpressionLabel(
        `${formatNumberPtBr(storedValue)} ${pendingOp} ${formatNumberPtBr(current)}% (${formatNumberPtBr(pctOfBase)})`
      );
      setWaitingForOperand(false);
      return;
    }

    const result = roundSafe(current / 100);
    setDisplay(String(result).replace('.', ','));
    setExpressionLabel(`${formatNumberPtBr(current)}% =`);
    pushHistory(`${formatNumberPtBr(current)}%`, result);
    setWaitingForOperand(true);
  }, [display, storedValue, pendingOp, pushHistory]);

  const handleSquareRoot = useCallback(() => {
    const current = parseDisplay(display);
    if (!Number.isFinite(current) || current < 0) {
      setDisplay('Erro');
      setExpressionLabel('Raiz inválida');
      setWaitingForOperand(true);
      return;
    }
    const result = roundSafe(Math.sqrt(current));
    const expr = `√(${formatNumberPtBr(current)})`;
    setDisplay(String(result).replace('.', ','));
    setExpressionLabel(`${expr} =`);
    pushHistory(expr, result);
    setWaitingForOperand(true);
  }, [display, pushHistory]);

  const handleSquare = useCallback(() => {
    const current = parseDisplay(display);
    if (!Number.isFinite(current)) return;
    const result = roundSafe(current * current);
    const expr = `${formatNumberPtBr(current)}²`;
    setDisplay(String(result).replace('.', ','));
    setExpressionLabel(`${expr} =`);
    pushHistory(expr, result);
    setWaitingForOperand(true);
  }, [display, pushHistory]);

  // Keyboard support (ignores events while typing inside inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === ',' || e.key === '.') {
        e.preventDefault();
        inputDecimal();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('−');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === '^') {
        e.preventDefault();
        handleOperator('^');
      } else if (e.key === '%') {
        e.preventDefault();
        handlePercent();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inputDigit,
    inputDecimal,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
    handleClear,
  ]);

  const numericDisplay = parseDisplay(display);
  const formattedDisplay =
    display === 'Erro'
      ? 'Erro'
      : display.endsWith(',')
        ? `${formatNumberPtBr(Number(display.slice(0, -1)))},`
        : display.includes(',')
          ? (() => {
              const [i, d] = display.split(',');
              const intFormatted = Number(i || '0').toLocaleString('pt-BR');
              return `${display.startsWith('-') && !intFormatted.startsWith('-') ? '-' : ''}${intFormatted},${d}`;
            })()
          : formatNumberPtBr(numericDisplay);

  const handleCopyResult = async () => {
    try {
      const text = expressionLabel
        ? `${expressionLabel} ${formattedDisplay}`
        : formattedDisplay;
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const opBtn =
    'min-h-[46px] rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[#3E482A] text-base font-extrabold flex items-center justify-center transition-colors active:scale-[0.98]';
  const fnBtn =
    'min-h-[40px] rounded-lg bg-[#F5EFE6] hover:bg-[#EAE1D3] border border-[#2D1C15]/12 text-[#2D1C15] text-xs font-extrabold flex items-center justify-center transition-colors active:scale-[0.98]';
  const numBtn =
    'min-h-[46px] rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#2D1C15]/14 text-[#2D1C15] font-price text-base font-bold flex items-center justify-center transition-colors active:scale-[0.98]';

  return (
    <div className="space-y-3">
      {/* Crisp High-Contrast Display */}
      <div className="rounded-xl bg-[#2D1C15] text-[#FAF6EA] px-4 py-3 space-y-1">
        <div className="flex items-center justify-between gap-2 min-h-[18px]">
          <span className="text-[11px] font-price text-[#FAF6EA]/65 truncate">
            {expressionLabel || 'Operações: + − × ÷ % xʸ x² √'}
          </span>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="text-[11px] font-bold text-[#F0B41E] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <History className="w-3 h-3" />
              <span>Histórico ({history.length})</span>
            </button>
          )}
        </div>
        <div
          aria-live="polite"
          className="font-price text-right text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight truncate"
        >
          {formattedDisplay}
        </div>
      </div>

      {/* Collapsible Recent Calculations Tape */}
      {showHistory && history.length > 0 && (
        <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 divide-y divide-[#2D1C15]/10 overflow-hidden">
          {history.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDisplay(String(item.result).replace('.', ','));
                setExpressionLabel(`${item.expression} =`);
                setStoredValue(null);
                setPendingOp(null);
                setWaitingForOperand(false);
                setShowHistory(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-[#EFE7DA] flex items-center justify-between gap-2 text-xs transition-colors"
            >
              <span className="text-[#6B4D3E] truncate">{item.expression}</span>
              <span className="font-price font-extrabold text-[#2D1C15] tabular-nums shrink-0">
                = {item.resultFormatted}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Row 0: Scientific / Practical Row (%, x², xʸ, √) */}
      <div className="grid grid-cols-4 gap-1.5">
        <button type="button" onClick={handlePercent} className={fnBtn} title="Porcentagem">
          %
        </button>
        <button type="button" onClick={handleSquare} className={fnBtn} title="Elevado ao quadrado">
          x²
        </button>
        <button
          type="button"
          onClick={() => handleOperator('^')}
          className={`${fnBtn} ${pendingOp === '^' ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]' : ''}`}
          title="Potência (x elevado a y)"
        >
          xʸ
        </button>
        <button type="button" onClick={handleSquareRoot} className={fnBtn} title="Raiz quadrada">
          √
        </button>
      </div>

      {/* Main 4×5 Tactile Keypad */}
      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={handleClear}
          className="min-h-[46px] rounded-lg bg-[#FDF1EC] hover:bg-[#F9E3DA] border border-[#B84A27]/25 text-[#9E3B1C] text-sm font-extrabold flex items-center justify-center transition-colors"
        >
          C
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Apagar último dígito"
          className={opBtn}
        >
          <Delete className="w-4 h-4" />
        </button>
        <button type="button" onClick={handleToggleSign} className={opBtn} title="Inverter sinal">
          ±
        </button>
        <button
          type="button"
          onClick={() => handleOperator('÷')}
          className={`${opBtn} ${pendingOp === '÷' ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]' : ''}`}
        >
          ÷
        </button>

        {['7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleOperator('×')}
          className={`${opBtn} ${pendingOp === '×' ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]' : ''}`}
        >
          ×
        </button>

        {['4', '5', '6'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleOperator('−')}
          className={`${opBtn} ${pendingOp === '−' ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]' : ''}`}
        >
          −
        </button>

        {['1', '2', '3'].map((d) => (
          <button key={d} type="button" onClick={() => inputDigit(d)} className={numBtn}>
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleOperator('+')}
          className={`${opBtn} ${pendingOp === '+' ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]' : ''}`}
        >
          +
        </button>

        <button
          type="button"
          onClick={() => inputDigit('0')}
          className={`${numBtn} col-span-2`}
        >
          0
        </button>
        <button type="button" onClick={inputDecimal} className={numBtn}>
          ,
        </button>
        <button
          type="button"
          onClick={handleEquals}
          className="min-h-[46px] rounded-lg bg-[#3E482A] hover:brightness-110 text-[#F0B41E] text-lg font-extrabold flex items-center justify-center transition-all active:scale-[0.98]"
        >
          =
        </button>
      </div>

      {/* Practical Actions Bar */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {onSendResultToCashier && Number.isFinite(numericDisplay) && numericDisplay > 0 && (
          <button
            type="button"
            onClick={() => onSendResultToCashier(Math.round(numericDisplay * 100) / 100)}
            className="min-h-[38px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowRightCircle className="w-4 h-4 text-[#F0B41E]" />
            <span>Usar {formatBRL(Math.round(numericDisplay * 100) / 100)} no Caixa</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleCopyResult()}
          className="min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
          ) : (
            <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
          )}
          <span>{copied ? 'Copiado' : 'Copiar'}</span>
        </button>

        {onExportCalculation && display !== 'Erro' && (
          <button
            type="button"
            onClick={() =>
              onExportCalculation(
                expressionLabel || 'Cálculo rápido',
                formattedDisplay,
                history
              )
            }
            className="min-h-[38px] px-3 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Exportar</span>
          </button>
        )}
      </div>
    </div>
  );
};
